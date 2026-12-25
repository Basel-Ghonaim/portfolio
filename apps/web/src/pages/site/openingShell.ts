import { OPENING, SWITCHES, TOP } from './content/opening.ts';
import { ADDRESSES, type Language, type Words } from './language/languages.ts';
import { NAME_ON_ONE, NAME_ON_TWO, type NameShape } from './name/nameShape.ts';
import { HALF_LIT } from './theme/halfLit.ts';

// The opening as plain HTML. The build puts it in each page's own file (pageHtml.ts), so the name and
// its words show as soon as the stylesheet has come, before the script has run. The page then draws
// the opening again in its place, and only then do the dots fly in: so this follows
// chapters/Opening.tsx, class for class, without the dots and their labels.

const lettersOf = ({ width, height, letters }: NameShape, layout: string) =>
  `<div class="word ${layout}">` +
  `<svg viewBox="0 0 ${String(width)} ${String(height)}" aria-hidden="true">` +
  `<path d="${letters}"/></svg></div>`;

/** A text as it stands in HTML, between tags or in an attribute. */
export const inHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** The page's first screen, to stand in `#root` until the page draws itself. */
export function openingShell(language: Language) {
  const say = (words: Words) => inHtml(words[language]);
  const isEnglish = language === 'en';
  const other = isEnglish ? 'ar' : 'en';
  return (
    '<div class="site-page" data-shell><main>' +
    `<section id="${TOP}" aria-label="${say(OPENING.name)}" class="open">` +
    `<div class="top"><span>${say(OPENING.role)}</span>` +
    (isEnglish ? '' : `<span>${say(OPENING.place)}</span>`) +
    '<div class="switches">' +
    `<a href="${ADDRESSES[other]}" hreflang="${other}" lang="${other}" aria-label="${say(SWITCHES.otherName)}">${say(SWITCHES.other)}</a>` +
    `<button type="button" aria-label="${say(SWITCHES.dark)}">` +
    `<svg viewBox="${HALF_LIT.box}" aria-hidden="true">` +
    `<path class="edge" d="${HALF_LIT.edge}"/><path d="${HALF_LIT.half}"/></svg></button></div></div>` +
    `<nav aria-label="${say(OPENING.map)}" class="name-map">` +
    lettersOf(NAME_ON_TWO, 'on-two') +
    lettersOf(NAME_ON_ONE, 'on-one') +
    '</nav><div class="words">' +
    `<h1><span class="${isEnglish ? 'who' : 'sr-only'}">${say(OPENING.name)}. </span>${say(OPENING.title)}</h1>` +
    `<p class="lead">${say(OPENING.lead)}${isEnglish ? ` ${say(OPENING.place)}.` : ''}</p>` +
    '</div></section></main></div>'
  );
}
