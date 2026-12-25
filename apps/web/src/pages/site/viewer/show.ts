import type { PublicWork } from '@portfolio/shared/works';

import { LANGUAGE } from '../language/say.ts';

type Named = {
  key: string;
  title: string;
  /** What it is and for whom, under the title. */
  line: string;
};

/** Something a row shows and the viewer opens: a video, a cover, or one project's designs. */
export type Show =
  | (Named & { kind: 'video'; videoUrl: string; clipUrl: string; coverUrl: string })
  | (Named & { kind: 'image'; src: string })
  | (Named & { kind: 'set'; images: readonly string[]; tall: boolean });

/**
 * A light, silent clip cut from a whole video, by its address alone: Cloudinary makes it on the first
 * visit, once. If it cannot, the row keeps showing the cover.
 */
const clipOf = (videoUrl: string) =>
  videoUrl.replace('/video/upload/', '/video/upload/so_1,du_4,w_432,ac_none,q_auto/');

/** What a work says on this page. Where its English is missing, the Arabic stands. */
function wordsOf({ title, description, client, titleEn, descriptionEn }: PublicWork) {
  const line = description ?? client ?? '';
  if (LANGUAGE === 'ar') return { title, line };
  return { title: titleEn ?? title, line: descriptionEn ?? line };
}

export const showOf = (work: PublicWork): Show => ({
  kind: 'video',
  key: String(work.id),
  ...wordsOf(work),
  videoUrl: work.videoUrl,
  clipUrl: work.clipUrl ?? clipOf(work.videoUrl),
  coverUrl: work.coverUrl,
});
