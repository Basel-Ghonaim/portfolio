import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { flushSync } from 'react-dom';

import { wholeOf } from '@shared/works';

import { CONTROLS, MESSAGE_ABOUT } from '../content/controls.ts';
import { WhatsAppLink } from '../dock/WhatsAppLink.tsx';
import { ARROW_STEPS, LANGUAGE, say } from '../language/say.ts';
import { isStill } from '../motion.ts';
import { holdClips, releaseClips } from '../rows/clips.ts';
import { OpenShowContext, type OpenShow } from './openShow.ts';
import type { Show } from './show.ts';

type View = { list: readonly Show[]; at: number };

/** Holds the page, and opens any of its works alone: whole, with sound, and with the one after it. */
export function Viewer({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  // Whether the viewer has its own step in the browser's history, and whether it is taking it back.
  const stepped = useRef(false);
  const leaving = useRef(false);

  // A phone's back button closes the viewer, where it would have left the page with a work open.
  useEffect(() => {
    const onBack = () => {
      if (leaving.current) {
        leaving.current = false;
        return;
      }
      if (!stepped.current) return;
      stepped.current = false;
      dialog.current?.close();
    };
    window.addEventListener('popstate', onBack);
    return () => {
      window.removeEventListener('popstate', onBack);
    };
  }, []);

  // The video must be in the page, and started, before the tap ends: iOS allows sound only then.
  const open: OpenShow = (list, at) => {
    flushSync(() => {
      setView({ list, at });
    });
    const element = dialog.current;
    if (element === null) return;
    if (!element.open) {
      holdClips();
      element.showModal();
      element.focus();
      window.history.pushState({ viewer: true }, '');
      stepped.current = true;
    }
    if (!isStill())
      element
        .querySelector('video')
        ?.play()
        .catch(() => undefined);
  };

  const show = view?.list[view.at];
  return (
    <>
      <OpenShowContext value={open}>{children}</OpenShowContext>
      <dialog
        ref={dialog}
        tabIndex={-1}
        aria-label={show?.title}
        className="view"
        onClose={() => {
          setView(null);
          releaseClips();
          // Closed by its own button or by Escape: its step in the history goes with it.
          if (!stepped.current) return;
          stepped.current = false;
          leaving.current = true;
          window.history.back();
        }}
        onKeyDown={(event) => {
          // The arrows move between the works, unless a video has the keys: there they move through it.
          const step = ARROW_STEPS.get(event.key);
          if (view === null || step === undefined) return;
          if (event.target instanceof HTMLVideoElement) return;
          const to = view.at + step;
          if (to < 0 || to >= view.list.length) return;
          event.preventDefault();
          open(view.list, to);
        }}
      >
        {view !== null && show !== undefined && (
          <>
            <div className="play">
              <Whole key={show.key} show={show} />
            </div>
            <div className="bar">
              <p className="cap">
                <b>
                  <bdi>{show.title}</bdi>
                </b>
                <span>
                  <bdi>{show.line}</bdi>
                </span>
              </p>
              <div className="keys">
                <button
                  type="button"
                  aria-label={say(CONTROLS.previous)}
                  className="prev"
                  disabled={view.at === 0}
                  onClick={() => {
                    open(view.list, view.at - 1);
                  }}
                />
                <span className="count">
                  {view.at + 1} {say(CONTROLS.of)} {view.list.length}
                </span>
                <button
                  type="button"
                  aria-label={say(CONTROLS.next)}
                  className="next"
                  disabled={view.at === view.list.length - 1}
                  onClick={() => {
                    open(view.list, view.at + 1);
                  }}
                />
              </div>
              <WhatsAppLink message={MESSAGE_ABOUT[LANGUAGE](show.title, show.kind === 'set')}>
                {say(CONTROLS.want)}
              </WhatsAppLink>
            </div>
          </>
        )}
        <button
          type="button"
          aria-label={say(CONTROLS.close)}
          className="shut"
          onClick={() => {
            dialog.current?.close();
          }}
        />
      </dialog>
    </>
  );
}

/** One post of a project, by its number. */
const postOf = ({ title }: Show, index: number) =>
  `${title}${say(CONTROLS.post)} ${String(index + 1)}`;

/** The work itself, as large as the screen allows. */
function Whole({ show }: { show: Show }) {
  // How many addresses did not load.
  const [failed, setFailed] = useState(0);
  if (show.kind === 'image') return <img src={show.src} alt={show.title} />;
  if (show.kind === 'set') return <Posts show={show} />;
  // A light version is made some minutes after its upload: until then the video as it was uploaded
  // plays. The row's clip stands in for one that does not load at all.
  const sources = [...new Set([show.videoUrl, wholeOf(show.videoUrl), show.clipUrl])];
  return (
    <video
      src={sources[failed] ?? show.clipUrl}
      poster={show.coverUrl}
      aria-label={show.title}
      controls
      controlsList="nodownload"
      loop
      playsInline
      preload="metadata"
      autoPlay={failed > 0 && !isStill()}
      onError={() => {
        setFailed((count) => Math.min(count + 1, sources.length - 1));
      }}
    />
  );
}

/** A project's posts together. A tap on one shows it alone, and a tap on that brings them all back. */
function Posts({ show }: { show: Extract<Show, { kind: 'set' }> }) {
  const [alone, setAlone] = useState<number | null>(null);
  const picture = alone === null ? undefined : show.images[alone];
  if (alone !== null && picture !== undefined) {
    return (
      <button
        type="button"
        aria-label={say(CONTROLS.allPosts)}
        className="one"
        onClick={() => {
          setAlone(null);
        }}
      >
        <img src={picture} alt={postOf(show, alone)} />
      </button>
    );
  }
  return (
    <div className="all" style={fitting(show.images.length, show.tall ? 16 / 9 : 5 / 4)}>
      {show.images.map((image, index) => (
        <button
          key={image}
          type="button"
          aria-label={`${say(CONTROLS.enlarge)} ${postOf(show, index)}`}
          onClick={() => {
            setAlone(index);
          }}
        >
          <img src={image} alt="" />
        </button>
      ))}
    </div>
  );
}

/** The columns, and their width, that show `count` pictures largest on a computer's screen. */
function fitting(count: number, ratio: number): CSSProperties {
  const gap = 12;
  // What the words beside them, and the margins, leave.
  const width = window.innerWidth - 530;
  const height = window.innerHeight - 48;
  let best = { size: 0, columns: 1 };
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const size = Math.max(
      0,
      Math.min((width - gap * (columns - 1)) / columns, (height - gap * (rows - 1)) / rows / ratio),
    );
    // Whole rows are worth a few pixels.
    const isFull = count % columns === 0;
    if (size > best.size + 4 || (isFull && size > best.size - 4)) best = { size, columns };
  }
  const pixels = Math.floor(best.size);
  return { '--c': best.columns, '--w': `${String(pixels)}px` } as CSSProperties;
}
