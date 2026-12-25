import { useEffect, useRef, useState } from 'react';

import { useAside } from '../dock/aside.ts';
import { WhatsAppLink } from '../dock/WhatsAppLink.tsx';
import { isWide } from '../motion.ts';
import { flyIn } from '../name/flyIn.ts';
import { drawWord } from './letters.ts';

const SAMPLE = 'اسم مشروعك';
const TYPING_MS = 350;
// A name with no Arabic letter is read from the left. The mark after its given stop keeps the stop at
// the name's end, where the page's own direction would put it before the first letter.
const ARABIC = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
const STOP = ' .';
const STOP_FROM_THE_LEFT = ' .\u200E';

/** A template the visitor can try: their project's name, moved the way the owner's name moves. */
export function Template() {
  const [typed, setTyped] = useState('');
  const [isDotless, setIsDotless] = useState(false);
  const out = useRef<HTMLDivElement>(null);
  const area = useAside<HTMLDivElement>('on the screen');
  const name = typed.trim().replace(/\s+/g, ' ');

  useEffect(() => {
    const box = out.current;
    if (box === null) return;
    let isLive = true;
    let drawnWidth = 0;

    const draw = () => {
      if (!isLive) return;
      drawnWidth = box.clientWidth;
      setIsDotless(drawInto(box, name || SAMPLE) && name !== '');
    };
    const start = () => {
      void typefaceOf(box).then(draw);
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
      <h2 id="tpl-title">درست برمجة، فببني قوالب</h2>
      <p className="lead">القالب بينعمل مرة، وبعدها بتغيّر الكلام والحركة بتضل. جرّب واحد:</p>
      <div ref={area} className="try">
        <label htmlFor="project">اكتب اسم مشروعك</label>
        <input
          id="project"
          maxLength={22}
          autoComplete="off"
          placeholder="مثلاً: قهوة البلد"
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
        />
        <div ref={out} aria-hidden className="word" />
        <p aria-live="polite" className="note">
          {isDotless && 'ما في نقاط بالاسم؟ هاي نقطة مني.'}
        </p>
        <WhatsAppLink message={name === '' ? undefined : `مرحبا باسل، اسم مشروعي: ${name}`}>
          ابعتلي الاسم على واتساب
        </WhatsAppLink>
      </div>
    </section>
  );
}

/**
 * Waits for the typeface the word will be drawn in, since a picture does not change once a typeface
 * comes: the first of the box's own that loads. One that fails leaves its place to the next.
 */
async function typefaceOf(box: HTMLElement) {
  for (const family of getComputedStyle(box).fontFamily.split(',')) {
    const faces = await document.fonts.load(`900 40px ${family}`, 'ب').catch(() => []);
    if (faces.length > 0) return;
  }
}

/** Draws the word and lets its dots fly in. A word with none is given a full stop, and says so. */
function drawInto(box: HTMLElement, text: string): boolean {
  const largest = isWide() ? 260 : 150;
  const own = drawWord(box, text, largest);
  const stop = ARABIC.test(text) ? STOP : STOP_FROM_THE_LEFT;
  const withStop = own?.dots.length === 0 ? drawWord(box, text + stop, largest) : null;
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
