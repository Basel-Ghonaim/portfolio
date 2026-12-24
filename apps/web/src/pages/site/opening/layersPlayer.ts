import { endPlayback, isAnotherPlaying, startPlayback } from '../playback.ts';
import type { Player } from '../playback.ts';
import { LAYERS } from './layers.ts';

// Switches between the layers' files without losing the moment. Two videos are stacked: the front one
// is seen, and the back one gets the next file, catches up with the front one's time, and comes to the
// front only once it shows a frame. The stacking is set here and not by React, so it changes in the
// same instant as the playback.

/** What the page draws: the layer that is on, and whether the video is paused or muted. */
export type LayersState = { level: number; paused: boolean; muted: boolean };

export const FIRST_STATE: LayersState = { level: 0, paused: false, muted: false };

export type LayersPlayer = {
  /** Turns on every layer up to this one. Call it inside the tap: iOS allows sound only there. */
  show: (level: number) => void;
  togglePlay: () => void;
  toggleSound: () => void;
  destroy: () => void;
};

type Options = {
  videos: readonly [HTMLVideoElement, HTMLVideoElement];
  /** The visitor prefers less motion: nothing starts by itself, and the playhead stays still. */
  still: boolean;
  /** The visitor saves data: nothing starts by itself or loads ahead. */
  saveData: boolean;
  onState: (state: LayersState) => void;
  /** The playhead's place, from 0 to 1. */
  onTime: (progress: number) => void;
};

type Slot = 0 | 1;

const LAST = LAYERS.length - 1;
/** The largest difference, in seconds, that a switch does not show. */
const IN_STEP = 0.08;
const MAX_CORRECTIONS = 2;
/** How long the seen video plays, in milliseconds, before the next file loads. */
const LOAD_AHEAD_AFTER = 500;

export function createLayersPlayer({
  videos,
  still,
  saveData,
  onState,
  onTime,
}: Options): LayersPlayer {
  let state = FIRST_STATE;
  let front: Slot = 0;
  // The layer each video holds, or -1.
  const holds: [number, number] = [-1, -1];
  let running = false;
  let pausedByVisitor = false;
  let inView = false;
  // The switch in progress. A newer choice aborts it, so only the last one is ever shown.
  let turn: AbortController | null = null;
  let timer = 0;
  let frame = 0;
  const lifetime = new AbortController();

  const set = (change: Partial<LayersState>) => {
    state = { ...state, ...change };
    onState(state);
  };
  const backSlot = (): Slot => (front === 0 ? 1 : 0);
  const isSilent = () => state.level !== LAST || state.muted;

  const load = (slot: Slot, level: number) => {
    const video = videos[slot];
    const layer = LAYERS[level];
    if (layer === undefined || (holds[slot] === level && video.error === null)) return;
    holds[slot] = level;
    video.muted = true;
    video.src = layer.file;
  };

  const loadAhead = () => {
    if (saveData || turn !== null || state.level === LAST) return;
    videos[backSlot()].preload = 'auto';
    load(backSlot(), state.level + 1);
  };

  const showTime = () => {
    const { currentTime, duration } = videos[front];
    onTime(duration > 0 ? currentTime / duration : 0);
  };
  const movePlayhead = () => {
    showTime();
    frame = requestAnimationFrame(movePlayhead);
  };

  const halt = () => {
    running = false;
    turn?.abort();
    turn = null;
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    videos[0].pause();
    videos[1].pause();
    showTime();
    endPlayback(self);
  };

  // As the page's other videos see it: they pause it when one of them starts.
  const self: Player = {
    pause: () => {
      halt();
      set({ paused: true });
    },
  };

  const play = async (video: HTMLVideoElement): Promise<void> => {
    try {
      await video.play();
    } catch (error) {
      // Any other failure is a newer choice interrupting this one.
      const refused = error instanceof DOMException && error.name === 'NotAllowedError';
      const broken = video === videos[front] && video.error !== null;
      if (!running || !(refused || broken)) return;
      if (broken || video.muted) {
        self.pause();
      } else {
        video.muted = true;
        set({ muted: true });
        await play(video);
      }
    }
  };

  const switchTo = (level: number) => {
    turn?.abort();
    window.clearTimeout(timer);
    const current = new AbortController();
    turn = current;
    const { signal } = current;

    const slot = backSlot();
    const from = videos[front];
    const to = videos[slot];
    load(slot, level);
    to.muted = isSilent();

    // A seek takes a moment, so the new video first shows a little late. The lateness is measured, and
    // the next seek aims ahead by as much.
    let lead = 0;
    let corrections = 0;
    const align = () => {
      to.currentTime = Math.max(0, from.currentTime + lead) % to.duration;
      whenShowing(to, signal, reveal);
    };

    const reveal = () => {
      const late = from.paused ? 0 : timeBetween(to, from);
      // Never with the sound on: a second seek would be heard, and this small a step is not seen.
      if (to.muted && Math.abs(late) > IN_STEP && corrections < MAX_CORRECTIONS) {
        corrections += 1;
        lead += late;
        align();
        return;
      }
      front = slot;
      to.toggleAttribute('data-front', true);
      from.toggleAttribute('data-front', false);
      from.pause();
      turn = null;
      current.abort();
      timer = window.setTimeout(loadAhead, LOAD_AHEAD_AFTER);
    };

    if (to.readyState >= to.HAVE_METADATA) align();
    else to.addEventListener('loadedmetadata', align, { once: true, signal });
    // A file that does not load leaves the layers as they were.
    to.addEventListener(
      'error',
      () => {
        turn = null;
        current.abort();
        set({ level: holds[front] });
        void play(from);
      },
      { once: true, signal },
    );
    void play(to);
  };

  const start = () => {
    startPlayback(self);
    running = true;
    set({ paused: false });
    if (holds[front] === state.level) {
      turn?.abort();
      turn = null;
      videos[backSlot()].pause();
      load(front, state.level);
      videos[front].muted = isSilent();
      void play(videos[front]);
    } else {
      switchTo(state.level);
    }
    cancelAnimationFrame(frame);
    if (!still) movePlayhead();
  };

  const startByItself = () => {
    if (!inView || document.hidden || running) return;
    if (still || saveData || pausedByVisitor || isAnotherPlaying(self)) set({ paused: true });
    else start();
  };

  const observer = new IntersectionObserver((entries) => {
    inView = entries.at(-1)?.isIntersecting ?? false;
    if (inView) startByItself();
    else if (running) halt();
  });

  const { signal: alive } = lifetime;
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden) startByItself();
      else if (running) halt();
    },
    { signal: alive },
  );
  for (const video of videos) {
    // The browser paused it, for a call or a lost headset. During a switch, iOS also pauses the seen
    // video when the one with sound starts, which is no stop.
    video.addEventListener(
      'pause',
      () => {
        if (running && turn === null && video === videos[front] && video.paused) self.pause();
      },
      { signal: alive },
    );
  }
  videos[0].addEventListener(
    'playing',
    () => {
      if (turn === null) timer = window.setTimeout(loadAhead, LOAD_AHEAD_AFTER);
    },
    { once: true, signal: alive },
  );

  videos[0].toggleAttribute('data-front', true);
  videos[1].toggleAttribute('data-front', false);
  load(0, 0);
  observer.observe(videos[0]);

  return {
    show(level) {
      if (running && level === state.level) return;
      pausedByVisitor = false;
      set(level === LAST ? { level, muted: false } : { level });
      start();
    },
    togglePlay() {
      pausedByVisitor = running;
      if (running) self.pause();
      else start();
    },
    toggleSound() {
      const muted = !state.muted;
      set({ muted });
      videos.forEach((video, slot) => {
        if (holds[slot] === LAST) video.muted = muted;
      });
    },
    destroy() {
      halt();
      lifetime.abort();
      observer.disconnect();
    },
  };
}

/** How far `ahead` is in front of `behind`, in seconds. Both loop, so the short way around counts. */
function timeBetween(behind: HTMLVideoElement, ahead: HTMLVideoElement): number {
  const { duration } = behind;
  const difference = ahead.currentTime - behind.currentTime;
  if (difference > duration / 2) return difference - duration;
  if (difference < -duration / 2) return difference + duration;
  return difference;
}

/** Calls `then` once, when the video has a frame of its new place on the screen. */
function whenShowing(video: HTMLVideoElement, signal: AbortSignal, then: () => void) {
  let answered = false;
  const isReady = () => !video.seeking && video.readyState >= video.HAVE_CURRENT_DATA;
  const answer = () => {
    if (signal.aborted || answered) return;
    answered = true;
    then();
  };

  const onFrame = () => {
    if (signal.aborted || answered) return;
    if (isReady()) answer();
    else video.requestVideoFrameCallback(onFrame);
  };
  if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(onFrame);

  // For a browser without that callback, or one that skips it for a covered video: the time moves on,
  // and two frames later the picture is painted.
  video.addEventListener(
    'timeupdate',
    () => {
      if (!isReady()) return;
      requestAnimationFrame(() => {
        requestAnimationFrame(answer);
      });
    },
    { signal },
  );
}
