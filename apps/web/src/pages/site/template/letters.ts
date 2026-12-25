import { IS_FROM_LEFT } from '../language/say.ts';

// Draws any word without its dots, and says where each dot sits, so the dots can move. What a dot looks
// like is read from the typeface itself, so it works in one whose dots are diamonds or discs, and finds
// the dot of a Latin i or j where it is the same.

export type DotPlace = {
  x: number;
  y: number;
  /** For two dots that touch: 1 for the right one, -1 for the left. 0 for any other. */
  side: -1 | 0 | 1;
};

export type DrawnWord = {
  canvas: HTMLCanvasElement;
  dots: DotPlace[];
  /** One dot's size, and the letters' size. */
  dot: number;
  size: number;
};

/** One separate piece of ink: its box, and its pixels. */
type Shape = { left: number; top: number; width: number; height: number; pixels: number[] };

/** A typeface's dot: its size over the letters' size, and whether a point of its box, from 0 to 1, is inked. */
type Pattern = { width: number; height: number; isInked: (x: number, y: number) => boolean };

const INKED = 90;
// The word is found on a drawing at least this wide, however small it is shown.
const FINE_WIDTH = 1300;
// How much of a shape and of the dots laid over it must be the same for the shape to be those dots.
const SAME = 0.88;

/** The letter that a typeface's own dot is read from. */
export const DOTTED = 'ب';

const ARABIC = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;

/** A text is read by its own letters, whatever the page's language: its stop then stands at its end. */
function setType(context: CanvasRenderingContext2D, text: string, size: number, family: string) {
  context.font = `900 ${String(size)}px ${family}`;
  context.direction = ARABIC.test(text) ? 'rtl' : 'ltr';
  context.textAlign = 'right';
}

/** How far a text's ink reaches from its right end, at `size`. */
function inkOf(context: CanvasRenderingContext2D, text: string, size: number, family: string) {
  setType(context, text, size, family);
  const ink = context.measureText(text);
  return {
    left: ink.actualBoundingBoxLeft,
    right: ink.actualBoundingBoxRight,
    above: ink.actualBoundingBoxAscent,
    below: ink.actualBoundingBoxDescent,
  };
}

/** Every separate piece of ink in a picture. */
function shapesIn(alpha: (pixel: number) => number, width: number, height: number): Shape[] {
  const seen = new Uint8Array(width * height);
  const shapes: Shape[] = [];
  for (let start = 0; start < width * height; start += 1) {
    if (seen[start] === 1 || alpha(start) < INKED) continue;
    const pixels: number[] = [];
    const waiting = [start];
    let [left, right, top, bottom] = [width, 0, height, 0];
    seen[start] = 1;
    for (let pixel = waiting.pop(); pixel !== undefined; pixel = waiting.pop()) {
      const x = pixel % width;
      const y = (pixel - x) / width;
      pixels.push(pixel);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      for (const next of [pixel - 1, pixel + 1, pixel - width, pixel + width]) {
        if (next < 0 || next >= width * height || seen[next] === 1) continue;
        // A step past either edge would land on another line.
        if (alpha(next) < INKED || Math.abs((next % width) - x) > 1) continue;
        seen[next] = 1;
        waiting.push(next);
      }
    }
    shapes.push({ left, top, width: right - left + 1, height: bottom - top + 1, pixels });
  }
  return shapes;
}

/** The typeface's own dot: the smallest piece of a letter that has one. */
function dotOf(family: string): Pattern | null {
  const size = 300;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) return null;
  const ink = inkOf(context, DOTTED, size, family);
  canvas.width = Math.ceil(ink.left + ink.right) + 4;
  canvas.height = Math.ceil(ink.above + ink.below) + 4;
  setType(context, DOTTED, size, family);
  context.fillText(DOTTED, canvas.width - 2 - ink.right, 2 + ink.above);

  const { data, width } = context.getImageData(0, 0, canvas.width, canvas.height);
  const alpha = (pixel: number) => data[pixel * 4 + 3] ?? 0;
  const [dot, letter] = shapesIn(alpha, width, canvas.height).sort(
    (a, b) => a.pixels.length - b.pixels.length,
  );
  if (dot === undefined || letter === undefined) return null;
  return {
    width: dot.width / size,
    height: dot.height / size,
    isInked: (x, y) => {
      if (x < 0 || x >= 1 || y < 0 || y >= 1) return false;
      const column = dot.left + Math.floor(x * dot.width);
      const row = dot.top + Math.floor(y * dot.height);
      return alpha(row * width + column) >= INKED;
    },
  };
}

/** The dots a shape is made of: one, two side by side, or three. None when it is a letter. */
function dotsIn(shape: Shape, dot: Pattern, size: number, pictureWidth: number): DotPlace[] {
  const [across, down] = [dot.width * size, dot.height * size];
  if (shape.width > across * 2.8 || shape.height > down * 2.6) return [];
  if (shape.width < across * 0.6 || shape.height < down * 0.6) return [];
  const isWide = shape.width > across * 1.4;
  const isTall = shape.height > down * 1.4;

  const middle = shape.left + shape.width / 2;
  const level = shape.top + shape.height / 2;
  const isLike = (centers: Point[], width: number, height: number) =>
    likeness(shape, dot, { centers, width, height }, pictureWidth) > SAME;

  if (isTall) {
    if (!isWide) return [];
    // Three that touch: one over two, or two over one.
    const [first, last] = [shape.left + across / 2, shape.left + shape.width - across / 2];
    const [high, low] = [shape.top + down / 2, shape.top + shape.height - down / 2];
    const groups = [
      [point(middle, high), point(last, low), point(first, low)],
      [point(last, high), point(first, high), point(middle, low)],
    ];
    const group = groups.find((centers) => isLike(centers, across, down));
    return (group ?? []).map((center) => ({ ...center, side: 0 }));
  }

  // One or two are measured by the shape itself: a pair's dots may be smaller than a lone one.
  if (isWide) {
    const width = (shape.height * across) / down;
    const [first, last] = [shape.left + width / 2, shape.left + shape.width - width / 2];
    if (!isLike([point(first, level), point(last, level)], width, shape.height)) return [];
    // Two of the full size stand side by side where the pair was.
    return [
      { x: middle + across / 2, y: level, side: 1 },
      { x: middle - across / 2, y: level, side: -1 },
    ];
  }
  return isLike([point(middle, level)], shape.width, shape.height)
    ? [{ x: middle, y: level, side: 0 }]
    : [];
}

type Point = { x: number; y: number };
const point = (x: number, y: number): Point => ({ x, y });

/** How much a shape and the dots laid over it share, from 0 to 1. */
function likeness(
  shape: Shape,
  dot: Pattern,
  dots: { centers: Point[]; width: number; height: number },
  pictureWidth: number,
): number {
  const inked = new Set(shape.pixels);
  let both = 0;
  let either = 0;
  for (let y = shape.top; y < shape.top + shape.height; y += 1) {
    for (let x = shape.left; x < shape.left + shape.width; x += 1) {
      const isShape = inked.has(y * pictureWidth + x);
      const isDot = dots.centers.some((center) =>
        dot.isInked(
          (x + 0.5 - center.x) / dots.width + 0.5,
          (y + 0.5 - center.y) / dots.height + 0.5,
        ),
      );
      if (isShape && isDot) both += 1;
      if (isShape || isDot) either += 1;
    }
  }
  return both / either;
}

/** A copy of `source` at `width` pixels, halved step by step so its edges stay smooth. */
function shrink(source: HTMLCanvasElement, width: number): HTMLCanvasElement {
  let from = source;
  while (from.width > width + 1) {
    const to = document.createElement('canvas');
    const next = from.width / 2 > width ? from.width / 2 : width;
    to.width = Math.round(next);
    to.height = Math.round((from.height * next) / from.width);
    const context = to.getContext('2d');
    if (context === null) return from;
    context.imageSmoothingQuality = 'high';
    context.drawImage(from, 0, 0, to.width, to.height);
    from = to;
  }
  return from;
}

/** Draws `text` as large as `box` allows, up to `largest`, in the box's own typeface and colour. */
export function drawWord(box: HTMLElement, text: string, largest: number): DrawnWord | null {
  const { fontFamily, color } = getComputedStyle(box);
  const width = box.clientWidth;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const dot = dotOf(fontFamily);
  if (context === null || dot === null || width === 0) return null;

  const probe = 200;
  const ink = inkOf(context, text, probe, fontFamily);
  const size = Math.min(largest, (probe * width) / (ink.left + ink.right));
  const zoom = size / probe;
  const density = Math.max(Math.min(window.devicePixelRatio, 2), FINE_WIDTH / width);
  const height = (ink.above + ink.below) * zoom + 4;

  canvas.width = Math.round(width * density);
  canvas.height = Math.ceil(height * density);
  context.scale(density, density);
  setType(context, text, size, fontFamily);
  context.fillStyle = color;
  // A word too short to fill the line stands on the side the page is read from.
  const end = IS_FROM_LEFT ? ink.left * zoom : width - ink.right * zoom;
  context.fillText(text, end, ink.above * zoom);

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  const alpha = (pixel: number) => data[pixel * 4 + 3] ?? 0;
  const dots: DotPlace[] = [];
  const erased: number[] = [];
  for (const shape of shapesIn(alpha, canvas.width, canvas.height)) {
    const found = dotsIn(shape, dot, size * density, canvas.width);
    if (found.length === 0) continue;
    dots.push(...found.map(({ x, y, side }) => ({ x: x / density, y: y / density, side })));
    erased.push(...shape.pixels);
  }
  // A dot goes with its soft edge, two pixels around it.
  for (const pixel of erased) {
    for (const away of [1, 2]) {
      for (const near of [pixel, pixel - away, pixel + away]) data[near * 4 + 3] = 0;
      data[(pixel - away * canvas.width) * 4 + 3] = 0;
      data[(pixel + away * canvas.width) * 4 + 3] = 0;
    }
  }
  context.putImageData(image, 0, 0);

  dots.sort((a, b) => b.x - a.x);
  const shown = Math.min(density, Math.max(2, window.devicePixelRatio));
  return { canvas: shrink(canvas, width * shown), dots, dot: dot.width * size, size };
}
