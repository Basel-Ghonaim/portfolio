import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

// How far from the screen a part starts to load what it shows: about a screen ahead.
const AHEAD = '900px 0px';

/**
 * Whether a part of the page has come near the screen, so its pictures load then and not with the
 * page. Once near, it stays so.
 */
export function useIsNear(part: RefObject<Element | null>): boolean {
  const [isNear, setIsNear] = useState(false);
  useEffect(() => {
    const element = part.current;
    if (element === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setIsNear(true);
        observer.disconnect();
      },
      { rootMargin: AHEAD },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [part]);
  return isNear;
}
