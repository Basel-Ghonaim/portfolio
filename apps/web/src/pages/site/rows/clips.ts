import { isStill } from '../motion.ts';

// The page's silent clips play while they are on the screen, and stop while the viewer is open.

/** How much of each video must be on the screen for it to play. */
const needs = new Map<Element, number>();
const inView = new Set<HTMLVideoElement>();
let held = false;
let observer: IntersectionObserver | undefined;

const play = (video: HTMLVideoElement) => {
  // A browser that refuses, in a phone's power saving for one, leaves the poster.
  if (!held && !isStill()) video.play().catch(() => undefined);
};

function observe(entries: IntersectionObserverEntry[]) {
  for (const { target, isIntersecting, intersectionRatio } of entries) {
    const video = target as HTMLVideoElement;
    if (isIntersecting && intersectionRatio >= (needs.get(video) ?? 1)) {
      if (inView.has(video)) continue;
      inView.add(video);
      play(video);
    } else {
      inView.delete(video);
      video.pause();
    }
  }
}

/** Plays `video` whenever this much of it is on the screen. Returns what stops that. */
export function playInView(video: HTMLVideoElement, need = 0.5) {
  observer ??= new IntersectionObserver(observe, { threshold: [0, 0.35, 0.5] });
  needs.set(video, need);
  observer.observe(video);
  return () => {
    observer?.unobserve(video);
    needs.delete(video);
    inView.delete(video);
    video.pause();
  };
}

export function holdClips() {
  held = true;
  for (const video of inView) video.pause();
}

export function releaseClips() {
  held = false;
  for (const video of inView) play(video);
}
