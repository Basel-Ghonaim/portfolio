import { useEffect, useRef } from 'react';

import { HOW_IT_GOES, WORK_STEPS } from '../content/workSteps.ts';
import { say } from '../language/say.ts';
import { clamp, ease, isWide } from '../motion.ts';
import { between, dottedMove, type Point } from '../rows/dottedPath.ts';

/**
 * How the work goes, step by step along a motion path: down it on a phone, and across it on a computer.
 * The key rides it as the page moves, as it does in a row that fits the screen (rows/rowTrack.ts).
 */
export function WorkSteps() {
  const list = useRef<HTMLOListElement>(null);
  const path = useRef<SVGPathElement>(null);
  const rider = useRef<HTMLElement>(null);

  useEffect(() => {
    const steps = list.current;
    if (steps === null) return;
    let keys: Point[] = [];

    /** Puts the key where the page has come to. */
    const ride = () => {
      const last = keys.length - 1;
      const { top } = steps.getBoundingClientRect();
      const { innerHeight } = window;
      const at = clamp((innerHeight * 0.85 - top) / (innerHeight * 0.75), 0, 1) * last;
      const from = Math.max(0, Math.min(last - 1, Math.floor(at)));
      const start = keys[from];
      const end = keys[from + 1];
      if (start === undefined || end === undefined || rider.current === null) return;
      const { x, y } = between(start, end, ease(at - from));
      rider.current.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
    };

    /** Measures where each step's keyframe stands, and draws the path between them. */
    const lay = () => {
      const box = steps.getBoundingClientRect();
      keys = Array.from(steps.querySelectorAll('.kf'), (key) => {
        const { left, top, width, height } = key.getBoundingClientRect();
        return { x: left + width / 2 - box.left, y: top + height / 2 - box.top };
      });
      const wide = isWide();
      const moves = keys
        .slice(1)
        .map((key, index) => dottedMove(keys[index] ?? key, key, wide ? 14 : 8, wide ? 2.2 : 1.5));
      path.current?.setAttribute('d', moves.join(''));
      ride();
    };

    const onScroll = () => {
      requestAnimationFrame(ride);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    // It also answers once at the start, which lays the steps out.
    const resized = new ResizeObserver(lay);
    resized.observe(steps);
    return () => {
      window.removeEventListener('scroll', onScroll);
      resized.disconnect();
    };
  }, []);

  return (
    <ol ref={list} aria-label={say(HOW_IT_GOES)} className="steps">
      <li aria-hidden className="motion">
        <svg className="path">
          <path ref={path} />
        </svg>
        <i ref={rider} className="rider" />
      </li>
      {WORK_STEPS.map(({ title, about }) => (
        <li key={title.en} className="step">
          <i className="kf" />
          <b>{say(title)}</b>
          <p>{say(about)}</p>
        </li>
      ))}
    </ol>
  );
}
