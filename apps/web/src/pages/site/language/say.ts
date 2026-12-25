import { directionOf, type Language, type Words } from './languages.ts';

/** The language of the page on the screen, as its own HTML says. It changes only with the address. */
export const LANGUAGE: Language = document.documentElement.lang === 'en' ? 'en' : 'ar';

/** Whether the page is read from the left. Its rows, their arrows, and its curve then go that way. */
export const IS_FROM_LEFT = directionOf(LANGUAGE) === 'ltr';

/** A line, in the page's language. */
export const say = (words: Words) => words[LANGUAGE];

/** The arrow keys, as steps along a row: the next work is on the side the page is read toward. */
export const ARROW_STEPS = new Map<string, number>([
  [IS_FROM_LEFT ? 'ArrowRight' : 'ArrowLeft', 1],
  [IS_FROM_LEFT ? 'ArrowLeft' : 'ArrowRight', -1],
]);
