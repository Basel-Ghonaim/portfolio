import { OPENING, TOP } from '../content/opening.ts';
import { NameMap } from '../name/NameMap.tsx';

/**
 * The first screen: the name, whose five dots are the page's five trades. The page's own HTML holds
 * the same screen without its dots (openingShell.ts), so a change here is made there too.
 */
export function Opening() {
  return (
    <section id={TOP} aria-label={OPENING.name} className="open">
      <div className="top">
        <span>{OPENING.role}</span>
        <span>{OPENING.place}</span>
      </div>
      <NameMap />
      <div className="words">
        <h1>
          <span className="sr-only">{OPENING.name}. </span>
          {OPENING.title}
        </h1>
        <p className="lead">{OPENING.lead}</p>
      </div>
    </section>
  );
}
