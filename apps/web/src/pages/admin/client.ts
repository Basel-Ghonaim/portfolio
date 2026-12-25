// The dashboard's one way to the API (docs/product.md). Nothing here throws: every request ends in an
// Answer, and every failure is one of a few known kinds, which words.ts says in Arabic.
import type { AdminSession, UploadKind, UploadTicket } from '@portfolio/shared/admin';
import type { DataEnvelope, ErrorEnvelope, FieldErrorCode } from '@portfolio/shared/core';
import type { Work, WorkFields, WorksOrder } from '@portfolio/shared/works';

export type Failure =
  /** No answer came: no connection, or it took too long. */
  | { kind: 'offline' }
  /** There is no session, or it ended. */
  | { kind: 'signed_out' }
  /** The page is not on the site's own origin. */
  | { kind: 'refused' }
  | { kind: 'missing' }
  /** The works changed elsewhere since this list was loaded. */
  | { kind: 'changed' }
  | { kind: 'invalid'; fields: Record<string, FieldErrorCode[]> }
  | { kind: 'busy' }
  /** A service is not set up, or does not answer. */
  | { kind: 'unavailable' }
  | { kind: 'server' };

export type Answer<T> = { ok: true; data: T } | { ok: false; failure: Failure };

/** Long enough for a server and a database that were asleep. */
const TIMEOUT_MS = 30_000;

export const getSession = () => ask<AdminSession>('GET', '/admin/session');
export const signOut = () => ask<undefined>('POST', '/admin/sign-out');
export const listWorks = () => ask<Work[]>('GET', '/admin/works');
export const createWork = (fields: WorkFields) => ask<Work>('POST', '/admin/works', fields);
export const updateWork = (id: number, fields: Partial<WorkFields>) =>
  ask<Work>('PATCH', `/admin/works/${String(id)}`, fields);
export const orderWorks = (order: WorksOrder) => ask<Work[]>('PUT', '/admin/works/order', order);
/** `light` asks for a video's lighter versions too. */
export const getUploadTicket = (kind: UploadKind, light: boolean) =>
  ask<UploadTicket>('POST', '/admin/uploads', { kind, light });

async function ask<T>(method: string, path: string, body?: object): Promise<Answer<T>> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(body && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch {
    return { ok: false, failure: { kind: 'offline' } };
  }
  if (response.status === 204) return { ok: true, data: undefined as T };
  const envelope = await readEnvelope<T>(response);
  if (response.ok && envelope?.success === true) return { ok: true, data: envelope.data };
  return { ok: false, failure: failureOf(response.status, envelope) };
}

/** The answer's body, or null when it is not the API's: the host's own error page, for example. */
async function readEnvelope<T>(response: Response) {
  try {
    return (await response.json()) as DataEnvelope<T> | ErrorEnvelope | null;
  } catch {
    return null;
  }
}

function failureOf(
  status: number,
  envelope: DataEnvelope<unknown> | ErrorEnvelope | null,
): Failure {
  switch (status) {
    case 401:
      return { kind: 'signed_out' };
    case 403:
      return { kind: 'refused' };
    case 404:
      return { kind: 'missing' };
    case 409:
      return { kind: 'changed' };
    case 422:
      return {
        kind: 'invalid',
        fields: envelope?.success === false ? (envelope.error.errors ?? {}) : {},
      };
    case 429:
      return { kind: 'busy' };
    case 503:
      return { kind: 'unavailable' };
    default:
      return { kind: 'server' };
  }
}
