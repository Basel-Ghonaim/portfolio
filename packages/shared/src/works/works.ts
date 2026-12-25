// A work: one video the owner made, as the database, the API, and both pages know it
// (docs/product.md). Types and constants only, so the public page can import them for free.

/** The kinds a work belongs to, in the order the public page shows them. Each is a row there. */
export const KINDS = ['editing', 'motion', 'people', 'characters'] as const;

export type Kind = (typeof KINDS)[number];

/** The longest text each field holds: the dashboard's form and the server both keep to it. */
export const WORK_LIMITS = { title: 80, client: 60, description: 200, note: 200 } as const;

/**
 * The lighter versions Cloudinary makes of a video, as they stand in its address: `light` for the
 * viewer, at most 1280 pixels a side, and `clip` for a row, four silent seconds. Changing one makes
 * Cloudinary make it again for every video that uses it.
 */
export const VIDEO_VERSIONS = {
  light: 'c_limit,h_1280,q_auto,vc_h264,w_1280',
  clip: 'so_1,du_4,w_432,ac_none,q_auto',
} as const;

/** What the owner sets. An empty text that may be left out is null, never an empty string. */
export type WorkFields = {
  title: string;
  client: string | null;
  kind: Kind;
  description: string | null;
  /** The title and the description on the English page. Without one, that page shows the Arabic. */
  titleEn: string | null;
  descriptionEn: string | null;
  videoUrl: string;
  /** A light, silent clip for the work's row; null when the page cuts one from the video. */
  clipUrl: string | null;
  coverUrl: string;
  /** The video's size in pixels, read from the uploaded file: a card takes its shape from it. */
  width: number;
  height: number;
  visible: boolean;
  /**
   * When a hidden work shows by itself, in ISO 8601; null when it has no date. A visible work has none:
   * making a work visible, or hiding it without a date, clears the one it had.
   */
  showAt: string | null;
  /** The owner's own note, which only the dashboard shows. */
  note: string | null;
};

/** A work as the dashboard reads it. Works are shown by `position`, the lowest first. */
export type Work = WorkFields & {
  id: number;
  position: number;
  /** ISO 8601 dates. */
  createdAt: string;
  updatedAt: string;
};

/** A visible work as the public page reads it: nothing here says that hidden works exist. */
export type PublicWork = Pick<
  Work,
  | 'id'
  | 'title'
  | 'client'
  | 'kind'
  | 'description'
  | 'titleEn'
  | 'descriptionEn'
  | 'videoUrl'
  | 'clipUrl'
  | 'coverUrl'
  | 'width'
  | 'height'
>;

/** The new order of the works: the id of every work, once, the first shown first. */
export type WorksOrder = { ids: number[] };
