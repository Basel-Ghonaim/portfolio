import type { Ref } from 'react';

import { cn } from '@shared/design-system';

import { LAYERS, LAYERS_SECONDS } from './layers.ts';

const SECONDS = Array.from({ length: LAYERS_SECONDS }, (_, second) => second);

type LayersTimelineProps = {
  /** Gets `--playhead`, from 0 to 1. */
  ref: Ref<HTMLDivElement>;
  level: number;
  onShow: (level: number) => void;
};

/**
 * One track for each layer, as in a video editor: its name, and a clip that fills the track while the
 * layer is on. Time runs left to right here, as in every editor.
 */
export function LayersTimeline({ ref, level, onShow }: LayersTimelineProps) {
  return (
    <div ref={ref} role="group" aria-labelledby="layers-title" className="site-timeline relative">
      <div className="flex h-7 items-end">
        <h2 id="layers-title" className="w-28 shrink-0 self-center text-label">
          شغّل الطبقات
        </h2>
        <div dir="ltr" aria-hidden className="flex flex-1">
          {SECONDS.map((second) => (
            <span key={second} className="h-2 flex-1 border-s border-input" />
          ))}
        </div>
      </div>

      <ul>
        {LAYERS.map((layer, index) => {
          const on = index <= level;
          return (
            <li key={layer.file} className="border-t">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => {
                  // The first layer is the footage itself, so it never goes off.
                  onShow(on ? Math.max(index - 1, 0) : index);
                }}
                className="flex h-11 w-full items-center rounded-sm text-start outline-ring focus-visible:outline-2"
              >
                <span
                  className={cn(
                    'w-28 shrink-0 text-label transition-colors',
                    on ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {layer.name}
                </span>
                <span
                  dir="ltr"
                  className="relative h-8 flex-1 rounded-sm border border-dashed border-input"
                >
                  <span
                    className={cn(
                      'site-clip absolute rounded-sm bg-spark transition-transform',
                      on ? 'scale-x-100' : 'scale-x-0',
                    )}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div aria-hidden className="pointer-events-none absolute inset-y-0 start-28 end-0">
        <div dir="ltr" className="site-playhead-lane relative h-full">
          <span className="site-playhead absolute inset-y-0 start-0 w-0.5 bg-spark outline-2 outline-background" />
          <span className="site-playhead-grip absolute start-0 top-0 h-3.5 w-2.5 bg-spark" />
        </div>
      </div>
    </div>
  );
}
