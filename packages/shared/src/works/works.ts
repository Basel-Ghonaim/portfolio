// A work: one video the owner made, as the database, the API, and both pages know it
// (docs/product.md). Types and constants only, so the public page can import them for free.

/** The sectors a work belongs to, in the order the public page shows them. */
export const SECTORS = ['restaurant', 'education', 'store', 'company'] as const;

export type Sector = (typeof SECTORS)[number];

/** The longest text each field holds: the dashboard's form and the server both keep to it. */
export const WORK_LIMITS = { title: 80, client: 60, description: 200 } as const;

/** What the owner sets. An empty client or description is null, never an empty string. */
export type WorkFields = {
  title: string;
  client: string | null;
  sector: Sector;
  description: string | null;
  videoUrl: string;
  coverUrl: string;
  /** The video's size in pixels, read from the uploaded file: a card takes its shape from it. */
  width: number;
  height: number;
  visible: boolean;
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
  | 'sector'
  | 'description'
  | 'videoUrl'
  | 'coverUrl'
  | 'width'
  | 'height'
>;

/** The new order of the works: the id of every work, once, the first shown first. */
export type WorksOrder = { ids: number[] };
