import { useEffect, useState } from 'react';

import { isWide } from '../motion.ts';

// A tap on a dot of the name leads straight to a row, past the point where its covers would have begun
// to load. So the first works of every row load early, once the first screen has all it needs.

/** How many works of a row the screen shows at once. */
const ON_A_COMPUTER = 5;
const ON_A_PHONE = 2;

/** What the opening's own movement takes, once the page has loaded. */
const OPENING_MS = 1500;

/** How many of a row's first works may load before the row is near: none until the opening is done. */
export function useAhead(): number {
  const [ahead, setAhead] = useState(0);
  useEffect(() => {
    let timer: number | undefined;
    const rest = () => {
      timer = window.setTimeout(() => {
        setAhead(isWide() ? ON_A_COMPUTER : ON_A_PHONE);
      }, OPENING_MS);
    };
    if (document.readyState === 'complete') rest();
    else window.addEventListener('load', rest, { once: true });
    return () => {
      window.removeEventListener('load', rest);
      window.clearTimeout(timer);
    };
  }, []);
  return ahead;
}
