import type { Request } from 'express';

/** The value of the request's cookie `name`, or undefined without one. */
export function readCookie(request: Request, name: string): string | undefined {
  const prefix = `${name}=`;
  return request
    .get('Cookie')
    ?.split(';')
    .map((pair) => pair.trim())
    .find((pair) => pair.startsWith(prefix))
    ?.slice(prefix.length);
}
