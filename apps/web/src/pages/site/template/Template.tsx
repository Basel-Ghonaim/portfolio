import { useEffect, useRef, useState } from 'react';

import { CONTROLS, MESSAGE_FROM } from '../content/controls.ts';
import { TEMPLATE } from '../content/template.ts';
import { useAside } from '../dock/aside.ts';
import { WhatsAppLink } from '../dock/WhatsAppLink.tsx';
import { LANGUAGE, say } from '../language/say.ts';
import { isWide } from '../motion.ts';
import { flyIn } from '../name/flyIn.ts';
import { DOTTED, drawWord } from './letters.ts';

const TYPING_MS = 350;
/** What a name with no dot is given, at its end. */
const STOP = ' .';

/** A template the visitor can try: their project's name, moved the way the owner's name moves. */
export function Template() {
  const [typed, setTyped] = useState('');
  const [isDotless, setIsDotless] = useState(false);
  const out = useRef<HTMLDivElement>(null);
  const area = useAside<HTMLDivElement>('on the screen');
  const name = typed.trim().replace(/\s+/g, ' ');
  const message =
    name === ''
      ? MESSAGE_FROM[LANGUAGE](say(CONTROLS.templates))
      : `${say(TEMPLATE.message)} ${name}`;

  useEffect(() => {
    const box = out.current;
    if (box === null) return;
    const word = name || say(TEMPLATE.sample);
    let isLive = true;
    let drawnWidth = 0;

    const draw = () => {
      if (!isLive) return;
      drawnWidth = box.clientWidth;
      setIsDotless(drawInto(box, word) && name !== '');
    };
    const start = () => {
      void typefaceOf(box, word).then(draw);
    };
    const typing = window.setTimeout(start, name === '' ? 0 : TYPING_MS);
    const resized = new ResizeObserver(() => {
      if (drawnWidth !== 0 && box.clientWidth !== drawnWidth) draw();
    });
    resized.observe(box);
    return () => {
      isLive = false;
      window.clearTimeout(typing);
      resized.disconnect();
    };
  }, [name]);

  return (
    <section id="tpl" aria-labelledby="tpl-title" className="ch dark tpl in">
      <h2 id="tpl-title">{say(TEMPLATE.title)}</h2>
      <p className="lead">{say(TEMPLATE.lead)}</p>
      <div ref={area} className="try">
        <label htmlFor="project">{say(TEMPLATE.label)}</label>
        <input
          id="project"
          maxLength={22}
          autoComplete="off"
          placeholder={say(TEMPLATE.example)}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
        />
        <div ref={out} aria-hidden className="word" />
        <p aria-live="polite" className="note">
          {isDotless && say(TEMPLATE.given)}
        </p>
        <WhatsAppLink message={message}>{say(TEMPLATE.send)}</WhatsAppLink>
      </div>
    </section>
  );
}

/**
 * Waits for the typeface the word will be drawn in, since a picture does not change once a typeface
 * comes: the first of the box's own that loads. One that fails leaves its place to the next. A typeface
 * comes in parts, each with its own letters, so every letter that may be drawn is waited for: the word's,
 * the stop's, and the one whose dot is the typeface's.
 */
async function typefaceOf(box: HTMLElement, word: string) {
  const partsWith = (letters: string, family: string) =>
    document.fonts.load(`900 40px ${family}`, letters).catch(() => []);
  for (const family of getComputedStyle(box).fontFamily.split(',')) {
    const [dotted, own] = await Promise.all([
      partsWith(DOTTED, family),
      partsWith(word + STOP, family),
    ]);
    if (dotted.length + own.length > 0) return;
  }
}

/** Draws the word and lets its dots fly in. A word with none is given a full stop, and says so. */
function drawInto(box: HTMLElement, text: string): boolean {
  const largest = isWide() ? 260 : 150;
  const own = drawWord(box, text, largest);
  const withStop = own?.dots.length === 0 ? drawWord(box, text + STOP, largest) : null;
  // A stand-in typeface has other dots: the word is then shown as it is.
  const isGiven = withStop !== null && withStop.dots.length > 0;
  const word = isGiven ? withStop : own;
  if (word === null) return false;

  const dots = word.dots.map(({ x, y, side }) => {
    const dot = document.createElement('i');
    dot.className = 'dot';
    // Two side by side stand clear of each other.
    dot.style.left = `${String(x + side * word.dot * 0.01)}px`;
    dot.style.top = `${String(y)}px`;
    dot.style.width = `${String(word.dot)}px`;
    return dot;
  });
  box.replaceChildren(word.canvas, ...dots);
  flyIn(dots, { across: box.clientWidth * 0.42, above: word.size * 1.1 });
  return isGiven;
}
