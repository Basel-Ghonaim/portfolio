import { CHAPTERS } from '../content/chapters.ts';
import { TOP } from '../content/opening.ts';
import { useIsAside } from './aside.ts';
import { SectionMap, type Stop } from './SectionMap.tsx';
import { usePlace } from './usePlace.ts';
import { WhatsAppLink } from './WhatsAppLink.tsx';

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
  const isAtTop = place === TOP;
  return (
    // `at-top`: on a screen too short for the opening, the dock waits for the page to move.
    <div className={`dock${isAside ? ' off' : ''}${isAtTop ? ' at-top' : ''}`}>
      <SectionMap stops={STOPS} place={place} isResting={isAtTop} />
      <WhatsAppLink>احكيلي على واتساب</WhatsAppLink>
    </div>
  );
}
