import { OPENING, TOP } from './content/opening.ts';
import { NAME_ON_ONE, NAME_ON_TWO, type NameShape } from './name/nameShape.ts';

// The opening as plain HTML. The build puts it in the page's own file (vite.config.ts), so the name
// and its words show as soon as the stylesheet has come, before the script has run. The page then
// draws the opening again in its place, and only then do the dots fly in: so this follows
// chapters/Opening.tsx, class for class, without the dots and their labels.

const lettersOf = ({ width, height, letters }: NameShape, layout: string) =>
  `<div class="word ${layout}">` +
  `<svg viewBox="0 0 ${String(width)} ${String(height)}" aria-hidden="true">` +
  `<path d="${letters}"/></svg></div>`;

/** The page's first screen, to stand in `#root` until the page draws itself. */
export const openingShell = () =>
  '<div class="site-page" data-shell><main>' +
  `<section id="${TOP}" aria-label="${OPENING.name}" class="open">` +
  `<div class="top"><span>${OPENING.role}</span><span>${OPENING.place}</span></div>` +
  `<nav aria-label="${OPENING.map}" class="name-map">` +
  lettersOf(NAME_ON_TWO, 'on-two') +
  lettersOf(NAME_ON_ONE, 'on-one') +
  '</nav><div class="words">' +
  `<h1><span class="sr-only">${OPENING.name}. </span>${OPENING.title}</h1>` +
  `<p class="lead">${OPENING.lead}</p>` +
  '</div></section></main></div>';
