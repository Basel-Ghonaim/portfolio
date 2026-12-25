import type { Words } from '../language/languages.ts';

/** The last dot's words. The title is two lines: what is said when one thing ends and the next begins. */
export const CLOSING = {
  /** Under the owner's photo and name. */
  me: { ar: 'محرر فيديو ومصمم موشن، غزة', en: 'Video editor & motion designer, Gaza' },
  dot: { ar: 'نقطة،', en: 'Full stop.' },
  line: { ar: 'وأول السطر.', en: 'New line.' },
  lead: {
    ar: 'احكيلي الفكرة. بكتبها وبرسملك الستوري بورد، والتنفيذ ببدأ بعد موافقتك.',
    en: 'Tell me the idea. I write it and draw you the storyboard, and the work starts once you approve.',
  },
  /** What the owner has done, and the clients who may be named. The CV says the same. */
  done: {
    ar: 'أكثر من 75 قطعة محتوى بين فيديو وتصميم. اشتغلت مع بداية، وVivid Pulse، ومركز الواحة، وبيت الطالب، وغيرهم.',
    en: 'More than 75 pieces of video and design. I have worked with Bidaya, Vivid Pulse, Al Waha Center, Bayt Al-Talib, and others.',
  },
  links: { ar: 'روابط', en: 'Links' },
  cv: { ar: 'نزّل السيرة الذاتية', en: 'Download my CV' },
} satisfies Record<string, Words>;
