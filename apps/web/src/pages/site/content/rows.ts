import type { Words } from '../language/languages.ts';

// The words over the rows of works.

export type RowWords = { title: Words; about: Words };

export const REAL: RowWords = {
  title: { ar: 'تصوير حقيقي', en: 'Real footage' },
  about: {
    ar: 'ناس قدام الكاميرا، فعاليات، وشغل من الميدان.',
    en: 'People on camera, events, and work in the field.',
  },
};

export const PEOPLE: RowWords = {
  title: { ar: 'شخصيات زي الحقيقية', en: 'Lifelike characters' },
  about: {
    ar: 'هدول الناس مش موجودين. ونفس المعلمة ونفس البنت بيرجعوا من فيديو لفيديو.',
    en: 'These people do not exist. The same teacher and the same girl come back from one video to the next.',
  },
};

export const CHARACTERS: RowWords = {
  title: { ar: 'شخصيات إلكترونية', en: 'Digital characters' },
  about: {
    ar: 'مذيع بيطلع بكل حلقة، وديك بيقدّم العروض.',
    en: 'A news anchor in every episode, and a rooster who presents the offers.',
  },
};

export const POSTS: RowWords = {
  title: { ar: 'سوشيال ميديا', en: 'Social media' },
  about: { ar: 'كل مشروع إله شكله.', en: 'Every project has its own look.' },
};

export const REEL_COVERS: RowWords = {
  title: { ar: 'أغلفة الريلز', en: 'Reel covers' },
  about: { ar: 'أول لقطة بتنشاف.', en: 'The first shot people see.' },
};
