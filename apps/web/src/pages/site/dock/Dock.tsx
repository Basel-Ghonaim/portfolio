import { CHAPTERS } from '../content/chapters.ts';
import { CONTROLS, MESSAGE_FROM } from '../content/controls.ts';
import { TOP } from '../content/opening.ts';
import { LANGUAGE, say } from '../language/say.ts';
import { useIsAside } from './aside.ts';
import { SectionMap, type Stop } from './SectionMap.tsx';
import { usePlace } from './usePlace.ts';
import { WhatsAppLink } from './WhatsAppLink.tsx';

const END = 'end';

const STOPS: readonly Stop[] = [
  ...CHAPTERS.map(({ id, name, short }) => ({
    id,
    name: say(name),
    short: say(short),
    isChapter: true,
  })),
  { id: 'tpl', name: say(CONTROLS.templates), short: say(CONTROLS.templates), isChapter: false },
  { id: END, name: say(CONTROLS.contact), short: say(CONTROLS.contact), isChapter: false },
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
  // The opening and the closing are the whole page's: a message from there names no section.
  const section = place === END ? undefined : STOPS.find(({ id }) => id === place)?.name;
  return (
    // `at-top`: on a screen too short for the opening, the dock waits for the page to move.
    <div className={`dock${isAside ? ' off' : ''}${isAtTop ? ' at-top' : ''}`}>
      <SectionMap stops={STOPS} place={place} isResting={isAtTop} />
      <WhatsAppLink hasPhoto message={MESSAGE_FROM[LANGUAGE](section)}>
        {say(CONTROLS.write)}
      </WhatsAppLink>
    </div>
  );
}
