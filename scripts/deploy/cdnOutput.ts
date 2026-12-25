import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';

// The CDN's output on Vercel (docs/development/deployment.md), run by vercel.json's buildCommand after
// `npm run build`. It copies apps/web/dist to apps/web/dist-cdn without the pages, index.html and
// en.html, which must go through Express so each gets its works (the filesystem wins over a rewrite),
// and without .vite/, Vite's internal manifest. Locally and in CI, apps/web/dist stays as it is.

const ROOT = join(import.meta.dirname, '../..');
const SOURCE = join(ROOT, 'apps/web/dist');
const TARGET = join(ROOT, 'apps/web/dist-cdn');

/** Whether the built file or folder at `relativePath`, from apps/web/dist, goes to the CDN. */
export function isCdnFile(relativePath: string): boolean {
  const path = relativePath.replaceAll('\\', '/');
  return !path.endsWith('.html') && path !== '.vite' && !path.startsWith('.vite/');
}

/** The number of files under `folder`. */
function countFiles(folder: string): number {
  return readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) =>
    entry.isFile(),
  ).length;
}

function main() {
  if (!existsSync(join(SOURCE, 'index.html'))) {
    console.error('FAIL  apps/web/dist/index.html is missing  →  run `npm run build` first.');
    process.exitCode = 1;
    return;
  }
  rmSync(TARGET, { recursive: true, force: true });
  cpSync(SOURCE, TARGET, {
    recursive: true,
    filter: (source) => isCdnFile(relative(SOURCE, source)),
  });
  console.log(
    `CDN output: apps/web/dist-cdn, ${String(countFiles(TARGET))} files, without the pages and .vite/.`,
  );
}

if (import.meta.main) {
  main();
}
