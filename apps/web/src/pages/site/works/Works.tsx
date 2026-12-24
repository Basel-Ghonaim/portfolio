import { useState } from 'react';

import { embeddedWorks } from '@shared/works';

import { WHATSAPP_URL } from '../contactLinks.ts';
import { groupBySector, SECTOR_NAMES, sectorId } from './sectors.ts';
import { SectorNav } from './SectorNav.tsx';
import { WorkCard } from './WorkCard.tsx';

/** The works, by sector: a row for each, swiped sideways on a phone. */
export function Works() {
  const [groups] = useState(() => groupBySector(embeddedWorks()));

  return (
    <section aria-labelledby="works-title" className="pt-16 md:pt-24">
      <h2 id="works-title" className="mb-2 text-heading-1">
        الأعمال
      </h2>
      {groups.length === 0 ? (
        <p className="text-body text-muted-foreground">
          الأعمال مش ظاهرة هلأ. اطلبها مني{' '}
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener"
            className="rounded-sm text-foreground underline underline-offset-4 outline-offset-2 outline-ring focus-visible:outline-2"
          >
            على واتساب
          </a>
          .
        </p>
      ) : (
        <>
          <SectorNav groups={groups} />
          {groups.map(({ sector, works }) => (
            <section
              key={sector}
              id={sectorId(sector)}
              aria-labelledby={`${sectorId(sector)}-title`}
              className="scroll-mt-15 pt-6 pb-6 md:pb-10"
            >
              <h3 id={`${sectorId(sector)}-title`} className="mb-3 text-heading-2">
                {SECTOR_NAMES[sector]}
              </h3>
              <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 items-start gap-3 overflow-x-auto px-4 py-1 md:flex-wrap md:gap-x-5 md:gap-y-8 md:overflow-visible">
                {works.map((work) => (
                  <WorkCard key={work.id} work={work} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </section>
  );
}
