import { CHAPTERS } from '../content/chapters.ts';
import { useIsAside } from './aside.ts';
import { SectionMap, type Stop } from './SectionMap.tsx';
import { usePlace } from './usePlace.ts';
import { WhatsAppLink } from './WhatsAppLink.tsx';

export const TOP = 'top';

const STOPS: readonly Stop[] = [
  ...CHAPTERS.map(({ id, name }) => ({ id, name, isChapter: true })),
  { id: 'tpl', name: 'القوالب', isChapter: false },
  { id: 'end', name: 'تواصل', isChapter: false },
];

const PLACES = [TOP, ...STOPS.map(({ id }) => id)];

/**
 * What stays on the screen: the way to write to the owner and, once the name has scrolled away, the
 * way between the sections. In the opening the name itself is that map.
 */
export function Dock() {
  const isAside = useIsAside();
  const place = usePlace(PLACES);
  return (
    <div className={isAside ? 'dock off' : 'dock'}>
      <SectionMap stops={STOPS} place={place} isResting={place === TOP} />
      <WhatsAppLink>احكيلي على واتساب</WhatsAppLink>
    </div>
  );
}
