import type { Show } from '../viewer/show.ts';
import { media } from './media.ts';

// «شغّل الطبقات»: one shot of an ad, each step with one more layer of the work. The last step is the
// finished clip, with its sound.

export type Step = { name: string; picture: string };

/** The steps before the sound. The raw footage joins them, first, once its client allows it. */
export const STEPS: readonly Step[] = [
  { name: 'ألوان وخلفية', picture: media('layer2.jpg') },
  { name: 'نصوص', picture: media('layer3.jpg') },
  { name: 'مجسمات', picture: media('layer4.jpg') },
];

export const SOUND = { name: 'صوت', clip: media('layer5.mp4'), poster: media('layer4.jpg') };

/** The whole ad the shot is from. */
export const LAYERED_AD: Show = {
  kind: 'video',
  key: 'dental',
  title: 'دورة مساعد طبيب الأسنان',
  line: 'تعليم. بيت الطالب.',
  videoUrl: media('dental.mp4'),
  clipUrl: SOUND.clip,
  coverUrl: SOUND.poster,
};
