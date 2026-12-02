import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

// check:classes: physical direction utilities break RTL, so each must be written in its logical form
// (docs/frontend/architecture.md §8): ml/mr → ms/me, pl/pr → ps/pe, left/right → start/end,
// text-left/right → text-start/end, border-l/r → border-s/e, rounded-l/r/tl/tr/bl/br →
// rounded-s/e/ss/se/es/ee, scroll-ml/mr/pl/pr → scroll-ms/me/ps/pe, float/clear-left/right →
// -start/end. Utilities with no logical form in Tailwind (origin-*, bg-left, translate-x-*) are not
// flagged: there would be nothing to replace them with.
const PHYSICAL_UTILITIES = [
  // A spacing or inset value starts with a digit, px, auto, full, or an arbitrary [..] / (..) value.
  String.raw`-?(?:scroll-)?[mp][lr]-(?:\d|px|auto|\[|\()`,
  String.raw`-?(?:left|right)-(?:\d|px|auto|full|\[|\()`,
  String.raw`(?:text|float|clear)-(?:left|right)(?![\w-])`,
  String.raw`border-[lr](?![a-z])`,
  String.raw`rounded-[tb]?[lr](?![a-z])`,
];

// A class starts after a separator (whitespace, a quote, a variant's colon, an important `!`), never
// inside a longer word or path, so `html-`, `margin-left` and `./left-1` are not classes.
const PHYSICAL_CLASS = new RegExp(
  String.raw`(?<![\w/-])(?:${PHYSICAL_UTILITIES.join('|')})[^\s'"\x60;,{}<>]*`,
  'g',
);

// Each physical prefix and its logical form, tried in order; the rest of the class is kept.
const LOGICAL_FORMS: [RegExp, string][] = [
  [/^(-?(?:scroll-)?[mp])l-/, '$1s-'],
  [/^(-?(?:scroll-)?[mp])r-/, '$1e-'],
  [/^(-?)left-/, '$1start-'],
  [/^(-?)right-/, '$1end-'],
  [/^(text|float|clear)-left/, '$1-start'],
  [/^(text|float|clear)-right/, '$1-end'],
  [/^border-l/, 'border-s'],
  [/^border-r/, 'border-e'],
  [/^rounded-tl/, 'rounded-ss'],
  [/^rounded-tr/, 'rounded-se'],
  [/^rounded-bl/, 'rounded-es'],
  [/^rounded-br/, 'rounded-ee'],
  [/^rounded-l/, 'rounded-s'],
  [/^rounded-r/, 'rounded-e'],
];

const SCANNED_EXTENSIONS = new Set(['.ts', '.tsx', '.css']);

export type ClassHit = { line: number; column: number; className: string; fix: string };

/** The logical form of a physical utility, such as ms-4 for ml-4. */
export function logicalFormOf(className: string): string {
  for (const [physical, logical] of LOGICAL_FORMS) {
    if (physical.test(className)) return className.replace(physical, logical);
  }
  return className;
}

/** Every physical direction class in `source`, with its place and its logical form. */
export function findPhysicalClasses(source: string): ClassHit[] {
  return source.split('\n').flatMap((text, index) =>
    Array.from(text.matchAll(PHYSICAL_CLASS)).map((match) => ({
      line: index + 1,
      column: match.index + 1,
      className: match[0],
      fix: logicalFormOf(match[0]),
    })),
  );
}

function main() {
  const webRoot = join(import.meta.dirname, '..');
  const files = readdirSync(join(webRoot, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => SCANNED_EXTENSIONS.has(extname(file)))
    .map((file) => join('src', file).replaceAll('\\', '/'));

  let hits = 0;
  for (const file of files) {
    for (const hit of findPhysicalClasses(readFileSync(join(webRoot, file), 'utf8'))) {
      hits += 1;
      console.error(
        `${file}:${String(hit.line)}:${String(hit.column)}  ${hit.className}  →  use the logical form ${hit.fix} (docs/frontend/architecture.md §8)`,
      );
    }
  }

  if (hits > 0) {
    console.error(
      `\n${String(hits)} physical direction class(es). Use logical properties only, so every screen works in RTL and LTR (docs/frontend/architecture.md §8).`,
    );
    process.exitCode = 1;
  } else {
    console.log(`No physical direction classes in ${String(files.length)} files.`);
  }
}

if (import.meta.main) {
  main();
}
