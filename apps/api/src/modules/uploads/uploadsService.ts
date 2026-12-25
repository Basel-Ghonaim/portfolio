import { createHash } from 'node:crypto';

import type { UploadKind, UploadTicket } from '@portfolio/shared/admin';
import { VIDEO_VERSIONS } from '@portfolio/shared/works';

import type { AdminSettings } from '../../config/index.ts';

// Cloudinary's signed upload: https://cloudinary.com/documentation/authentication_signatures

/** What the ticket allows for each kind, and Cloudinary's name for its type. */
const ALLOWED = {
  video: { resource: 'video', folder: 'portfolio/videos', formats: 'mp4' },
  cover: { resource: 'image', folder: 'portfolio/covers', formats: 'jpg,png,webp' },
} as const satisfies Record<UploadKind, unknown>;

// Made after the upload answers, so a long video keeps nobody waiting. The original stays.
// https://cloudinary.com/documentation/upload_parameters
const LIGHT_VERSIONS = {
  eager: `${VIDEO_VERSIONS.light}|${VIDEO_VERSIONS.clip}`,
  eager_async: 'true',
};

type TicketRequest = {
  kind: UploadKind;
  /** Whether a video's lighter versions are made as well. */
  light: boolean;
};

export function createUploadsService(cloudinary: AdminSettings['cloudinary']) {
  return {
    /** A signed permission to upload one file, or undefined when Cloudinary is not set up. */
    createTicket: ({ kind, light }: TicketRequest): UploadTicket | undefined => {
      if (cloudinary === undefined) return undefined;
      const { cloudName, apiKey, apiSecret } = cloudinary;
      const { resource, folder, formats } = ALLOWED[kind];
      // Cloudinary refuses a ticket an hour after its timestamp.
      const timestamp = String(Math.floor(Date.now() / 1000));
      // Signed in this order: Cloudinary sorts them by name.
      const signed = {
        allowed_formats: formats,
        ...(kind === 'video' && light && LIGHT_VERSIONS),
        folder,
        timestamp,
      };
      const text = Object.entries(signed)
        .map(([name, value]) => `${name}=${value}`)
        .join('&');
      // SHA-1 is Cloudinary's rule, not a choice made here.
      const signature = createHash('sha1').update(`${text}${apiSecret}`).digest('hex');
      return {
        url: `https://api.cloudinary.com/v1_1/${cloudName}/${resource}/upload`,
        fields: { ...signed, api_key: apiKey, signature },
      };
    },
  };
}

export type UploadsService = ReturnType<typeof createUploadsService>;
