import { say } from '../language/say.ts';
import type { Words } from '../language/languages.ts';
import type { Show } from '../viewer/show.ts';
import { clip, picture } from './media.ts';

// «شغّل الطبقات»: one shot of an ad, each step with one more layer of the work. The last step is the
// finished clip, with its sound.

export const LAYERS = {
  title: { ar: 'شغّل الطبقات', en: 'Play the layers' },
  about: {
    ar: 'الشخص حقيقي، والباقي شغلي. نفس اللقطة من التصوير الخام لإعلان جاهز.',
    en: 'The person is real, and the rest is my work. The same shot, from raw footage to a finished ad.',
  },
  shot: { ar: 'اللقطة:', en: 'The shot:' },
  whole: { ar: 'شوف الإعلان كامل', en: 'Watch the whole ad' },
} satisfies Record<string, Words>;

export type Step = { name: Words; picture: string };

/** The steps before the sound. */
export const STEPS: readonly Step[] = [
  { name: { ar: 'تصوير خام', en: 'Raw footage' }, picture: picture('layer1') },
  { name: { ar: 'ألوان وخلفية', en: 'Color & background' }, picture: picture('layer2') },
  { name: { ar: 'نصوص', en: 'Text' }, picture: picture('layer3') },
  { name: { ar: 'مجسمات', en: '3D objects' }, picture: picture('layer4') },
];

export const SOUND = {
  name: { ar: 'صوت', en: 'Sound' } satisfies Words,
  clip: clip('layer5'),
  poster: picture('layer4'),
};

/** The whole ad the shot is from. */
export const LAYERED_AD: Show = {
  kind: 'video',
  key: 'layered-ad',
  title: say({ ar: 'الثقة من أول زيارة', en: 'Trust from the first visit' }),
  line: say({ ar: 'عيادة أسنان. مع Vivid Pulse.', en: 'Dental clinic. With Vivid Pulse.' }),
  videoUrl: clip('layeredAd'),
  clipUrl: SOUND.clip,
  coverUrl: picture('layeredAd'),
};
