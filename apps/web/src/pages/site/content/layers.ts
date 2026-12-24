import type { Show } from '../viewer/show.ts';
import { clip, picture } from './media.ts';

// «شغّل الطبقات»: one shot of an ad, each step with one more layer of the work. The last step is the
// finished clip, with its sound.

export type Step = { name: string; picture: string };

/** The steps before the sound. The raw footage joins them, first, once its client allows it. */
export const STEPS: readonly Step[] = [
  { name: 'ألوان وخلفية', picture: picture('layer2') },
  { name: 'نصوص', picture: picture('layer3') },
  { name: 'مجسمات', picture: picture('layer4') },
];

export const SOUND = { name: 'صوت', clip: clip('layer5'), poster: picture('layer4') };

/** The whole ad the shot is from. */
export const LAYERED_AD: Show = {
  kind: 'video',
  key: 'dental',
  title: 'دورة مساعد طبيب الأسنان',
  line: 'تعليم. بيت الطالب.',
  videoUrl: clip('dental'),
  clipUrl: SOUND.clip,
  coverUrl: SOUND.poster,
};
