import { IS_FROM_LEFT } from '../language/say.ts';
import { clamp, ease, isStill, isWide } from '../motion.ts';
import { between, dottedMove, type Point } from './dottedPath.ts';

// One row's movement: the key that rides its motion path, its stops, and its slider. It writes the
// positions straight to the page, on every frame of a swipe; React hears only what the row says.

/** What the row says about itself. */
export type RowState = {
  /** The work it is at. */
  now: number;
  /** Whether it is wider than the screen, so it needs its slider. */
  rolls: boolean;
  atStart: boolean;
  atEnd: boolean;
};

type RowParts = {
  track: HTMLElement;
  row: HTMLElement;
  path: SVGPathElement;
  rider: HTMLElement;
  /** The slider's line, and the key on it. */
  line: HTMLElement;
  knob: HTMLElement;
};

/** Where the key stands on the slider's line, from 0 to 1: the line's ends keep a margin. */
export const spotOnLine = (part: number) =>
  `calc(var(--m) + (100% - 2 * var(--m)) * ${String(part)})`;

const SETTLED_MS = 140;

// A row that starts on the right scrolls to negative places.
const SIDE = IS_FROM_LEFT ? 1 : -1;

export function createRowTrack(parts: RowParts, onChange: (state: RowState) => void) {
  const { track, row, path, rider, line, knob } = parts;
  const cells = Array.from(row.querySelectorAll<HTMLElement>('.cell'));
  const last = cells.length - 1;
  let keys: Point[] = [];
  let stops: number[] = [];
  let rolls = false;
  // Where the row is, in works, and the work an arrow is taking it to.
  let at = 0;
  let goal: number | null = null;
  let dragFrom: number | null = null;
  let settling: number | undefined;
  let said = '';

  const stopAt = (index: number) => stops[index] ?? 0;
  const keyAt = (index: number) => keys[index] ?? { x: 0, y: 0 };

  function say() {
    const state = { now: Math.round(at), rolls, atStart: at < 0.02, atEnd: at > last - 0.02 };
    const text = JSON.stringify(state);
    if (text === said) return;
    said = text;
    onChange(state);
  }

  /** Puts the key where the row, or the page for a row that does not roll, has come to. */
  function ride() {
    if (keys.length === 0) return;
    if (rolls) {
      const scrolled = Math.abs(track.scrollLeft);
      // Works that fit the screen together share a stop. At either end the row is at its first
      // work or at its last, whichever of them that stop belongs to.
      if (scrolled < 1) at = 0;
      else if (scrolled > stopAt(last) - 1) at = last;
      else {
        let from = 0;
        while (from < last - 1 && stopAt(from + 1) <= scrolled) from += 1;
        const length = stopAt(from + 1) - stopAt(from) || 1;
        at = from + clamp((scrolled - stopAt(from)) / length, 0, 1);
      }
      knob.style.insetInlineStart = spotOnLine(at / last);
    } else {
      const { top } = track.getBoundingClientRect();
      const { innerHeight } = window;
      at = clamp((innerHeight * 0.85 - top) / (innerHeight * 0.75), 0, 1) * last;
    }
    const from = Math.max(0, Math.min(last - 1, Math.floor(at)));
    const { x, y } = between(keyAt(from), keyAt(Math.min(last, from + 1)), ease(at - from));
    rider.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
    say();
  }

  /** Measures the row: its keyframes, the path between them, and where it stops for each work. */
  function lay() {
    keys = cells.map((cell) => {
      const key = cell.querySelector<HTMLElement>('.kf');
      if (key === null) return { x: 0, y: 0 };
      return {
        x: cell.offsetLeft + key.offsetLeft + key.offsetWidth / 2,
        y: cell.offsetTop + key.offsetTop + key.offsetHeight / 2,
      };
    });
    const wide = isWide();
    const width = row.offsetWidth;
    // The path comes in from the side the row starts on and leaves by the other.
    const [before, after] = IS_FROM_LEFT ? [-30, width + 30] : [width + 30, -30];
    const points = [
      { x: before, y: keyAt(0).y + 26 },
      ...keys,
      { x: after, y: keyAt(last).y + 30 },
    ];
    path.setAttribute(
      'd',
      points
        .slice(1)
        .map((point, index) =>
          dottedMove(points[index] ?? point, point, wide ? 14 : 11, wide ? 2.2 : 1.6),
        )
        .join(''),
    );
    // Centred on a phone, and shared out evenly where several works show at once.
    const room = track.scrollWidth - track.clientWidth;
    stops = cells.map((cell, index) => {
      if (wide || index === last) return last === 0 ? 0 : (room * index) / last;
      const middle = cell.offsetLeft + cell.offsetWidth / 2;
      const fromStart = IS_FROM_LEFT ? middle : width - middle;
      return clamp(fromStart - track.clientWidth / 2, 0, room);
    });
    rolls = room > 4 && last > 0;
    ride();
  }

  /** Lets the row snap again once it has come to rest. */
  function settle() {
    window.clearTimeout(settling);
    settling = window.setTimeout(() => {
      goal = null;
      if (dragFrom === null) track.classList.remove('free');
    }, SETTLED_MS);
  }

  function goTo(index: number) {
    goal = clamp(index, 0, last);
    track.scrollTo({ left: SIDE * stopAt(goal), behavior: isStill() ? 'auto' : 'smooth' });
    settle();
  }

  /** The place under the finger on the slider, in works. */
  function under(clientX: number) {
    const box = line.getBoundingClientRect();
    const margin = Number.parseFloat(getComputedStyle(line).getPropertyValue('--m'));
    const fromStart = IS_FROM_LEFT ? clientX - box.left : box.right - clientX;
    return clamp((fromStart - margin) / (box.width - 2 * margin), 0, 1) * last;
  }

  const onScroll = () => {
    settle();
    requestAnimationFrame(ride);
  };
  const onPageScroll = () => {
    if (!rolls) requestAnimationFrame(ride);
  };
  track.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('scroll', onPageScroll, { passive: true });
  // It also answers once at the start, which lays the row out.
  const resized = new ResizeObserver(lay);
  resized.observe(track);
  resized.observe(row);

  return {
    /** Moves by this many works, from the one an arrow is already taking it to. */
    step: (count: number) => {
      const from = goal ?? Math.round(at);
      let to = clamp(from + count, 0, last);
      // Works that share a stop are passed over, so an arrow always moves the row.
      while (to > 0 && to < last && Math.abs(stopAt(to) - stopAt(from)) < 1) to += Math.sign(count);
      goTo(to);
    },
    dragStart: (clientX: number) => {
      dragFrom = clientX;
    },
    dragMove: (clientX: number) => {
      if (dragFrom === null) return;
      const moving = track.classList.contains('free');
      if (!moving && Math.abs(clientX - dragFrom) < 4) return;
      track.classList.add('free');
      const place = under(clientX);
      const from = Math.min(last - 1, Math.floor(place));
      track.scrollLeft = SIDE * (stopAt(from) + (stopAt(from + 1) - stopAt(from)) * (place - from));
    },
    dragEnd: (clientX: number) => {
      if (dragFrom === null) return;
      dragFrom = null;
      goTo(Math.round(under(clientX)));
    },
    dragCancel: () => {
      dragFrom = null;
      track.classList.remove('free');
    },
    destroy: () => {
      window.clearTimeout(settling);
      track.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onPageScroll);
      resized.disconnect();
    },
  };
}

export type RowTrack = ReturnType<typeof createRowTrack>;
