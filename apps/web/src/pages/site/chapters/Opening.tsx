import { OPENING, TOP } from '../content/opening.ts';
import { LANGUAGE, say } from '../language/say.ts';
import { NameMap } from '../name/NameMap.tsx';
import { Switches } from './Switches.tsx';

const IS_ENGLISH = LANGUAGE === 'en';

/**
 * The first screen: the name, whose five dots are the page's five trades. The page's own HTML holds
 * the same screen without its dots (openingShell.ts), so a change here is made there too.
 */
export function Opening() {
  return (
    <section id={TOP} aria-label={say(OPENING.name)} className="open">
      <div className="top">
        <span>{say(OPENING.role)}</span>
        {!IS_ENGLISH && <span>{say(OPENING.place)}</span>}
        <Switches />
      </div>
      <NameMap />
      <div className="words">
        <h1>
          <span className={IS_ENGLISH ? 'who' : 'sr-only'}>{say(OPENING.name)}. </span>
          {say(OPENING.title)}
        </h1>
        <p className="lead">
          {say(OPENING.lead)}
          {IS_ENGLISH && ` ${say(OPENING.place)}.`}
        </p>
      </div>
    </section>
  );
}
