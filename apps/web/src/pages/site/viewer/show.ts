import type { PublicWork } from '@portfolio/shared/works';

type Named = {
  key: string;
  title: string;
  /** What it is and for whom, under the title. */
  line: string;
  /** Whose work it is, when it is not the owner's. */
  credit?: string;
};

/** Something a row shows and the viewer opens: a video, a cover, or one project's designs. */
export type Show =
  | (Named & { kind: 'video'; videoUrl: string; clipUrl: string | null; coverUrl: string })
  | (Named & { kind: 'image'; src: string })
  | (Named & { kind: 'set'; images: readonly string[]; tall: boolean });

export const showOf = (work: PublicWork): Show => ({
  kind: 'video',
  key: String(work.id),
  title: work.title,
  line: work.description ?? work.client ?? '',
  videoUrl: work.videoUrl,
  clipUrl: work.clipUrl,
  coverUrl: work.coverUrl,
});
