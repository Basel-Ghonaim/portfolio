import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, posix } from 'node:path';

// Every relative link, image path and #anchor of the repository's Markdown files must resolve, and so
// must each document path cited in a source file (docs/architecture/documentation.md §8). Paths are
// compared with the real entries of the repository, case included, so a link that only a
// case-insensitive disk resolves (Windows) fails here as it would on GitHub. External links are not
// checked. A heading is an anchor by GitHub's slug: inline markup dropped, lowercased, anything but
// letters, numbers, `_`, `-` and spaces removed, spaces to `-`, a repeated heading `-1`, `-2`.

export type LinkProblem = { file: string; line: number; link: string; reason: string };

export type LinkInput = {
  // Scanned Markdown files, by repository-relative path with `/`.
  markdown: Record<string, string>;
  // Other files that may cite a document path in a comment.
  sources: Record<string, string>;
  // Every file and folder of the repository, by the same paths.
  entries: ReadonlySet<string>;
};

const blank = (text: string) => text.replace(/[^\n]/g, ' ');

// Blanks fenced code, keeping every offset and line.
function maskFences(text: string): string {
  let fence: { character: string; length: number } | undefined;
  return text
    .split('\n')
    .map((line) => {
      const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
      if (fence) {
        const closes =
          marker !== undefined &&
          marker.startsWith(fence.character) &&
          marker.length >= fence.length &&
          line.trim() === marker;
        if (closes) fence = undefined;
        return blank(line);
      }
      if (marker !== undefined) {
        fence = { character: marker.charAt(0), length: marker.length };
        return blank(line);
      }
      return line;
    })
    .join('\n');
}

const maskInlineCode = (text: string) =>
  text.replace(/(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)/g, (span) => blank(span));

/**
 * `text` without its HTML tags, in a single pass: a `<` and everything up to the next `>` go, and a
 * `<` with no `>` after it goes alone, so no `<` is left to open a tag.
 */
export function stripTags(text: string): string {
  let result = '';
  let index = 0;
  while (index < text.length) {
    const open = text.indexOf('<', index);
    if (open === -1) return result + text.slice(index);
    result += text.slice(index, open);
    const close = text.indexOf('>', open + 1);
    index = close === -1 ? open + 1 : close + 1;
  }
  return result;
}

export function slugOf(heading: string): string {
  return stripTags(heading.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1'))
    .replace(/[`*]/g, '')
    .replace(/(^|[^\p{L}\p{N}])_(.+?)_(?![\p{L}\p{N}])/gu, '$1$2')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, '')
    .replaceAll(' ', '-');
}

function anchorsOf(text: string): Set<string> {
  const seen = new Map<string, number>();
  const anchors = new Set<string>();
  for (const line of maskFences(text).split('\n')) {
    const heading = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/.exec(line)?.[1];
    if (heading === undefined) continue;
    const slug = slugOf(heading);
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    anchors.add(count === 0 ? slug : `${slug}-${String(count)}`);
  }
  return anchors;
}

type Target = { link: string; offset: number };

function targetsIn(masked: string): Target[] {
  const targets: Target[] = [];
  // Every `](` opens a link target, so an image inside a link text is found as well.
  for (const match of masked.matchAll(/\]\(\s*(?:<([^>\n]*)>|([^)\s]*))/g)) {
    const link = match[1] ?? match[2];
    if (link) targets.push({ link, offset: match.index });
  }
  for (const match of masked.matchAll(/\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const link = match[1] ?? match[2];
    if (link) targets.push({ link, offset: match.index });
  }
  for (const match of masked.matchAll(/\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    for (const candidate of (match[1] ?? match[2] ?? '').split(',')) {
      const link = candidate.trim().split(/\s+/)[0];
      if (link) targets.push({ link, offset: match.index });
    }
  }
  return targets.sort((first, second) => first.offset - second.offset);
}

const lineAt = (text: string, offset: number) => text.slice(0, offset).split('\n').length;
const isExternal = (link: string) => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(link);

function decode(value: string): string {
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
}

export function checkLinks({ markdown, sources, entries }: LinkInput) {
  const problems: LinkProblem[] = [];
  const anchors = new Map<string, Set<string>>();
  const anchorsFor = (file: string) => {
    const text = markdown[file];
    if (text === undefined) return undefined;
    const known = anchors.get(file) ?? anchorsOf(text);
    anchors.set(file, known);
    return known;
  };

  // Where `path` (written in `file`) lands, or undefined when it climbs out of the repository.
  const resolve = (file: string, path: string) => {
    const joined = path.startsWith('/')
      ? posix.normalize(path.slice(1))
      : posix.normalize(posix.join(posix.dirname(file), path));
    if (joined === '..' || joined.startsWith('../')) return undefined;
    return joined === '.' ? '' : joined.replace(/\/$/, '');
  };

  const verify = (
    file: string,
    line: number,
    link: string,
    target: string | undefined,
    anchor: string,
  ) => {
    if (target === undefined || (target !== '' && !entries.has(target))) {
      problems.push({ file, line, link, reason: 'no such file or folder' });
      return;
    }
    const known = anchor === '' || !target.endsWith('.md') ? undefined : anchorsFor(target);
    if (known && !known.has(anchor.toLowerCase())) {
      problems.push({ file, line, link, reason: 'no such anchor' });
    }
  };

  let links = 0;
  for (const [file, text] of Object.entries(markdown)) {
    const masked = maskInlineCode(maskFences(text));
    for (const { link, offset } of targetsIn(masked)) {
      if (isExternal(link)) continue;
      links += 1;
      const [beforeAnchor = '', anchor = ''] = decode(link).split('#', 2);
      const path = beforeAnchor.split('?')[0] ?? '';
      verify(file, lineAt(text, offset), link, path === '' ? file : resolve(file, path), anchor);
    }
  }

  for (const [file, text] of Object.entries(sources)) {
    const citation = /(?<![\w/.-])(docs\/[\w./-]+?\.md)(?:#([\w-]+))?/g;
    for (const match of text.matchAll(citation)) {
      links += 1;
      // A citation names a path from the repository's root.
      verify(file, lineAt(text, match.index), match[0], match[1], match[2] ?? '');
    }
  }

  return { problems, links };
}

// ---- the walk: only main() reads the disk ----

// What git ignores as output, so a local run sees what CI sees.
const NOT_ENTRIES = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  'playwright-report',
  'test-results',
  '.lighthouseci',
]);
// The text files that may cite a document path: code, configuration, and dotfiles, anywhere in the
// repository. This check's own files are left out, since their examples are not citations.
const SOURCE_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.css',
  '.sql',
  '.prisma',
  '.html',
  '.yml',
  '.yaml',
  '.json',
  '.toml',
  '.example',
]);
const NOT_SOURCES = ['scripts/checkLinks'];

/** Whether a file is read for document citations: a text file other than Markdown, or a dotfile. */
export function citesDocuments(path: string): boolean {
  if (NOT_SOURCES.some((part) => path.startsWith(part))) return false;
  const name = posix.basename(path);
  return SOURCE_EXTENSIONS.has(extname(name)) || (name.startsWith('.') && extname(name) === '');
}

const FIX = "point the link at an existing file and heading; anchors use GitHub's heading slugs";

/** Every file and folder under `root`, and the files alone. */
function walk(
  root: string,
  folder = '',
  found = { entries: [] as string[], files: [] as string[] },
) {
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    if (NOT_ENTRIES.has(entry.name)) continue;
    const path = folder === '' ? entry.name : `${folder}/${entry.name}`;
    found.entries.push(path);
    if (entry.isDirectory()) walk(root, path, found);
    else found.files.push(path);
  }
  return found;
}

function main() {
  // The repository's root, from this script's place in it, whatever directory it runs from.
  const root = join(import.meta.dirname, '..');
  const { entries, files } = walk(root);
  const read = (path: string) => readFileSync(join(root, path), 'utf8');

  const markdown = Object.fromEntries(
    files.filter((path) => path.endsWith('.md')).map((path) => [path, read(path)]),
  );
  const sources = Object.fromEntries(
    files.filter((path) => citesDocuments(path)).map((path) => [path, read(path)]),
  );

  const { problems, links } = checkLinks({ markdown, sources, entries: new Set(entries) });
  for (const problem of problems) {
    console.error(
      `${problem.file}:${String(problem.line)}  ${problem.link}  (${problem.reason})  →  ${FIX}`,
    );
  }
  if (problems.length > 0) {
    console.error(
      `\n${String(problems.length)} broken link(s) of ${String(links)} checked. Every relative link and anchor must resolve (docs/architecture/documentation.md §8).`,
    );
    process.exitCode = 1;
  } else {
    console.log(
      `${String(links)} links in ${String(Object.keys(markdown).length)} documents and ${String(Object.keys(sources).length)} source files all resolve.`,
    );
  }
}

if (import.meta.main) {
  main();
}
