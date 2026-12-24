import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

import { createLayersPlayer, FIRST_STATE } from './layersPlayer.ts';
import type { LayersPlayer } from './layersPlayer.ts';

type Targets = {
  first: RefObject<HTMLVideoElement | null>;
  second: RefObject<HTMLVideoElement | null>;
  /** Gets the playhead's place as `--playhead`, from 0 to 1, without a render. */
  timeline: RefObject<HTMLElement | null>;
};

const savesData = () =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** The layers' player over two stacked videos: what to draw, and what a tap does. */
export function useLayersPlayer({ first, second, timeline }: Targets) {
  const [state, setState] = useState(FIRST_STATE);
  const player = useRef<LayersPlayer | null>(null);

  useEffect(() => {
    if (first.current === null || second.current === null) return;
    const created = createLayersPlayer({
      videos: [first.current, second.current],
      still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      saveData: savesData(),
      onState: setState,
      onTime: (progress) => {
        timeline.current?.style.setProperty('--playhead', String(progress));
      },
    });
    player.current = created;
    return () => {
      player.current = null;
      created.destroy();
    };
  }, [first, second, timeline]);

  return {
    state,
    show: (level: number) => {
      player.current?.show(level);
    },
    togglePlay: () => {
      player.current?.togglePlay();
    },
    toggleSound: () => {
      player.current?.toggleSound();
    },
  };
}
