import type { Words } from '../language/languages.ts';

/** The last dot's words. The title is two lines: what is said when one thing ends and the next begins. */
export const CLOSING = {
  dot: { ar: 'نقطة،', en: 'Full stop.' },
  line: { ar: 'وأول السطر.', en: 'New line.' },
  lead: {
    ar: 'احكيلي الفكرة. بكتبها وبرسملك الستوري بورد، والتنفيذ ببدأ بعد موافقتك.',
    en: 'Tell me the idea. I write it and draw you the storyboard, and the work starts once you approve.',
  },
  links: { ar: 'روابط', en: 'Links' },
  cv: { ar: 'نزّل السيرة الذاتية', en: 'Download my CV' },
} satisfies Record<string, Words>;
