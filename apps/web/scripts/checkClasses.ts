import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

// check:classes: physical directions break RTL, so each must be written in its logical form
// (docs/frontend/architecture.md §8): in Tailwind classes, in CSS properties, and in inline style
// keys. For the classes: ml/mr → ms/me, pl/pr → ps/pe, left/right → start/end, text-left/right →
// text-start/end, border-l/r → border-s/e, rounded-l/r/tl/tr/bl/br → rounded-s/e/ss/se/es/ee,
// scroll-ml/mr/pl/pr → scroll-ms/me/ps/pe, float/clear-left/right → -start/end. Utilities with no
// logical form in Tailwind (origin-*, bg-left, translate-x-*) are not flagged: there would be nothing
// to replace them with.
const PHYSICAL_UTILITIES = [
  // A spacing value is a number, px, auto, a named spacing token (ml-sm, pl-gutter), or an arbitrary
  // [..] / (..) value.
  String.raw`-?(?:scroll-)?[mp][lr]-(?:[\w.]|\[|\()`,
  // An inset value starts with a digit, px, auto, full, or an arbitrary [..] / (..) value.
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

// The logical word for each physical side and corner.
const sideOf = (word = '') => (word.toLowerCase() === 'left' ? 'start' : 'end');
const cornerOf = (word = '') => (word.toLowerCase() === 'top' ? 'start' : 'end');
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** A physical property, as a pattern, and its logical form, written from the match. */
type PropertyRule = [pattern: RegExp, fix: (match: RegExpMatchArray) => string];

// Physical CSS properties. Plain `left` and `right` are read only in CSS: in script, they are as
// likely an object's own keys.
const CSS_PROPERTIES: PropertyRule[] = [
  [
    /(?<![\w-])(margin|padding|scroll-margin|scroll-padding)-(left|right)(?=\s*:)/g,
    (m) => `${m[1] ?? ''}-inline-${sideOf(m[2])}`,
  ],
  [
    /(?<![\w-])border-(left|right)(-width|-style|-color)?(?=\s*:)/g,
    (m) => `border-inline-${sideOf(m[1])}${m[2] ?? ''}`,
  ],
  [
    /(?<![\w-])border-(top|bottom)-(left|right)-radius(?=\s*:)/g,
    (m) => `border-${cornerOf(m[1])}-${sideOf(m[2])}-radius`,
  ],
  [/(?<![\w-])(left|right)(?=\s*:)/g, (m) => `inset-inline-${sideOf(m[1])}`],
  [
    /(?<![\w-])(text-align|float|clear)(\s*:\s*)(left|right)\b/g,
    (m) => {
      const side = sideOf(m[3]);
      return `${m[1] ?? ''}${m[2] ?? ''}${m[1] === 'text-align' ? side : `inline-${side}`}`;
    },
  ],
];

// The same, as React's camel-case style keys.
const SCRIPT_PROPERTIES: PropertyRule[] = [
  [
    /(?<![\w$])(margin|padding|scrollMargin|scrollPadding|border)(Left|Right)(Width|Style|Color)?(?=\s*:)/g,
    (m) => `${m[1] ?? ''}Inline${capital(sideOf(m[2]))}${m[3] ?? ''}`,
  ],
  [
    /(?<![\w$])border(Top|Bottom)(Left|Right)Radius(?=\s*:)/g,
    (m) => `border${capital(cornerOf(m[1]))}${capital(sideOf(m[2]))}Radius`,
  ],
  [
    /(?<![\w$])(textAlign|float|clear)(\s*:\s*)(['"`])(left|right)\3/g,
    (m) => {
      const side = sideOf(m[4]);
      const quote = m[3] ?? '';
      const value = m[1] === 'textAlign' ? side : `inline-${side}`;
      return `${m[1] ?? ''}${m[2] ?? ''}${quote}${value}${quote}`;
    },
  ],
];

/**
 * Every physical property in `source`, with its place and its logical form: CSS properties in a
 * stylesheet, or camel-case style keys in script.
 */
export function findPhysicalProperties(source: string, kind: 'css' | 'script'): ClassHit[] {
  const rules = kind === 'css' ? CSS_PROPERTIES : SCRIPT_PROPERTIES;
  return source.split('\n').flatMap((text, index) =>
    rules.flatMap(([pattern, fix]) =>
      Array.from(text.matchAll(pattern)).map((match) => ({
        line: index + 1,
        column: match.index + 1,
        className: match[0],
        fix: fix(match),
      })),
    ),
  );
}

function main() {
  const webRoot = join(import.meta.dirname, '..');
  const files = readdirSync(join(webRoot, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => SCANNED_EXTENSIONS.has(extname(file)))
    .map((file) => join('src', file).replaceAll('\\', '/'));

  let hits = 0;
  for (const file of files) {
    const source = readFileSync(join(webRoot, file), 'utf8');
    const kind = extname(file) === '.css' ? 'css' : 'script';
    for (const hit of [...findPhysicalClasses(source), ...findPhysicalProperties(source, kind)]) {
      hits += 1;
      console.error(
        `${file}:${String(hit.line)}:${String(hit.column)}  ${hit.className}  →  use the logical form ${hit.fix} (docs/frontend/architecture.md §8)`,
      );
    }
  }

  if (hits > 0) {
    console.error(
      `\n${String(hits)} physical direction class(es) or property(ies). Use logical properties only, so every screen works in RTL and LTR (docs/frontend/architecture.md §8).`,
    );
    process.exitCode = 1;
  } else {
    console.log(`No physical direction classes or properties in ${String(files.length)} files.`);
  }
}

if (import.meta.main) {
  main();
}
