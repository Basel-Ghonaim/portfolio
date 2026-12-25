// What the dashboard and the server agree on besides the works: the session and the uploads
// (docs/product.md).

/** Whether the owner is signed in, and which services the hosting environment has set up. */
export type AdminSession = {
  signedIn: boolean;
  /** Whether sign-in with GitHub is set up. */
  signInReady: boolean;
  /** Whether uploads to Cloudinary are set up. */
  uploadsReady: boolean;
};

/** Why a sign-in came back to /admin without a session, in its `error` query parameter. */
export const SIGN_IN_ERRORS = ['refused', 'failed', 'setup'] as const;

export type SignInError = (typeof SIGN_IN_ERRORS)[number];

export const UPLOAD_KINDS = ['video', 'cover'] as const;

export type UploadKind = (typeof UPLOAD_KINDS)[number];

/** What each kind of file may be. Cloudinary's free plan refuses anything larger. */
export const UPLOAD_RULES: Record<UploadKind, { maxBytes: number; types: readonly string[] }> = {
  video: { maxBytes: 100_000_000, types: ['video/mp4'] },
  cover: { maxBytes: 10_000_000, types: ['image/jpeg', 'image/png', 'image/webp'] },
};

/** A video above this is also made in a light version, which is the one visitors get. */
export const LIGHT_VIDEO_BYTES = 10_000_000;

/** A signed permission to send one file from the browser straight to Cloudinary. */
export type UploadTicket = {
  /** Where the browser posts the file, as multipart form data. */
  url: string;
  /** The form fields to send with the file, the signature included. */
  fields: Record<string, string>;
};

/** What Cloudinary answers to an upload, as far as the dashboard reads it. */
export type UploadedFile = { secure_url: string; width: number; height: number };
