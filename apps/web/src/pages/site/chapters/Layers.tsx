import { useEffect, useRef, useState } from 'react';

import { LAYERED_AD, LAYERS, SOUND, STEPS } from '../content/layers.ts';
import { useAside } from '../dock/aside.ts';
import { IS_FROM_LEFT, say } from '../language/say.ts';
import { clamp, ease, isStill } from '../motion.ts';
import { playInView } from '../rows/clips.ts';
import { useIsNear } from '../rows/near.ts';
import type { Show } from '../viewer/show.ts';
import { useOpenShow } from '../viewer/openShow.ts';

const NAMES = [...STEPS.map(({ name }) => say(name)), say(SOUND.name)];
const LAST = NAMES.length - 1;
const STEP_MS = 1100;

// The curve the steps sit on, in a box of 100 by 100, from the side the page is read from.
const CURVE = Array.from({ length: 61 }, (_, index) => {
  const t = index / 60;
  const x = IS_FROM_LEFT ? t * 100 : 100 - t * 100;
  return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(100 - ease(t) * 100).toFixed(1)}`;
}).join('');

/**
 * «شغّل الطبقات»: five keyframes on an ease curve, each adding a layer of the work to the same shot.
 * They run once by themselves when they are seen, up to the sound, which waits for a tap.
 */
export function Layers({ others }: { others: readonly Show[] }) {
  const [current, setCurrent] = useState(0);
  const openShow = useOpenShow();
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const curve = useRef<HTMLDivElement>(null);
  const demo = useRef<number>(undefined);
  const panel = useAside<HTMLDivElement>('on the screen');
  const isNear = useIsNear(stage);

  useEffect(() => {
    if (stage.current === null || isStill()) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        demo.current = window.setInterval(() => {
          setCurrent((step) => Math.min(LAST - 1, step + 1));
        }, STEP_MS);
      },
      { threshold: 0.6 },
    );
    observer.observe(stage.current);
    return () => {
      observer.disconnect();
      window.clearInterval(demo.current);
    };
  }, []);

  // It never starts by itself, and stops once it leaves the screen.
  useEffect(() => (video.current ? playInView(video.current, 2) : undefined), []);

  const choose = (step: number) => {
    window.clearInterval(demo.current);
    setCurrent(step);
    const sound = video.current;
    if (sound === null) return;
    if (step === LAST) {
      sound.currentTime = 0;
      sound.play().catch(() => undefined);
    } else sound.pause();
  };

  return (
    <div className="two in">
      <div className="sub">
        <h3>{say(LAYERS.title)}</h3>
        <p>{say(LAYERS.about)}</p>
      </div>
      <div ref={stage} className="stage">
        {STEPS.map(({ picture }, index) => (
          // The first stays under the others, so a change never shows the ground.
          <img
            key={picture}
            src={picture}
            alt={index === current ? `${say(LAYERS.shot)} ${NAMES[index] ?? ''}` : ''}
            loading="lazy"
            className={index === current || index === 0 ? 'on' : undefined}
          />
        ))}
        <video
          ref={video}
          src={SOUND.clip}
          poster={isNear ? SOUND.poster : undefined}
          playsInline
          loop
          preload="none"
          className={current === LAST ? 'on' : undefined}
        />
      </div>
      <div ref={panel} className="panel">
        <div className="curve">
          <div
            ref={curve}
            className="plot"
            onPointerMove={(event) => {
              if (event.buttons === 0 || curve.current === null) return;
              const box = curve.current.getBoundingClientRect();
              const way = IS_FROM_LEFT ? event.clientX - box.left : box.right - event.clientX;
              const step = Math.round((way / box.width) * LAST);
              if (step !== current) choose(clamp(step, 0, LAST));
            }}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <path d={CURVE} vectorEffect="non-scaling-stroke" />
            </svg>
            {NAMES.map((name, index) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                aria-pressed={index === current}
                style={{
                  insetInlineStart: `${String((index / LAST) * 100)}%`,
                  top: `${String(100 - ease(index / LAST) * 100)}%`,
                }}
                onClick={() => {
                  choose(index);
                }}
              />
            ))}
          </div>
        </div>
        <p aria-live="polite" className="now">
          {NAMES[current]}
        </p>
        <button
          type="button"
          className="more"
          onClick={() => {
            openShow([LAYERED_AD, ...others], 0);
          }}
        >
          {say(LAYERS.whole)}
        </button>
      </div>
    </div>
  );
}
