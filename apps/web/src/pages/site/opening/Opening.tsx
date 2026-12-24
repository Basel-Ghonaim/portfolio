import { useRef } from 'react';

import { Button, PauseIcon, PlayIcon, VolumeIcon, VolumeOffIcon } from '@shared/design-system';

import { LAYERS, LAYERS_POSTER } from './layers.ts';
import { LayersTimeline } from './LayersTimeline.tsx';
import { useLayersPlayer } from './useLayersPlayer.ts';

const VIDEO_CLASSES = 'absolute inset-0 size-full object-cover data-front:z-10';

/** The statement, and one video whose layers are added one by one on an editing timeline. */
export function Opening() {
  const first = useRef<HTMLVideoElement>(null);
  const second = useRef<HTMLVideoElement>(null);
  const timeline = useRef<HTMLDivElement>(null);
  const { state, show, togglePlay, toggleSound } = useLayersPlayer({ first, second, timeline });
  const next = LAYERS[state.level + 1];

  return (
    <section className="site-opening">
      <h1 className="site-statement text-display text-balance">
        من الفكرة إلى فيديو جاهز للنشر، في مكان واحد.
      </h1>

      <div className="site-monitor relative isolate overflow-hidden rounded-lg bg-card">
        {/* The player loads the files and brings one of the two videos to the front. */}
        <video
          ref={first}
          className={VIDEO_CLASSES}
          poster={LAYERS_POSTER}
          preload="none"
          muted
          loop
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          aria-hidden
        />
        <video
          ref={second}
          className={VIDEO_CLASSES}
          preload="none"
          muted
          loop
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          aria-hidden
        />
        <button
          type="button"
          onClick={togglePlay}
          aria-label={state.paused ? 'شغّل الفيديو' : 'وقّف الفيديو'}
          className="group absolute inset-0 z-20 flex items-center justify-center rounded-lg -outline-offset-4 outline-ring focus-visible:outline-2"
        >
          <span
            className={
              state.paused
                ? 'flex size-14 items-center justify-center rounded-full bg-background text-foreground'
                : 'hidden size-14 items-center justify-center rounded-full bg-background text-foreground group-focus-visible:flex'
            }
          >
            {state.paused ? (
              <PlayIcon aria-hidden className="size-6 fill-current" />
            ) : (
              <PauseIcon aria-hidden className="size-6 fill-current" />
            )}
          </span>
        </button>
        {next === undefined && (
          <button
            type="button"
            onClick={toggleSound}
            aria-label={state.muted ? 'شغّل الصوت' : 'اكتم الصوت'}
            className="absolute start-2 bottom-2 z-30 flex size-11 items-center justify-center rounded-full bg-background text-foreground outline-offset-2 outline-ring focus-visible:outline-2"
          >
            {state.muted ? (
              <VolumeOffIcon aria-hidden className="size-5" />
            ) : (
              <VolumeIcon aria-hidden className="size-5" />
            )}
          </button>
        )}
      </div>

      {/* Two lines tall at any label, so the button keeps its size as the layers change. */}
      <Button
        variant="main"
        className="site-action h-auto min-h-14 w-full px-3 whitespace-normal lg:w-56"
        onClick={() => {
          show(next === undefined ? 0 : state.level + 1);
        }}
      >
        {next === undefined ? 'ارجع للتصوير الخام' : `أضف: ${next.name}`}
      </Button>

      <LayersTimeline ref={timeline} level={state.level} onShow={show} />
    </section>
  );
}
