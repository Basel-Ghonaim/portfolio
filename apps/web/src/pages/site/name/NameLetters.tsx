import type { CSSProperties } from 'react';

import type { NameShape } from './nameShape.ts';

const percent = (part: number, whole: number) => `${String((part / whole) * 100)}%`;

/** Where a dot's centre sits, in its name's box. */
export const placeOf = (shape: NameShape, dot: { x: number; y: number }): CSSProperties => ({
  left: percent(dot.x, shape.width),
  top: percent(dot.y, shape.height),
});

/** The name without its dots, and the dots laid on it. `lit` is the one that has the colour. */
export function NameLetters({ shape, lit }: { shape: NameShape; lit?: number }) {
  return (
    <>
      <svg viewBox={`0 0 ${String(shape.width)} ${String(shape.height)}`} aria-hidden>
        <path d={shape.letters} />
      </svg>
      {shape.dots.map((dot, index) => (
        <i
          key={dot.x}
          className={index === lit ? 'dot lit' : 'dot'}
          style={{ ...placeOf(shape, dot), width: percent(shape.dot, shape.width) }}
        />
      ))}
    </>
  );
}
