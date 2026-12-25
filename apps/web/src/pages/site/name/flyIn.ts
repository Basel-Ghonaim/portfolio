import { isStill } from '../motion.ts';

const DOT_MS = 820;
const FIRST_MS = 350;
const STEP_MS = 190;
// However many dots a word has, the last of them starts within this long.
const SPREAD_MS = 1300;
const FRAMES = 24;

/** Each dot flies in on an eased arc and stops in its place, one after the other. */
export function flyIn(dots: Iterable<HTMLElement>, reach: { across: number; above: number }) {
  if (isStill()) return;
  const all = Array.from(dots);
  const step = Math.min(STEP_MS, SPREAD_MS / Math.max(1, all.length - 1));
  all.forEach((dot, index) => {
    const side = index % 2 === 0 ? 1 : -1;
    const frames = Array.from({ length: FRAMES + 1 }, (_, frame) => {
      const time = frame / FRAMES;
      const left = (1 - time) ** 3;
      const x = side * reach.across * left;
      const y = -reach.above * (1 - (1 - left) ** 2);
      const turn = `rotate(${String(left * side * 180)}deg) scale(${String(1 + left * 0.9)})`;
      return {
        transform: `translate(${String(x)}px, ${String(y)}px) ${turn}`,
        opacity: time < 0.04 ? 0 : 1,
      };
    });
    dot.animate(frames, {
      duration: DOT_MS,
      delay: FIRST_MS + index * step,
      fill: 'backwards',
    });
  });
}

/** Each label shows once its dot has landed. */
export function showAfterLanding(labels: Iterable<HTMLElement>) {
  if (isStill()) return;
  Array.from(labels).forEach((label, index) => {
    label.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 260,
      delay: FIRST_MS + index * STEP_MS + 700,
      fill: 'backwards',
    });
  });
}
