import type { Words } from '../language/languages.ts';

// How the work goes, from a client's first message to the finished video. It stands in the first
// chapter, whose lead promises the same: the ad is seen and approved before it is made.

/** What the steps are, for a screen reader. */
export const HOW_IT_GOES: Words = { ar: 'كيف بنشتغل', en: 'How the work goes' };

export type WorkStep = { title: Words; about: Words };

export const WORK_STEPS: readonly WorkStep[] = [
  {
    title: { ar: 'بتحكيلي الفكرة', en: 'You tell me the idea' },
    about: {
      ar: 'رسالة واتساب بتكفي. وإذا عندك تصوير، ابعته زي ما هو.',
      en: 'A WhatsApp message is enough. If you have footage, send it as it is.',
    },
  },
  {
    title: { ar: 'بكتبها وبرسمها', en: 'I write it and draw it' },
    about: {
      ar: 'سيناريو وستوري بورد، لقطة لقطة.',
      en: 'A script and a storyboard, shot by shot.',
    },
  },
  {
    title: { ar: 'بتوافق', en: 'You approve it' },
    about: {
      ar: 'ما ببدأ قبل ما تشوفها وتوافق.',
      en: 'I do not start before you have seen it and agreed.',
    },
  },
  {
    title: { ar: 'بشتغل عليها', en: 'I make it' },
    about: {
      ar: 'مونتاج وموشن وصوت، كله من عندي.',
      en: 'Editing, motion, and sound, all of it by me.',
    },
  },
  {
    title: { ar: 'بتستلم', en: 'You get it' },
    about: {
      ar: 'فيديو جاهز للنشر بالمقاس اللي بدك ياه، وإلك جولتين تعديل.',
      en: 'A video ready to post, in the size you want, with two rounds of changes.',
    },
  },
];
