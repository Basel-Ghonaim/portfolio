import { OPENING } from './content/opening.ts';
import { ADDRESSES, directionOf, LANGUAGES, type Language } from './language/languages.ts';
import { inHtml, openingShell } from './openingShell.ts';

// index.html is one file for both languages. The build makes each language's page from it, with its own
// head and its own opening, and the server answers each address with its page.

/** The site's one address, by whichever of its names a visitor came. */
const SITE = 'https://basel-ghonaim.vercel.app';

/** The picture a link to each page shows where it is shared: 1200 by 630, in public/. */
const SHARE_PICTURES: Record<Language, string> = { ar: '/share.png', en: '/share-en.png' };
const LOCALES: Record<Language, string> = { ar: 'ar_AR', en: 'en_US' };

// What index.html holds for this file to fill.
const HTML_TAG = '<html lang="ar" dir="rtl" class="site">';
const HEAD = '<!-- This page: its title, its address, and what a shared link shows. -->';
const ROOT = '<div id="root"></div>';

const addressOf = (language: Language) => `${SITE}${ADDRESSES[language]}`;

/** One tag of the head, each attribute as it stands in HTML. */
const tag = (name: 'link' | 'meta', attributes: Record<string, string>) => {
  const written = Object.entries(attributes).map(([key, value]) => `${key}="${inHtml(value)}"`);
  return `<${name} ${written.join(' ')} />`;
};

/** What a browser, a search engine, and a shared link read of the page. */
function headOf(language: Language): string {
  const other = language === 'en' ? 'ar' : 'en';
  const name = OPENING.name[language];
  const role = OPENING.role[language];
  const title = `${name} | ${role}`;
  const description = OPENING.lead[language];
  return [
    `<title>${inHtml(title)}</title>`,
    tag('meta', { name: 'description', content: description }),
    tag('link', { rel: 'canonical', href: addressOf(language) }),
    ...LANGUAGES.map((each) =>
      tag('link', { rel: 'alternate', hreflang: each, href: addressOf(each) }),
    ),
    // For a reader of neither language.
    tag('link', { rel: 'alternate', hreflang: 'x-default', href: addressOf('en') }),
    tag('meta', { property: 'og:title', content: title }),
    tag('meta', { property: 'og:description', content: description }),
    tag('meta', { property: 'og:type', content: 'website' }),
    tag('meta', { property: 'og:locale', content: LOCALES[language] }),
    tag('meta', { property: 'og:locale:alternate', content: LOCALES[other] }),
    tag('meta', { property: 'og:url', content: addressOf(language) }),
    tag('meta', { property: 'og:image', content: `${SITE}${SHARE_PICTURES[language]}` }),
    tag('meta', { property: 'og:image:width', content: '1200' }),
    tag('meta', { property: 'og:image:height', content: '630' }),
    tag('meta', {
      property: 'og:image:alt',
      content: `${name}${language === 'en' ? ',' : '،'} ${role}`,
    }),
    tag('meta', { name: 'twitter:card', content: 'summary_large_image' }),
  ].join('\n    ');
}

/** `template`, which is index.html, as the page of `language`. */
export function pageHtml(template: string, language: Language): string {
  const parts: [part: string, filled: string][] = [
    [HTML_TAG, `<html lang="${language}" dir="${directionOf(language)}" class="site">`],
    [HEAD, headOf(language)],
    [ROOT, `<div id="root">${openingShell(language)}</div>`],
  ];
  return parts.reduce((html, [part, filled]) => {
    if (!html.includes(part)) {
      throw new Error(`index.html has no ${part}: restore it, or change it in pageHtml.ts too.`);
    }
    return html.replace(part, () => filled);
  }, template);
}
