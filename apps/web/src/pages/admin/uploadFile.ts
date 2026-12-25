import {
  LIGHT_VIDEO_BYTES,
  UPLOAD_RULES,
  type UploadedFile,
  type UploadKind,
  type UploadTicket,
} from '@portfolio/shared/admin';

import { getUploadTicket, type Answer } from './client.ts';

/** A file Cloudinary holds. `light`: a lighter version is being made, and visitors get that one. */
export type SentFile = UploadedFile & { light: boolean };

type UploadOptions = {
  /** Called with the part sent so far, from 0 to 1. */
  onProgress: (progress: number) => void;
  /** Stops the upload. Its answer then means nothing. */
  signal: AbortSignal;
};

const TYPE_WORDS: Record<UploadKind, string> = {
  video: 'هذا الملف ليس MP4. صدّر الفيديو بصيغة MP4 واختره مرة ثانية.',
  cover: 'الغلاف لازم يكون صورة JPG أو PNG أو WebP.',
};

/** Why a file cannot be sent, in words, or null when it can. */
export function refusalOf(kind: UploadKind, file: File): string | null {
  const { maxBytes, types } = UPLOAD_RULES[kind];
  if (!types.includes(file.type)) return TYPE_WORDS[kind];
  if (file.size > maxBytes) {
    return `حجم الملف أكبر من ${String(maxBytes / 1_000_000)} ميغابايت. صغّره واختره مرة ثانية.`;
  }
  return null;
}

/** Asks for a ticket, then sends the file straight to Cloudinary. */
export async function uploadFile(
  kind: UploadKind,
  file: File,
  options: UploadOptions,
): Promise<Answer<SentFile>> {
  const light = kind === 'video' && file.size > LIGHT_VIDEO_BYTES;
  const ticket = await getUploadTicket(kind, light);
  if (!ticket.ok) return ticket;
  const sent = await send(ticket.data, file, options);
  return sent.ok ? { ok: true, data: { ...sent.data, light } } : sent;
}

// XMLHttpRequest, because fetch does not say how much of a body it has sent.
function send(
  { url, fields }: UploadTicket,
  file: File,
  { onProgress, signal }: UploadOptions,
): Promise<Answer<UploadedFile>> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    const lost = () => {
      resolve({ ok: false, failure: { kind: 'offline' } });
    };
    if (signal.aborted) {
      lost();
      return;
    }
    signal.addEventListener('abort', () => {
      request.abort();
    });
    request.addEventListener('abort', lost);
    request.addEventListener('error', lost);
    request.addEventListener('load', () => {
      const answer: unknown = request.response;
      const sent = request.status >= 200 && request.status < 300;
      resolve(
        sent && isUploadedFile(answer)
          ? { ok: true, data: answer }
          : { ok: false, failure: { kind: 'server' } },
      );
    });
    request.upload.addEventListener('progress', ({ lengthComputable, loaded, total }) => {
      if (lengthComputable) onProgress(loaded / total);
    });

    const body = new FormData();
    for (const [name, value] of Object.entries(fields)) body.append(name, value);
    body.append('file', file);
    request.open('POST', url);
    request.responseType = 'json';
    request.send(body);
  });
}

function isUploadedFile(value: unknown): value is UploadedFile {
  return (
    typeof value === 'object' &&
    value !== null &&
    'secure_url' in value &&
    typeof value.secure_url === 'string' &&
    'width' in value &&
    typeof value.width === 'number' &&
    value.width > 0 &&
    'height' in value &&
    typeof value.height === 'number' &&
    value.height > 0
  );
}
