// The page's two languages, each at its own address. Nothing here reads the browser's page, so the build
// can use it too (vite.config.ts).

export const LANGUAGES = ['ar', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

/** One line of the page in both languages, side by side, so neither is changed alone. */
export type Words = Record<Language, string>;

/** Each language's address. The server answers it with that language's own HTML. */
export const ADDRESSES: Record<Language, string> = { ar: '/', en: '/en' };

export const directionOf = (language: Language) => (language === 'en' ? 'ltr' : 'rtl');
