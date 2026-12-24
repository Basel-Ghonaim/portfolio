import { useEffect, useState } from 'react';

import type { Kind, PublicWork } from '@portfolio/shared/works';
import { embeddedWorks } from '@shared/works';

import { Chapter, ChapterHead, RowHead } from './chapters/Chapter.tsx';
import { Closing } from './chapters/Closing.tsx';
import { FilmReel } from './chapters/FilmReel.tsx';
import { Layers } from './chapters/Layers.tsx';
import { Opening } from './chapters/Opening.tsx';
import { AI, EDITING, LOOK, MOTION, WRITING } from './content/chapters.ts';
import { FILM } from './content/film.ts';
import { COVERS, DESIGNS } from './content/looks.ts';
import { Dock } from './dock/Dock.tsx';
import { Row } from './rows/Row.tsx';
import { Template } from './template/Template.tsx';
import { showOf } from './viewer/show.ts';
import { Viewer } from './viewer/Viewer.tsx';

import './site.css';

const showsOf = (works: PublicWork[], kind: Kind) =>
  works.filter((work) => work.kind === kind).map(showOf);

/**
 * The public page. The five dots of the owner's name are keyframes, one for each trade, and each
 * leads to its chapter; then a template to try, and the way to write to the owner.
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

          <section id={WRITING.id} aria-label={WRITING.name} className="ch dark film">
            <div className="in">
              <ChapterHead chapter={WRITING} />
              {FILM !== null && <FilmReel film={FILM} />}
            </div>
          </section>

          <Chapter chapter={EDITING} className="deep">
            <Layers others={rows.editing} />
            {rows.editing.length > 0 && (
              <>
                <RowHead title="تصوير حقيقي">ناس قدام الكاميرا، فعاليات، وشغل من الميدان.</RowHead>
                <Row label="تصوير حقيقي" shows={rows.editing} />
              </>
            )}
          </Chapter>

          <Chapter chapter={MOTION}>
            {rows.motion.length > 0 && <Row label={MOTION.name} shows={rows.motion} />}
          </Chapter>

          <Chapter chapter={AI} className="paper">
            {rows.people.length > 0 && (
              <>
                <RowHead title="شخصيات زي الحقيقية">
                  هدول الناس مش موجودين. ونفس المعلمة ونفس البنت بيرجعوا من فيديو لفيديو.
                </RowHead>
                <Row label="شخصيات زي الحقيقية" shows={rows.people} />
              </>
            )}
            <div className="in">
              <div aria-hidden className="ten">
                {Array.from({ length: 10 }, (_, index) => (
                  <i key={index} />
                ))}
              </div>
              <p className="grew">مركز الواحة بالخليل طلب عينة وحدة. صارت باقة من 10 فيديوهات.</p>
            </div>
            {rows.characters.length > 0 && (
              <>
                <RowHead title="شخصيات إلكترونية">مذيع بيطلع بكل حلقة، وديك بيقدّم العروض.</RowHead>
                <Row label="شخصيات إلكترونية" shows={rows.characters} />
              </>
            )}
          </Chapter>

          <Chapter chapter={LOOK} className="deep">
            <RowHead title="سوشيال ميديا">كل مشروع إله شكله. تصميم إسلام غنيم.</RowHead>
            <Row label="سوشيال ميديا" shows={DESIGNS} size="projects" />
            <RowHead title="أغلفة الريلز">أول لقطة بتنشاف.</RowHead>
            <Row label="أغلفة الريلز" shows={COVERS} size="covers" />
          </Chapter>

          <Template />
          <Closing />
        </main>
        <Dock />
      </Viewer>
    </div>
  );
}
