import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { flushSync } from 'react-dom';

import type { PublicWork } from '@portfolio/shared/works';
import { Button, PlayIcon } from '@shared/design-system';

import { endPlayback, startPlayback } from '../playback.ts';

/** A work: its cover, which a tap swaps for the video in the same box, and what it is. */
export function WorkCard({ work }: { work: PublicWork }) {
  const [stage, setStage] = useState<'cover' | 'video' | 'failed'>('cover');
  const video = useRef<HTMLVideoElement>(null);
  const ratio = work.width / work.height;

  // A video that leaves the page while it plays gives its turn back.
  useEffect(() => {
    const element = video.current;
    if (stage !== 'video' || element === null) return;
    return () => {
      endPlayback(element);
    };
  }, [stage]);

  // The video must be in the page before the tap ends: iOS allows sound only inside the tap.
  const open = () => {
    flushSync(() => {
      setStage('video');
    });
    const element = video.current;
    if (element === null) return;
    element.focus({ preventScroll: true });
    // A refused start leaves the browser's own play button, and a broken file answers onError.
    element.play().catch(() => undefined);
  };

  return (
    <li
      className="site-card shrink-0 snap-start"
      data-shape={shapeOf(ratio)}
      style={{ '--ratio': ratio } as CSSProperties}
    >
      <div
        className="relative overflow-hidden rounded-lg bg-card"
        style={{ aspectRatio: String(ratio) }}
      >
        {stage === 'cover' && (
          <button
            type="button"
            onClick={open}
            aria-label={`شغّل: ${work.title}`}
            className="block size-full rounded-lg -outline-offset-4 outline-ring focus-visible:outline-2"
          >
            <img
              src={work.coverUrl}
              alt=""
              width={work.width}
              height={work.height}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
            <span className="absolute start-3 bottom-3 flex size-12 items-center justify-center rounded-full bg-background text-foreground">
              <PlayIcon aria-hidden className="size-5 fill-current" />
            </span>
          </button>
        )}
        {stage === 'video' && (
          <video
            ref={video}
            src={work.videoUrl}
            poster={work.coverUrl}
            aria-label={work.title}
            controls
            playsInline
            preload="none"
            onPlay={(event) => {
              startPlayback(event.currentTarget);
            }}
            onPause={(event) => {
              endPlayback(event.currentTarget);
            }}
            onError={() => {
              setStage('failed');
            }}
            className="size-full"
          />
        )}
        {stage === 'failed' && (
          <div
            role="alert"
            className="flex size-full flex-col items-center justify-center gap-3 p-4 text-center"
          >
            <p className="text-body">ما اشتغل الفيديو.</p>
            <Button variant="outline" onClick={open}>
              جرّب مرة ثانية
            </Button>
          </div>
        )}
      </div>
      <h4 className="mt-3 text-heading-3">{work.title}</h4>
      {work.client !== null && <p className="text-body-sm text-muted-foreground">{work.client}</p>}
      {work.description !== null && <p className="mt-1 text-body-sm">{work.description}</p>}
    </li>
  );
}

function shapeOf(ratio: number): 'portrait' | 'square' | 'landscape' {
  if (ratio < 0.9) return 'portrait';
  return ratio > 1.1 ? 'landscape' : 'square';
}
