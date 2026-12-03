import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// budget: the public site's initial JavaScript is at most 150 KB gzip
// (docs/frontend/architecture.md §9). The initial JavaScript is the entry chunk of index.html and
// every chunk it imports statically, read from the build's manifest. A dynamic import() is a later
// download, so it never counts.

/** The budget, in bytes of gzip (150 KB). */
export const BUDGET_BYTES = 150 * 1000;

const ENTRY = 'index.html';
const FIX =
  'move the code behind a dynamic import(), or remove the dependency (docs/frontend/architecture.md §9)';

/** One entry of Vite's build manifest (dist/.vite/manifest.json). */
export type ManifestChunk = { file: string; imports?: string[]; dynamicImports?: string[] };
export type Manifest = Record<string, ManifestChunk>;

/** The files the browser downloads before the page runs: the entry and its static imports. */
export function initialFiles(manifest: Manifest, entry = ENTRY): string[] {
  const seen = new Set<string>();
  const files: string[] = [];
  const visit = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (chunk === undefined) {
      throw new Error(`The build manifest has no "${key}": rebuild the web app (npm run build).`);
    }
    files.push(chunk.file);
    for (const imported of chunk.imports ?? []) visit(imported);
  };
  visit(entry);
  return files;
}

/** Whether `sizes` (file → gzip bytes) fit the budget, and their total. */
export function measure(sizes: Record<string, number>, budget = BUDGET_BYTES) {
  const total = Object.values(sizes).reduce((sum, size) => sum + size, 0);
  return { total, within: total <= budget };
}

const kilobytes = (bytes: number) => `${(bytes / 1000).toFixed(1)} KB`;

function main() {
  const dist = join(import.meta.dirname, '..', 'dist');
  const manifestPath = join(dist, '.vite', 'manifest.json');
  if (!existsSync(manifestPath)) {
    console.error(`No build manifest at ${manifestPath}: run npm run build first.`);
    process.exitCode = 1;
    return;
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest;
  const sizes = Object.fromEntries(
    initialFiles(manifest).map((file) => [file, gzipSync(readFileSync(join(dist, file))).length]),
  );

  for (const [file, size] of Object.entries(sizes)) console.log(`${file}  ${kilobytes(size)}`);
  const { total, within } = measure(sizes);
  if (within) {
    console.log(`Initial JavaScript: ${kilobytes(total)} gzip, within ${kilobytes(BUDGET_BYTES)}.`);
  } else {
    console.error(
      `\nInitial JavaScript: ${kilobytes(total)} gzip, over the ${kilobytes(BUDGET_BYTES)} budget  →  ${FIX}`,
    );
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  main();
}
