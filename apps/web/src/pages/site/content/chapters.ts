import type { Words } from '../language/languages.ts';

// The page's five chapters, one for each dot of the owner's name, in the dots' order.

export type Chapter = {
  /** The section's id, which every link to it uses. */
  id: string;
  name: Words;
  /** The name where there is little room: beside its dot on a phone, and on the map of the sections. */
  short: Words;
  lead: Words;
  covers: Words;
};

export const WRITING: Chapter = {
  id: 'write',
  name: { ar: 'كتابة وإخراج', en: 'Writing & directing' },
  short: { ar: 'كتابة وإخراج', en: 'Writing' },
  lead: {
    ar: 'بتشوف الإعلان مرسوم لقطة لقطة، وبتوافق، وبعدها بشتغل عليه.',
    en: 'You see the ad drawn shot by shot, you approve it, and then I start.',
  },
  covers: {
    ar: 'فكرة الإعلان، السيناريو، الستوري بورد، وخطة المحتوى الشهرية.',
    en: 'The idea of the ad, the script, the storyboard, and the monthly content plan.',
  },
};

export const EDITING: Chapter = {
  id: 'edit',
  name: { ar: 'مونتاج', en: 'Editing' },
  short: { ar: 'مونتاج', en: 'Editing' },
  lead: {
    ar: 'بتبعتلي التصوير زي ما هو، وبيرجعلك جاهز للنشر.',
    en: 'You send me the footage as it is. You get it back ready to post.',
  },
  covers: {
    ar: 'ريلز وإعلانات وتغطية فعاليات. قص على الإيقاع، نصوص مع الصوت، تفريغ خلفيات، تصحيح ألوان، ومكساج.',
    en: 'Reels, ads, and event coverage. Cuts on the beat, text in time with the voice, background removal, color correction, and sound mixing.',
  },
};

export const MOTION: Chapter = {
  id: 'motion',
  name: { ar: 'موشن جرافيك', en: 'Motion graphics' },
  short: { ar: 'موشن جرافيك', en: 'Motion' },
  lead: {
    ar: 'بدون كاميرا وبدون ممثلين. المنتج هو البطل.',
    en: 'No camera, no actors. The product is the hero.',
  },
  covers: {
    ar: 'إعلانات متحركة، مشاهد ثلاثية الأبعاد، مقدمات وخواتم، وقوالب لسلاسل الفيديو.',
    en: 'Animated ads, 3D scenes, intros and outros, and templates for video series.',
  },
};

export const AI: Chapter = {
  id: 'ai',
  name: { ar: 'ذكاء اصطناعي', en: 'AI' },
  short: { ar: 'ذكاء اصطناعي', en: 'AI' },
  lead: {
    ar: 'ما في تصوير؟ بعمل المشهد والشخصية من الصفر.',
    en: 'No footage? I make the scene and the character from scratch.',
  },
  covers: {
    ar: 'إعلانات كاملة بدون تصوير، شخصيات ثابتة بين المشاهد، وتعليق صوتي.',
    en: 'Whole ads with no filming, characters that stay the same from scene to scene, and voice-over.',
  },
};

export const LOOK: Chapter = {
  id: 'look',
  name: { ar: 'هوية بصرية', en: 'Visual identity' },
  short: { ar: 'هوية بصرية', en: 'Identity' },
  lead: {
    ar: 'البوست والغلاف بيحكوا عنك قبل ما ينفتح الفيديو.',
    en: 'The post and the cover speak for you before the video opens.',
  },
  covers: {
    ar: 'بوستات، أغلفة ريلز وهايلايت، وهوية متكاملة.',
    en: 'Posts, covers for reels and highlights, and a complete identity.',
  },
};

export const CHAPTERS: readonly Chapter[] = [WRITING, EDITING, MOTION, AI, LOOK];
