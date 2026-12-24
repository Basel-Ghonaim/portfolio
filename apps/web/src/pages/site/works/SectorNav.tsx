import { useEffect, useState } from 'react';

import type { Sector } from '@portfolio/shared/works';
import { cn } from '@shared/design-system';

import { SECTOR_NAMES, sectorId } from './sectors.ts';
import type { SectorWorks } from './sectors.ts';

// The line a section must cross to be the one in view: two fifths down the screen.
const READING_LINE = '-40% 0px -59% 0px';

/** The chips that jump to each sector. The one in view is marked. */
export function SectorNav({ groups }: { groups: SectorWorks[] }) {
  const [inView, setInView] = useState<Sector | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((entry) => entry.isIntersecting);
        const group = groups.find(({ sector }) => sectorId(sector) === entered?.target.id);
        if (group !== undefined) setInView(group.sector);
      },
      { rootMargin: READING_LINE },
    );
    for (const { sector } of groups) {
      const section = document.getElementById(sectorId(sector));
      if (section !== null) observer.observe(section);
    }
    return () => {
      observer.disconnect();
    };
  }, [groups]);

  return (
    <nav aria-label="المجالات" className="sticky top-0 z-sticky -mx-4 bg-background px-4 py-2">
      <ul className="flex gap-2">
        {groups.map(({ sector }) => (
          <li key={sector} className="flex-1 sm:flex-none">
            <a
              href={`#${sectorId(sector)}`}
              aria-current={sector === inView ? 'true' : undefined}
              className={cn(
                'flex h-11 items-center justify-center rounded-md text-label outline-offset-2 outline-ring transition-colors focus-visible:outline-2 sm:px-6',
                sector === inView
                  ? 'bg-spark text-background'
                  : 'bg-secondary text-secondary-foreground hover:bg-accent',
              )}
            >
              {SECTOR_NAMES[sector]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
