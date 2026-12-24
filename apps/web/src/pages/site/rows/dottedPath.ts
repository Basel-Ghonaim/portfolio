import { ease } from '../motion.ts';

// The dotted motion paths: the dots crowd at both ends of a move, as an eased move's frames do.

export type Point = { x: number; y: number };

/** The point at `t` of the curve that leaves A and reaches B level. */
export function between(a: Point, b: Point, t: number): Point {
  const u = 1 - t;
  const middle = (a.x + b.x) / 2;
  const nearA = u * u * u;
  const nearB = t * t * t;
  const pullA = 3 * u * u * t;
  const pullB = 3 * u * t * t;
  return {
    x: nearA * a.x + (pullA + pullB) * middle + nearB * b.x,
    y: (nearA + pullA) * a.y + (pullB + nearB) * b.y,
  };
}

/** One move's dots, as the data of an SVG path. */
export function dottedMove(a: Point, b: Point, step: number, radius: number): string {
  const count = Math.max(8, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step));
  const r = String(radius);
  const across = String(radius * 2);
  return Array.from({ length: count - 1 }, (_, index) => {
    const { x, y } = between(a, b, ease((index + 1) / count) * 0.94 + 0.03);
    const start = `M${(x - radius).toFixed(1)} ${y.toFixed(1)}`;
    return `${start}a${r} ${r} 0 1 0 ${across} 0a${r} ${r} 0 1 0 -${across} 0`;
  }).join('');
}
