import { useEffect, useId, useRef, useState } from 'react';

import { CONTROLS } from '../content/controls.ts';
import { say } from '../language/say.ts';

export type Stop = {
  /** The section's id. */
  id: string;
  name: string;
  /** The name as the map's own button holds it. */
  short: string;
  /** One of the five dots of the name. */
  isChapter: boolean;
};

type SectionMapProps = {
  stops: readonly Stop[];
  /** The id of the section on the screen. */
  place: string | undefined;
  /** Folded away, so the bar beside it takes the whole width. */
  isResting: boolean;
};

/**
 * The page's own timeline: a keyframe for each section, the one you are in lit. A phone shows where
 * you are, and a tap opens the names; a computer has room for every keyframe as a link.
 */
export function SectionMap({ stops, place, isResting }: SectionMapProps) {
  const [isOpen, setIsOpen] = useState(false);
  const map = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const current = stops.find(({ id }) => id === place);

  // A scroll, a tap elsewhere, or Escape puts the names away.
  useEffect(() => {
    if (!isOpen) return;
    const close = () => {
      setIsOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && map.current?.contains(event.target)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      toggle.current?.focus();
    };
    window.addEventListener('scroll', close, { passive: true });
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', close);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <nav
      ref={map}
      aria-label={say(CONTROLS.sections)}
      className={isResting ? 'map resting' : 'map'}
    >
      <button
        ref={toggle}
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-label={`${say(CONTROLS.here)} ${current?.name ?? say(CONTROLS.start)}`}
        className="map-toggle"
        onClick={() => {
          setIsOpen((open) => !open);
        }}
      >
        <span className="map-place">{current?.short}</span>
        <span className="map-dots">
          {stops
            .filter(({ isChapter }) => isChapter)
            .map(({ id }) => (
              <i key={id} className={id === place ? 'lit' : undefined} />
            ))}
        </span>
      </button>
      <ol id={listId} className={isOpen ? 'map-stops shown' : 'map-stops'}>
        {stops.map(({ id, name, isChapter }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={id === place ? 'true' : undefined}
              className={isChapter ? undefined : 'minor'}
              onClick={() => {
                setIsOpen(false);
              }}
            >
              <i />
              <span>{name}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
