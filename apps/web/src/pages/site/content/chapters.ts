// The page's five chapters, one for each dot of the owner's name, in the dots' order.

export type Chapter = {
  /** The section's id, which every link to it uses. */
  id: string;
  name: string;
  lead: string;
  covers: string;
};

const chapter = (id: string, name: string, lead: string, covers: string): Chapter => ({
  id,
  name,
  lead,
  covers,
});

export const WRITING = chapter(
  'write',
  'كتابة وإخراج',
  'بتشوف الإعلان مرسوم لقطة لقطة، وبتوافق، وبعدها بشتغل عليه.',
  'فكرة الإعلان، السيناريو، الستوري بورد، وخطة المحتوى الشهرية.',
);
export const EDITING = chapter(
  'edit',
  'مونتاج',
  'بتبعتلي التصوير زي ما هو، وبيرجعلك جاهز للنشر.',
  'ريلز وإعلانات وتغطية فعاليات. قص على الإيقاع، نصوص مع الصوت، تفريغ خلفيات، تصحيح ألوان، ومكساج.',
);
export const MOTION = chapter(
  'motion',
  'موشن جرافيك',
  'بدون كاميرا وبدون ممثلين. المنتج هو البطل.',
  'إعلانات متحركة، مشاهد ثلاثية الأبعاد، مقدمات وخواتم، وقوالب لسلاسل الفيديو.',
);
export const AI = chapter(
  'ai',
  'ذكاء اصطناعي',
  'ما في تصوير؟ بعمل المشهد والشخصية من الصفر.',
  'إعلانات كاملة بدون تصوير، شخصيات ثابتة بين المشاهد، وتعليق صوتي.',
);
export const LOOK = chapter(
  'look',
  'هوية بصرية',
  'البوست والغلاف بيحكوا عنك قبل ما ينفتح الفيديو.',
  'بوستات، أغلفة ريلز وهايلايت، وهوية متكاملة.',
);

export const CHAPTERS: readonly Chapter[] = [WRITING, EDITING, MOTION, AI, LOOK];
