import type { Words } from '../language/languages.ts';

// The first screen's words. The page's own HTML holds them too (openingShell.ts), so they show before
// the script has run, and its head takes its title and its description from them (pageHtml.ts).

/** The opening's id, which every link back to the name uses. */
export const TOP = 'top';

export const OPENING = {
  /** The drawing is the name in Arabic letters, so the English page writes it out as well. */
  name: { ar: 'باسل غنيم', en: 'Basel Ghonaim' },
  role: { ar: 'محرر فيديو ومصمم موشن', en: 'Video editor & motion designer' },
  /** Beside the role in Arabic. The English role is longer, so there it ends the lead. */
  place: { ar: 'غزة، فلسطين', en: 'Gaza, Palestine' },
  /** What the name is, for a screen reader: the way to the chapters. */
  map: { ar: 'أقسام الشغل', en: 'Kinds of work' },
  title: {
    ar: 'خمس نقاط بالاسم، وخمس شغلات بإيد وحدة.',
    en: 'Five dots in my name, five crafts, one pair of hands.',
  },
  lead: {
    ar: 'من الفكرة إلى فيديو جاهز للنشر، في مكان واحد.',
    en: 'From the idea to a video ready to post, in one place.',
  },
} satisfies Record<string, Words>;

/** The two switches beside the role. */
export const SWITCHES = {
  /** On each page, the other one's language: as it is shown, and in full. */
  other: { ar: 'EN', en: 'عربي' },
  otherName: { ar: 'English', en: 'العربية' },
  dark: { ar: 'الوضع الليلي', en: 'Dark mode' },
} satisfies Record<string, Words>;
