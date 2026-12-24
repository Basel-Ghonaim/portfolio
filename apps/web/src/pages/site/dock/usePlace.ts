import { useEffect, useState } from 'react';

// The line a section must cross to be the one the visitor is in: a third down the screen, so a short
// section that a link has just led to counts too.
const READING_LINE = '-33% 0px -67% 0px';

/** The id of the section on the screen, out of `ids`, which must keep its identity. */
export function usePlace(ids: readonly string[]): string | undefined {
  const [place, setPlace] = useState(ids[0]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.findLast((entry) => entry.isIntersecting);
        if (entered !== undefined) setPlace(entered.target.id);
      },
      { rootMargin: READING_LINE },
    );
    for (const id of ids) {
      const section = document.getElementById(id);
      if (section !== null) observer.observe(section);
    }
    return () => {
      observer.disconnect();
    };
  }, [ids]);
  return place;
}
