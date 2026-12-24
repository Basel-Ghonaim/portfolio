import type { ReactNode } from 'react';

import { CHAPTERS, type Chapter as ChapterWords } from '../content/chapters.ts';
import { NameLetters } from '../name/NameLetters.tsx';
import { NAME_ON_ONE } from '../name/nameShape.ts';

/** A chapter's heading: the name again, its own dot lit, then what the owner does and what it covers. */
export function ChapterHead({ chapter, inset }: { chapter: ChapterWords; inset?: boolean }) {
  return (
    <header className={inset ? 'head in' : 'head'}>
      <a href="#top" aria-label="ارجع للاسم" className="mark">
        <NameLetters shape={NAME_ON_ONE} lit={CHAPTERS.indexOf(chapter)} />
      </a>
      <h2>{chapter.name}</h2>
      <p className="lead">{chapter.lead}</p>
      <p className="list">{chapter.covers}</p>
    </header>
  );
}

type ChapterProps = { chapter: ChapterWords; className?: string; children: ReactNode };

/** A chapter whose rows run to both edges of the screen. */
export function Chapter({ chapter, className = '', children }: ChapterProps) {
  return (
    <section id={chapter.id} aria-label={chapter.name} className={`ch ${className}`}>
      <ChapterHead chapter={chapter} inset />
      {children}
    </section>
  );
}

/** The words over a row. */
export function RowHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="sub in">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
