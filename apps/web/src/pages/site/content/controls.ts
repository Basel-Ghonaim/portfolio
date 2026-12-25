import type { Language, Words } from '../language/languages.ts';

// What the page's controls say, on the screen or to a screen reader.

export const CONTROLS = {
  /** The page's one button. */
  write: { ar: 'احكيلي على واتساب', en: 'WhatsApp me' },
  toName: { ar: 'ارجع للاسم', en: 'Back to the name' },

  sections: { ar: 'أقسام الصفحة', en: 'Page sections' },
  here: { ar: 'الأقسام. إنت هلأ في:', en: 'Sections. You are in:' },
  start: { ar: 'البداية', en: 'the start' },
  templates: { ar: 'القوالب', en: 'Templates' },
  contact: { ar: 'تواصل', en: 'Contact' },

  open: { ar: 'افتح:', en: 'Open:' },
  browse: { ar: 'تنقّل:', en: 'Browse:' },
  previous: { ar: 'اللي قبله', en: 'Previous' },
  next: { ar: 'اللي بعده', en: 'Next' },
  /** Between the work's number and how many there are. */
  of: { ar: 'من', en: 'of' },

  want: { ar: 'بدي زيه', en: 'I want one like it' },
  close: { ar: 'سكّر', en: 'Close' },
  enlarge: { ar: 'كبّر:', en: 'Enlarge:' },
  post: { ar: '، بوست', en: ', post' },
  allPosts: { ar: 'ارجع لكل البوستات', en: 'Back to all the posts' },
} satisfies Record<string, Words>;

/** The visitor's message about a work, already written for them. */
export const MESSAGE_ABOUT: Record<Language, (title: string, isSet: boolean) => string> = {
  ar: (title, isSet) => `مرحبا باسل، شفت ${isSet ? 'تصاميم ' : ''}«${title}» بموقعك وبدي إشي زيه.`,
  en: (title, isSet) =>
    isSet
      ? `Hi Basel, I saw the “${title}” designs on your site and I want something like them.`
      : `Hi Basel, I saw “${title}” on your site and I want something like it.`,
};
