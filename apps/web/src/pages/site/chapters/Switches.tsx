import { useEffect } from 'react';

import { SWITCHES } from '../content/opening.ts';
import { ADDRESSES } from '../language/languages.ts';
import { LANGUAGE, say } from '../language/say.ts';
import { HALF_LIT } from '../theme/halfLit.ts';
import { followDevice, switchTheme, useIsDark } from '../theme/theme.ts';

/** The way to the page in the other language, and between its light and dark modes. */
export function Switches() {
  const isDark = useIsDark();
  const other = LANGUAGE === 'ar' ? 'en' : 'ar';
  useEffect(() => followDevice(), []);
  return (
    <div className="switches">
      <a href={ADDRESSES[other]} hrefLang={other} lang={other} aria-label={say(SWITCHES.otherName)}>
        {say(SWITCHES.other)}
      </a>
      <button
        type="button"
        aria-label={say(SWITCHES.dark)}
        aria-pressed={isDark}
        onClick={(event) => {
          switchTheme(event.currentTarget);
        }}
      >
        <svg viewBox={HALF_LIT.box} aria-hidden>
          <path className="edge" d={HALF_LIT.edge} />
          <path d={HALF_LIT.half} />
        </svg>
      </button>
    </div>
  );
}
