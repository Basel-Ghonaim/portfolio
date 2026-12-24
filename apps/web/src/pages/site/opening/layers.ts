// The layers of the opening's video, in the order they are added. Each file is complete: it includes
// the layers before it, and all have the same length and size, so a switch keeps the moment. Only the
// last one is heard.

export type Layer = { name: string; file: string };

export const LAYERS: readonly Layer[] = [
  { name: 'تصوير خام', file: '/media/temp/layer-1.mp4' },
  { name: 'ألوان وخلفية', file: '/media/temp/layer-2.mp4' },
  { name: 'نصوص', file: '/media/temp/layer-3.mp4' },
  { name: 'موشن ومجسمات', file: '/media/temp/layer-4.mp4' },
  { name: 'صوت', file: '/media/temp/layer-5.mp4' },
];

/** The first layer's opening frame. */
export const LAYERS_POSTER = '/media/temp/layer-1.jpg';

/** The files' length, one mark on the timeline's ruler for each second. */
export const LAYERS_SECONDS = 8;
