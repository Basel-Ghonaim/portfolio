import { useEffect, useState } from 'react';

import type { Kind, PublicWork } from '@portfolio/shared/works';
import { embeddedWorks } from '@shared/works';

import { Chapter, ChapterHead, RowHead } from './chapters/Chapter.tsx';
import { Closing } from './chapters/Closing.tsx';
import { FilmReel } from './chapters/FilmReel.tsx';
import { Layers } from './chapters/Layers.tsx';
import { Opening } from './chapters/Opening.tsx';
import { WorkSteps } from './chapters/WorkSteps.tsx';
import { AI, EDITING, LOOK, MOTION, WRITING } from './content/chapters.ts';
import { FILM } from './content/film.ts';
import { COVERS, DESIGNS } from './content/looks.ts';
import { CHARACTERS, PEOPLE, POSTS, REAL, REEL_COVERS } from './content/rows.ts';
import { Dock } from './dock/Dock.tsx';
import { say } from './language/say.ts';
import { Row } from './rows/Row.tsx';
import { Template } from './template/Template.tsx';
import { showOf } from './viewer/show.ts';
import { Viewer } from './viewer/Viewer.tsx';

import './site.css';

const showsOf = (works: PublicWork[], kind: Kind) =>
  works.filter((work) => work.kind === kind).map(showOf);

/**
 * The public page, in the language of its address. The five dots of the owner's name are keyframes, one
 * for each trade, and each leads to its chapter; then a template to try, and the way to write to them.
 */
export function SitePage() {
  // The rows measure their works, so each list keeps its identity.
  const [rows] = useState(() => {
    const works = embeddedWorks();
    return {
      editing: showsOf(works, 'editing'),
      motion: showsOf(works, 'motion'),
      people: showsOf(works, 'people'),
      characters: showsOf(works, 'characters'),
    };
  });

  // The page is drawn after it loads, so the browser has not found the section a link names.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id !== '') document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <div className="site-page">
      <Viewer>
        <main>
          <Opening />

          <section id={WRITING.id} aria-label={say(WRITING.name)} className="ch dark film">
            <div className="in">
              <ChapterHead chapter={WRITING} />
              {FILM !== null && <FilmReel film={FILM} />}
            </div>
            {/* Apart from the film, which on a computer shares its lines with the chapter's words. */}
            <div className="in">
              <WorkSteps />
            </div>
          </section>

          <Chapter chapter={EDITING} className="deep">
            <Layers others={rows.editing} />
            {rows.editing.length > 0 && (
              <>
                <RowHead {...REAL} />
                <Row label={say(REAL.title)} shows={rows.editing} />
              </>
            )}
          </Chapter>

          <Chapter chapter={MOTION}>
            {rows.motion.length > 0 && <Row label={say(MOTION.name)} shows={rows.motion} />}
          </Chapter>

          <Chapter chapter={AI} className="paper">
            {rows.people.length > 0 && (
              <>
                <RowHead {...PEOPLE} />
                <Row label={say(PEOPLE.title)} shows={rows.people} />
              </>
            )}
            {rows.characters.length > 0 && (
              <>
                <RowHead {...CHARACTERS} />
                <Row label={say(CHARACTERS.title)} shows={rows.characters} />
              </>
            )}
          </Chapter>

          <Chapter chapter={LOOK} className="deep">
            <RowHead {...POSTS} />
            <Row label={say(POSTS.title)} shows={DESIGNS} size="projects" />
            <RowHead {...REEL_COVERS} />
            <Row label={say(REEL_COVERS.title)} shows={COVERS} size="covers" />
          </Chapter>

          <Template />
          <Closing />
        </main>
        <Dock />
      </Viewer>
    </div>
  );
}
