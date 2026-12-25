import type { Words } from '../language/languages.ts';

/** The words of the template a visitor can try. */
export const TEMPLATE = {
  title: {
    ar: 'درست برمجة، فببني قوالب',
    en: 'I studied programming, so I build templates',
  },
  lead: {
    ar: 'القالب بينعمل مرة، وبعدها بتغيّر الكلام والحركة بتضل. جرّب واحد:',
    en: 'A template is made once. After that you change the words, and the motion stays. Try one:',
  },
  label: { ar: 'اكتب اسم مشروعك', en: 'Write the name of your project' },
  example: { ar: 'مثلاً: قهوة البلد', en: 'For example: Town Coffee' },
  /** What moves until the visitor writes. */
  sample: { ar: 'اسم مشروعك', en: 'Your project' },
  given: {
    ar: 'ما في نقاط بالاسم؟ هاي نقطة مني.',
    en: 'No dots in the name? Here is one from me.',
  },
  send: { ar: 'ابعتلي الاسم على واتساب', en: 'WhatsApp me the name' },
  message: { ar: 'مرحبا باسل، اسم مشروعي:', en: 'Hi Basel, the name of my project is:' },
} satisfies Record<string, Words>;
