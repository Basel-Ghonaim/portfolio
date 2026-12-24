// Draws any Arabic word without its dots, and says where each dot sits, so the dots can move. The
// typeface's dots are diamonds: a dot is a small shape that fills half of its box.

export type DotPlace = {
  x: number;
  y: number;
  /** For two dots side by side: 1 for the right one, -1 for the left. 0 for any other. */
  side: -1 | 0 | 1;
};

export type DrawnWord = {
  canvas: HTMLCanvasElement;
  dots: DotPlace[];
  /** One dot's size, and the letters' size. */
  dot: number;
  size: number;
};

type Box = { left: number; right: number; top: number; bottom: number; filled: number };

const INKED = 90;
// The word is found on a drawing at least this wide, however small it is shown.
const FINE_WIDTH = 1300;

function setType(context: CanvasRenderingContext2D, size: number, family: string) {
  context.font = `900 ${String(size)}px ${family}`;
  context.direction = 'rtl';
  context.textAlign = 'right';
}

/** How far a text's ink reaches from its right end, at `size`. */
function inkOf(context: CanvasRenderingContext2D, text: string, size: number, family: string) {
  setType(context, size, family);
  const ink = context.measureText(text);
  return {
    left: ink.actualBoundingBoxLeft,
    right: ink.actualBoundingBoxRight,
    above: ink.actualBoundingBoxAscent,
    below: ink.actualBoundingBoxDescent,
  };
}

/** Every separate shape of ink, as its box and its pixels. */
function* shapesIn(alpha: (pixel: number) => number, width: number, height: number) {
  const seen = new Uint8Array(width * height);
  for (let start = 0; start < width * height; start += 1) {
    if (seen[start] === 1 || alpha(start) < INKED) continue;
    const pixels: number[] = [];
    const waiting = [start];
    const box: Box = { left: width, right: 0, top: height, bottom: 0, filled: 0 };
    seen[start] = 1;
    for (let pixel = waiting.pop(); pixel !== undefined; pixel = waiting.pop()) {
      const x = pixel % width;
      const y = (pixel - x) / width;
      pixels.push(pixel);
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y);
      for (const next of [pixel - 1, pixel + 1, pixel - width, pixel + width]) {
        if (next < 0 || next >= width * height || seen[next] === 1) continue;
        // A step past either edge would land on another line.
        if (alpha(next) < INKED || Math.abs((next % width) - x) > 1) continue;
        seen[next] = 1;
        waiting.push(next);
      }
    }
    box.filled = pixels.length;
    yield { box, pixels };
  }
}

/** The dots a shape holds: one, two, or three; none when it is a letter. `unit` is one dot's size. */
function dotsIn(box: Box, unit: number, isInked: (x: number, y: number) => boolean): DotPlace[] {
  const { left, right, top, bottom } = box;
  const width = right - left + 1;
  const height = bottom - top + 1;
  if (width > unit * 2.5 || height > unit * 2.5 || height < unit * 0.5) return [];
  const middle = left + width / 2;
  const level = top + height / 2;
  const fill = box.filled / (width * height);

  if (height > unit * 1.4) {
    if (width <= unit * 1.4) return [];
    // Three dots, one over two.
    const half = width / 2;
    const isThree =
      isInked(middle, top + half / 2) &&
      isInked(left + half / 2, bottom - half / 2) &&
      isInked(right - half / 2, bottom - half / 2) &&
      !isInked(left + half * 0.2, top + half * 0.2) &&
      !isInked(right - half * 0.2, top + half * 0.2) &&
      !isInked(middle, bottom - half * 0.1) &&
      fill <= 0.47;
    if (!isThree) return [];
    return [
      { x: middle, y: top + unit / 2, side: 0 },
      { x: left + unit / 2, y: bottom - unit / 2, side: 0 },
      { x: right - unit / 2, y: bottom - unit / 2, side: 0 },
    ];
  }

  if (fill < 0.36 || fill > 0.66) return [];
  if (Math.round((width / height) * 0.92) > 1) {
    return [
      { x: middle + unit / 2, y: level, side: 1 },
      { x: middle - unit / 2, y: level, side: -1 },
    ];
  }
  const isDiamond =
    isInked(middle, level) &&
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].every(
      ([across = 0, down = 0]) =>
        isInked(middle + across * height * 0.17, level + down * height * 0.17) &&
        !isInked(middle + across * height * 0.36, level + down * height * 0.36),
    );
  return isDiamond ? [{ x: middle, y: level, side: 0 }] : [];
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
  if (context === null || width === 0) return null;

  const probe = 200;
  const ink = inkOf(context, text, probe, fontFamily);
  const size = Math.min(largest, (probe * width) / (ink.left + ink.right));
  const zoom = size / probe;
  const density = Math.max(Math.min(window.devicePixelRatio, 2), FINE_WIDTH / width);
  const height = (ink.above + ink.below) * zoom + 4;
  // The full stop is the same diamond as a dot.
  const stop = inkOf(context, '.', probe, fontFamily);
  const unit = (stop.left + stop.right) * zoom * density;

  canvas.width = Math.round(width * density);
  canvas.height = Math.ceil(height * density);
  context.scale(density, density);
  setType(context, size, fontFamily);
  context.fillStyle = color;
  context.fillText(text, width - ink.right * zoom, ink.above * zoom);

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  const alpha = (pixel: number) => data[pixel * 4 + 3] ?? 0;
  const isInked = (x: number, y: number) =>
    alpha(Math.round(y) * canvas.width + Math.round(x)) >= INKED;
  const dots: DotPlace[] = [];
  const erased: number[] = [];
  for (const { box: shape, pixels } of shapesIn(alpha, canvas.width, canvas.height)) {
    const found = dotsIn(shape, unit, isInked);
    if (found.length === 0) continue;
    dots.push(...found.map(({ x, y, side }) => ({ x: x / density, y: y / density, side })));
    erased.push(...pixels);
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
  return { canvas: shrink(canvas, width * shown), dots, dot: unit / density, size };
}
