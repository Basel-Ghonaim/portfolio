import { useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { flushSync } from 'react-dom';

import { WhatsAppLink } from '../dock/WhatsAppLink.tsx';
import { isStill } from '../motion.ts';
import { holdClips, releaseClips } from '../rows/clips.ts';
import { OpenShowContext, type OpenShow } from './openShow.ts';
import type { Show } from './show.ts';

type View = { list: readonly Show[]; at: number };

/** Holds the page, and opens any of its works alone: whole, with sound, and with the one after it. */
export function Viewer({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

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
        }}
      >
        {view !== null && show !== undefined && (
          <>
            <div className="play">
              <Whole key={show.key} show={show} />
            </div>
            <div className="bar">
              <p className="cap">
                <b>{show.title}</b>
                <span>{lineOf(show)}</span>
              </p>
              <div className="keys">
                <button
                  type="button"
                  aria-label="اللي قبله"
                  className="prev"
                  disabled={view.at === 0}
                  onClick={() => {
                    open(view.list, view.at - 1);
                  }}
                />
                <span className="count">
                  {view.at + 1} من {view.list.length}
                </span>
                <button
                  type="button"
                  aria-label="اللي بعده"
                  className="next"
                  disabled={view.at === view.list.length - 1}
                  onClick={() => {
                    open(view.list, view.at + 1);
                  }}
                />
              </div>
              <WhatsAppLink message={messageAbout(show)}>بدي زيه</WhatsAppLink>
            </div>
          </>
        )}
        <button
          type="button"
          aria-label="سكّر"
          className="shut"
          onClick={() => {
            dialog.current?.close();
          }}
        />
      </dialog>
    </>
  );
}

const lineOf = ({ line, credit }: Show) => (credit === undefined ? line : `${line}. ${credit}`);

const messageAbout = ({ kind, title }: Show) =>
  `مرحبا باسل، شفت ${kind === 'set' ? 'تصاميم ' : ''}«${title}» بموقعك وبدي إشي زيه.`;

/** The work itself, as large as the screen allows. */
function Whole({ show }: { show: Show }) {
  // The row's clip stands in for a whole video that does not load.
  const [failed, setFailed] = useState(false);
  if (show.kind === 'image') return <img src={show.src} alt={show.title} />;
  if (show.kind === 'set') {
    return (
      <div className="all" style={fitting(show.images.length, show.tall ? 16 / 9 : 5 / 4)}>
        {show.images.map((image, index) => (
          <img key={image} src={image} alt={`${show.title}، بوست ${String(index + 1)}`} />
        ))}
      </div>
    );
  }
  return (
    <video
      src={failed && show.clipUrl !== null ? show.clipUrl : show.videoUrl}
      poster={show.coverUrl}
      aria-label={show.title}
      controls
      loop
      playsInline
      preload="metadata"
      autoPlay={failed && !isStill()}
      onError={() => {
        setFailed(true);
      }}
    />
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
