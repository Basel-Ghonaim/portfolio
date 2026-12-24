// The works' pure rules.

// Letters, digits, and the few signs Cloudinary's own addresses use: no query, no escape.
const FILE_PATH = /^[\w./,:-]+$/;

/**
 * Whether `address` is a file the site may show: one in the owner's Cloudinary account, or one of the
 * site's own under /media/ (docs/backend/security.md §5).
 */
export function isMediaAddress(address: string, cloudName: string | undefined): boolean {
  const roots = ['/media/'];
  if (cloudName !== undefined) roots.push(`https://res.cloudinary.com/${cloudName}/`);
  const root = roots.find((start) => address.startsWith(start));
  if (root === undefined) return false;
  const path = address.slice(root.length);
  return FILE_PATH.test(path) && !path.includes('..');
}

/** Whether `ids` holds each of `existing` exactly once, and nothing else. */
export function isEveryIdOnce(ids: number[], existing: number[]): boolean {
  const unique = new Set(ids);
  return (
    ids.length === existing.length &&
    unique.size === ids.length &&
    existing.every((id) => unique.has(id))
  );
}
