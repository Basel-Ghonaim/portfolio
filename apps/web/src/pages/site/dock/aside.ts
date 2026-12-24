import { useEffect, useRef, useSyncExternalStore } from 'react';

// The dock steps aside while something the visitor uses is under it, or while the page itself asks
// to be written to. Each such part says so here.

const busy = new Set<Element>();
const listeners = new Set<() => void>();

function mark(entries: IntersectionObserverEntry[]) {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) busy.add(target);
    else busy.delete(target);
  }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Whether the dock is out of the way. */
export const useIsAside = () => useSyncExternalStore(subscribe, () => busy.size > 0);

// The dock's own height, with the space under and over it.
const DOCK_HEIGHT = 100;

/** The part of the page that sends the dock away: while it is on the screen, or only under the dock. */
export function useAside<Part extends Element>(when: 'on the screen' | 'under the bar') {
  const part = useRef<Part>(null);
  useEffect(() => {
    const element = part.current;
    if (element === null) return;
    let observer: IntersectionObserver;
    const observe = () => {
      observer = new IntersectionObserver(
        mark,
        when === 'on the screen'
          ? { threshold: 0.4 }
          : { rootMargin: `${String(DOCK_HEIGHT - window.innerHeight)}px 0px 0px 0px` },
      );
      observer.observe(element);
    };
    // The strip under the dock is measured from the screen's top, so a new height moves it.
    const onResize = () => {
      observer.disconnect();
      observe();
    };
    observe();
    if (when === 'under the bar') window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      observer.disconnect();
      busy.delete(element);
      for (const listener of listeners) listener();
    };
  }, [when]);
  return part;
}
