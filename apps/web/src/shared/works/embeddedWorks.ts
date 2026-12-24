import type { PublicWork } from '@portfolio/shared/works';

/**
 * The visible works, in order, as the server put them in the page's head. None when the database did
 * not answer, or when the page is served without the server.
 */
export function embeddedWorks(): PublicWork[] {
  const data = document.getElementById('works-data')?.textContent;
  return data ? (JSON.parse(data) as PublicWork[]) : [];
}
