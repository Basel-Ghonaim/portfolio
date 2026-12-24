// What the page's movements share.

/** Whether the visitor asked for no movement. */
export const isStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whether the screen has the computer's layout: the same width as in site.css. */
export const isWide = () => window.matchMedia('(width >= 900px)').matches;

/** The eased curve every keyframe on the page moves by. `t` goes from 0 to 1. */
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
