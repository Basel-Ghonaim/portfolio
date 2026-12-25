import type { ReactNode } from 'react';

import { CHAPTERS, type Chapter as ChapterWords } from '../content/chapters.ts';
import { CONTROLS } from '../content/controls.ts';
import type { RowWords } from '../content/rows.ts';
import { say } from '../language/say.ts';
import { NameLetters } from '../name/NameLetters.tsx';
import { NAME_ON_ONE } from '../name/nameShape.ts';

/** A chapter's heading: the name again, its own dot lit, then what the owner does and what it covers. */
export function ChapterHead({ chapter, inset }: { chapter: ChapterWords; inset?: boolean }) {
  return (
    <header className={inset ? 'head in' : 'head'}>
      <a href="#top" aria-label={say(CONTROLS.toName)} className="mark">
        <NameLetters shape={NAME_ON_ONE} lit={CHAPTERS.indexOf(chapter)} />
      </a>
      <h2>{say(chapter.name)}</h2>
      <p className="lead">{say(chapter.lead)}</p>
      <p className="list">{say(chapter.covers)}</p>
    </header>
  );
}

type ChapterProps = { chapter: ChapterWords; className?: string; children: ReactNode };

/** A chapter whose rows run to both edges of the screen. */
export function Chapter({ chapter, className = '', children }: ChapterProps) {
  return (
    <section id={chapter.id} aria-label={say(chapter.name)} className={`ch ${className}`}>
      <ChapterHead chapter={chapter} inset />
      {children}
    </section>
  );
}

/** The words over a row. */
export function RowHead({ title, about }: RowWords) {
  return (
    <div className="sub in">
      <h3>{say(title)}</h3>
      <p>{say(about)}</p>
    </div>
  );
}
