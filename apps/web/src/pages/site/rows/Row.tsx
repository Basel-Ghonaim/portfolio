import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { CONTROLS } from '../content/controls.ts';
import { useAside } from '../dock/aside.ts';
import { ARROW_STEPS, say } from '../language/say.ts';
import type { Show } from '../viewer/show.ts';
import { useOpenShow } from '../viewer/openShow.ts';
import { useAhead } from './ahead.ts';
import { Face } from './Face.tsx';
import { useIsNear } from './near.ts';
import { createRowTrack, spotOnLine, type RowState, type RowTrack } from './rowTrack.ts';

// How far each work hangs below the row's top, in pixels: the path's rise and fall.
const WAVE = [26, 0, 40, 10, 34, 2, 46, 16, 30];

const FIRST: RowState = { now: 0, rolls: true, atStart: true, atEnd: false };

type RowProps = {
  /** What the row holds, for a screen reader. */
  label: string;
  shows: readonly Show[];
  /** The cells' width, by what they hold. */
  size?: 'videos' | 'projects' | 'covers';
};

/**
 * A row of works laid along a motion path, and under it the row's own timeline: a keyframe for each
 * work, and the key at the one you are at. Tap a keyframe, drag the key, or use the arrows.
 */
export function Row({ label, shows, size = 'videos' }: RowProps) {
  const [state, setState] = useState(FIRST);
  const openShow = useOpenShow();
  const track = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const path = useRef<SVGPathElement>(null);
  const rider = useRef<HTMLElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLElement>(null);
  const movement = useRef<RowTrack>(null);
  const slider = useAside<HTMLDivElement>('under the bar');
  const isNear = useIsNear(track);
  const ahead = useAhead();

  useEffect(() => {
    if (!track.current || !row.current || !path.current) return;
    if (!rider.current || !line.current || !knob.current) return;
    const created = createRowTrack(
      {
        track: track.current,
        row: row.current,
        path: path.current,
        rider: rider.current,
        line: line.current,
        knob: knob.current,
      },
      setState,
    );
    movement.current = created;
    return () => {
      created.destroy();
      movement.current = null;
    };
  }, [shows]);

  const last = shows.length - 1;
  const now = Math.min(state.now, last);
  const step = (count: number) => {
    movement.current?.step(count);
  };

  return (
    <>
      <div ref={track} className={`track ${size}`}>
        <ul ref={row} aria-label={label} className="row">
          <li aria-hidden className="motion">
            <svg className="path">
              <path ref={path} />
            </svg>
            <i ref={rider} className="rider" />
          </li>
          {shows.map((show, index) => (
            <li
              key={show.key}
              className="cell"
              style={{ '--o': `${String(WAVE[index % WAVE.length] ?? 0)}px` } as CSSProperties}
            >
              <i className="kf" />
              <button
                type="button"
                aria-label={`${say(CONTROLS.open)} ${show.title}`}
                className={faceClass(show)}
                onClick={() => {
                  openShow(shows, index);
                }}
              >
                <Face show={show} isNear={isNear || index < ahead} />
              </button>
              <p className="cap">
                {/* A title that is in Arabic alone keeps its own direction on the English page. */}
                <b>
                  <bdi>{show.title}</bdi>
                </b>
                <span>
                  <bdi>{show.line}</bdi>
                </span>
              </p>
            </li>
          ))}
        </ul>
      </div>
      <div ref={slider} hidden={!state.rolls} className="keys in">
        <button
          type="button"
          aria-label={say(CONTROLS.previous)}
          className="prev"
          disabled={state.atStart}
          onClick={() => {
            step(-1);
          }}
        />
        <div
          ref={line}
          role="slider"
          tabIndex={0}
          aria-label={`${say(CONTROLS.browse)} ${label}`}
          aria-valuemin={1}
          aria-valuemax={shows.length}
          aria-valuenow={now + 1}
          aria-valuetext={shows[now]?.title}
          className="line"
          onKeyDown={(event) => {
            const moves = new Map<string, number>([...ARROW_STEPS, ['Home', -last], ['End', last]]);
            const count = moves.get(event.key);
            if (count === undefined) return;
            event.preventDefault();
            step(count);
          }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            movement.current?.dragStart(event.clientX);
          }}
          onPointerMove={(event) => {
            movement.current?.dragMove(event.clientX);
          }}
          onPointerUp={(event) => {
            movement.current?.dragEnd(event.clientX);
          }}
          onPointerCancel={() => {
            movement.current?.dragCancel();
          }}
        >
          {shows.map((show, index) => (
            <i key={show.key} style={{ insetInlineStart: spotOnLine(index / Math.max(1, last)) }} />
          ))}
          <b ref={knob} />
        </div>
        <button
          type="button"
          aria-label={say(CONTROLS.next)}
          className="next"
          disabled={state.atEnd}
          onClick={() => {
            step(1);
          }}
        />
        <span aria-hidden className="count">
          {now + 1} {say(CONTROLS.of)} {shows.length}
        </span>
      </div>
    </>
  );
}

function faceClass(show: Show) {
  if (show.kind !== 'set') return 'clip';
  return show.tall ? 'clip set tall' : 'clip set';
}
