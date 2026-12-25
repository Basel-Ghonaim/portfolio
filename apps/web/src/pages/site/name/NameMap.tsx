import { useLayoutEffect, useRef } from 'react';

import { CHAPTERS } from '../content/chapters.ts';
import { OPENING } from '../content/opening.ts';
import { flyIn, showAfterLanding } from './flyIn.ts';
import { NameLetters, placeOf } from './NameLetters.tsx';
import { NAME_ON_ONE, NAME_ON_TWO, type NameShape } from './nameShape.ts';

// The two last dots touch, so the right one's label is on its right and the others' on their left.
const LABEL_ON_THE_RIGHT = 3;

/** The owner's name, whose five dots lead to the page's five chapters. */
export function NameMap() {
  return (
    <nav aria-label={OPENING.map} className="name-map">
      <Name shape={NAME_ON_TWO} className="word on-two" />
      <Name shape={NAME_ON_ONE} className="word on-one" />
    </nav>
  );
}

/** One of the two layouts. The stylesheet shows the one that fits the screen. */
function Name({ shape, className }: { shape: NameShape; className: string }) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const word = box.current;
    if (word === null || word.offsetWidth === 0) return;
    const scale = word.offsetWidth / shape.width;
    flyIn(word.querySelectorAll<HTMLElement>('.dot'), {
      across: word.offsetWidth * 0.42,
      above: 1100 * scale,
    });
    showAfterLanding(word.querySelectorAll<HTMLElement>('.tag'));
  }, [shape]);

  return (
    <div ref={box} className={className}>
      <NameLetters shape={shape} />
      {shape.dots.map((dot, index) => {
        const chapter = CHAPTERS[index];
        return (
          chapter && (
            <a
              key={chapter.id}
              href={`#${chapter.id}`}
              className={index === LABEL_ON_THE_RIGHT ? 'tag after' : 'tag'}
              style={placeOf(shape, dot)}
            >
              {chapter.name}
            </a>
          )
        );
      })}
    </div>
  );
}
