import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

// check:conflicts: no merge-conflict marker anywhere in the repository (docs/development/harness.md
// §4). It lists the files from the repository's root, whatever directory it runs from, and includes
// new files that are not yet staged. A `=======` line counts only inside a conflict, so a Markdown
// setext heading stays legal.

export type ConflictHit = { file: string; line: number; marker: string };

const FIX = 'resolve the conflict: keep the intended lines and delete every marker line';

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.pdf',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.otf',
]);

/** The conflict markers in `text`, each with its line. */
export function findConflictMarkers(text: string): Omit<ConflictHit, 'file'>[] {
  const hits: Omit<ConflictHit, 'file'>[] = [];
  let inConflict = false;
  text.split('\n').forEach((raw, index) => {
    const line = raw.replace(/\r$/, '');
    const at = { line: index + 1 };
    if (line.startsWith('<<<<<<< ')) {
      inConflict = true;
      hits.push({ ...at, marker: '<<<<<<<' });
    } else if (line.startsWith('>>>>>>> ')) {
      inConflict = false;
      hits.push({ ...at, marker: '>>>>>>>' });
    } else if (line.startsWith('||||||| ')) {
      hits.push({ ...at, marker: '|||||||' });
    } else if (line === '=======' && inConflict) {
      hits.push({ ...at, marker: '=======' });
    }
  });
  return hits;
}

const git = (cwd: string, args: string[]) =>
  execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });

/** Every conflict marker in the repository that holds `cwd`, tracked or new, by root-relative path. */
export function scanRepository(cwd: string): ConflictHit[] {
  const root = git(cwd, ['rev-parse', '--show-toplevel']).trim();
  const files = new Set(
    git(root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard'])
      .split('\0')
      .filter((file) => file !== '' && !BINARY_EXTENSIONS.has(extname(file).toLowerCase())),
  );
  return [...files].flatMap((file) => {
    let text: string;
    try {
      text = readFileSync(join(root, file), 'utf8');
    } catch {
      // Deleted in the working tree, but still in the index.
      return [];
    }
    return findConflictMarkers(text).map((hit) => ({ file, ...hit }));
  });
}

function main() {
  const hits = scanRepository(process.cwd());
  for (const hit of hits) {
    console.error(`${hit.file}:${String(hit.line)}  ${hit.marker}  →  ${FIX}`);
  }
  if (hits.length > 0) {
    const files = new Set(hits.map((hit) => hit.file)).size;
    console.error(
      `\n${String(hits.length)} conflict marker(s) in ${String(files)} file(s). No merge-conflict marker may remain (docs/development/harness.md §4).`,
    );
    process.exitCode = 1;
  } else {
    console.log('No conflict markers found.');
  }
}

if (import.meta.main) {
  main();
}
