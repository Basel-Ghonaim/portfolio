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

// The rules below keep every value on the tokens (docs/frontend/architecture.md §8): outside the
// design-system layer, no arbitrary-value utility, no raw colour, and no raw font family. The layer
// itself binds the tokens to their values this way, so these rules skip it; the logical-properties
// rule above still covers it.
const DESIGN_SYSTEM_LAYER = 'src/shared/design-system/';

export const ARBITRARY_VALUE_FIX =
  'use a token utility (bg-card, text-body, p-4); a value no token covers is added to the design-system layer (docs/frontend/design-system/tokens.md)';
export const RAW_COLOUR_FIX =
  'use a semantic colour role (text-foreground, bg-muted); a colour no role covers is added to the design-system layer (docs/frontend/design-system/tokens.md)';
export const RAW_FONT_FIX =
  "use the layer's font stacks through lang (docs/frontend/design-system/typography.md)";

/** Whether `file`, a path from the app's root such as src/pages/x.tsx, is in the layer. */
export function isInDesignSystemLayer(file: string): boolean {
  return file.startsWith(DESIGN_SYSTEM_LAYER);
}

/** `source` with every comment replaced by spaces, so lines and columns stay where they were. */
function withoutComments(source: string, kind: 'css' | 'script'): string {
  let result = '';
  let index = 0;
  const blank = (text: string) => text.replace(/[^\n]/g, ' ');
  while (index < source.length) {
    const character = source[index] ?? '';
    const pair = source.slice(index, index + 2);
    if (pair === '/*') {
      const close = source.indexOf('*/', index + 2);
      const stop = close === -1 ? source.length : close + 2;
      result += blank(source.slice(index, stop));
      index = stop;
    } else if (pair === '//' && kind === 'script') {
      const close = source.indexOf('\n', index);
      const stop = close === -1 ? source.length : close;
      result += blank(source.slice(index, stop));
      index = stop;
    } else if (character === "'" || character === '"' || character === '\x60') {
      // A string is kept as written. A quote or double-quote string ends at its line, so a stray
      // apostrophe in text cannot hide the rest of the file.
      let stop = index + 1;
      while (stop < source.length) {
        const next = source[stop];
        if (next === '\\') stop += 2;
        else if (next === character) break;
        else if (next === '\n' && character !== '\x60') break;
        else stop += 1;
      }
      stop = Math.min(stop + 1, source.length);
      result += source.slice(index, stop);
      index = stop;
    } else {
      result += character;
      index += 1;
    }
  }
  return result;
}

/** The line and column, from 1, of the character at `index` in `source`. */
function positionOf(source: string, index: number): { line: number; column: number } {
  const before = source.slice(0, index);
  const lineStart = before.lastIndexOf('\n') + 1;
  return { line: before.split('\n').length, column: index - lineStart + 1 };
}

// An arbitrary value bypasses the tokens: text-[13px], bg-[#fff], bg-(--card), a /[..] modifier
// (bg-card/[.5]), or an arbitrary property ([mask-type:alpha]). The utility is read after its
// variants, so an arbitrary variant (data-[state=open]:, [&>svg]:) only chooses when a utility
// applies and is allowed. An arbitrary property needs a value after its colon, so a TypeScript index
// signature ([key: string]) is not one.
const ARBITRARY_UTILITY = /^!?(?:-?[a-z][\w-]*?[-/][[(]|\[-*[a-z][\w-]*:[^\s\]])/;
const CLASS_TOKEN = /[^\s'"\x60{};]+/g;

// Variants end at a colon outside brackets and parentheses; the utility is what follows the last.
function splitVariants(token: string): { variants: string[]; utility: string } {
  const variants: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < token.length; index += 1) {
    const character = token[index];
    if (character === '[' || character === '(') {
      depth += 1;
    } else if (character === ']' || character === ')') {
      depth -= 1;
    } else if (character === ':' && depth === 0) {
      variants.push(token.slice(start, index));
      start = index + 1;
    }
  }
  return { variants, utility: token.slice(start) };
}

/** Every class whose utility carries an arbitrary value, with its place, outside comments. */
export function findArbitraryValueClasses(
  source: string,
  kind: 'css' | 'script' = 'script',
): ClassHit[] {
  return withoutComments(source, kind)
    .split('\n')
    .flatMap((text, index) =>
      Array.from(text.matchAll(CLASS_TOKEN))
        .filter((match) => ARBITRARY_UTILITY.test(splitVariants(match[0]).utility))
        .map((match) => ({
          line: index + 1,
          column: match.index + 1,
          className: match[0],
          fix: ARBITRARY_VALUE_FIX,
        })),
    );
}

// A raw colour is a hex colour (#rgb, #rgba, #rrggbb, #rrggbbaa) or a colour function.
const COLOUR_FUNCTION = String.raw`(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(`;
const COLOUR_IN_VALUE = new RegExp(
  String.raw`(?<![\w&-])#[0-9a-fA-F]+(?![\w-])|(?<![\w-])${COLOUR_FUNCTION}`,
  'g',
);
const isHexLength = (hex: string) => [4, 5, 7, 9].includes(hex.length);

/** The index just past the parenthesis that closes the one opened before `index`. */
function closingParenthesis(text: string, index: number): number {
  let depth = 1;
  let at = index;
  while (at < text.length && depth > 0) {
    if (text[at] === '(') depth += 1;
    else if (text[at] === ')') depth -= 1;
    at += 1;
  }
  return at;
}

/**
 * Every declaration in a stylesheet: its property, its value, and where each starts. Only text that
 * ends in `;` or `}` is a declaration, so a selector (#add, a:not(#fab)) never is. Comments, at-rule
 * statements (@apply, @import), and url(..) bodies are read as blank.
 */
function declarationsIn(css: string) {
  const blank = (text: string) => text.replace(/[^\n]/g, ' ');
  const readable = withoutComments(css, 'css')
    .replace(/@[\w-]+[^;{}]*;/g, blank)
    .replace(/(?<![\w-])url\([^)]*\)/g, blank);
  return Array.from(
    readable.matchAll(/(?<![\w-])(-{0,2}[a-zA-Z][\w-]*)\s*:([^;{}]*)(?=[;}])/g),
  ).map((match) => {
    const value = match[2] ?? '';
    return {
      property: match[1] ?? '',
      value,
      index: match.index,
      valueIndex: match.index + match[0].length - value.length,
    };
  });
}

// In script, a raw colour is a string that is wholly a colour, as the value of an object key.
const WHOLE_COLOUR_STRING = new RegExp(
  String.raw`(?<![\w$])(?:[A-Za-z_$][\w$]*|'[^'\n]*'|"[^"\n]*")\s*:\s*(['"\x60])(#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|${COLOUR_FUNCTION}[^'"\x60\n]*\))\1`,
  'g',
);

/**
 * Every raw colour in `source`, with its place: in a CSS declaration value, or as the whole string
 * value of a key in script. A colour in a comment is not read.
 */
export function findRawColours(source: string, kind: 'css' | 'script'): ClassHit[] {
  const hits: { index: number; className: string }[] = [];
  if (kind === 'css') {
    for (const { value, valueIndex } of declarationsIn(source)) {
      // A colour function's arguments are skipped, so color-mix(.., rgb(..)) is one hit.
      const colours = new RegExp(COLOUR_IN_VALUE);
      for (let match = colours.exec(value); match; match = colours.exec(value)) {
        if (match[0].startsWith('#')) {
          if (isHexLength(match[0])) {
            hits.push({ index: valueIndex + match.index, className: match[0] });
          }
          continue;
        }
        const end = closingParenthesis(value, match.index + match[0].length);
        hits.push({ index: valueIndex + match.index, className: value.slice(match.index, end) });
        colours.lastIndex = end;
      }
    }
  } else {
    for (const match of withoutComments(source, 'script').matchAll(WHOLE_COLOUR_STRING)) {
      const colour = match[2] ?? '';
      hits.push({ index: match.index + match[0].length - colour.length - 1, className: colour });
    }
  }
  return hits.map(({ index, className }) => ({
    ...positionOf(source, index),
    className,
    fix: RAW_COLOUR_FIX,
  }));
}

// A font family other than the layer's own, through a variable, or a CSS-wide keyword is raw.
const ALLOWED_FONT_FAMILY = /^(?:var\([^)]*\)|inherit|initial|unset|revert|revert-layer)$/;
const FONT_FAMILY_KEY = /(?<![\w$])fontFamily\s*:\s*(['"\x60])([^'"\x60\n]*)\1/g;

/**
 * Every raw font family in `source`, with its place: a CSS font-family declaration, or a fontFamily
 * key whose value is a string. A font family in a comment is not read.
 */
export function findRawFontFamilies(source: string, kind: 'css' | 'script'): ClassHit[] {
  const hits: { index: number; className: string }[] = [];
  if (kind === 'css') {
    for (const { property, value, index } of declarationsIn(source)) {
      if (property !== 'font-family' || ALLOWED_FONT_FAMILY.test(value.trim())) continue;
      hits.push({ index, className: `${property}: ${value.trim().replace(/\s+/g, ' ')}` });
    }
  } else {
    for (const match of withoutComments(source, 'script').matchAll(FONT_FAMILY_KEY)) {
      if (ALLOWED_FONT_FAMILY.test((match[2] ?? '').trim())) continue;
      hits.push({ index: match.index, className: match[0] });
    }
  }
  return hits.map(({ index, className }) => ({
    ...positionOf(source, index),
    className,
    fix: RAW_FONT_FIX,
  }));
}

function main() {
  const webRoot = join(import.meta.dirname, '..');
  const files = readdirSync(join(webRoot, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => SCANNED_EXTENSIONS.has(extname(file)))
    .map((file) => join('src', file).replaceAll('\\', '/'));

  let hits = 0;
  const report = (file: string, hit: ClassHit, advice: string) => {
    hits += 1;
    console.error(
      `${file}:${String(hit.line)}:${String(hit.column)}  ${hit.className}  →  ${advice} (docs/frontend/architecture.md §8)`,
    );
  };

  for (const file of files) {
    const source = readFileSync(join(webRoot, file), 'utf8');
    const kind = extname(file) === '.css' ? 'css' : 'script';
    for (const hit of [...findPhysicalClasses(source), ...findPhysicalProperties(source, kind)]) {
      report(file, hit, `use the logical form ${hit.fix}`);
    }
    if (isInDesignSystemLayer(file)) continue;
    for (const hit of [
      ...findArbitraryValueClasses(source, kind),
      ...findRawColours(source, kind),
      ...findRawFontFamilies(source, kind),
    ]) {
      report(file, hit, hit.fix);
    }
  }

  if (hits > 0) {
    console.error(
      `\n${String(hits)} physical direction(s), arbitrary value(s), raw colour(s) or raw font family(ies). Use logical properties and semantic tokens only, so every screen works in RTL and LTR and every value comes from the design-system layer (docs/frontend/architecture.md §8).`,
    );
    process.exitCode = 1;
  } else {
    console.log(
      `No physical direction classes or properties in ${String(files.length)} files, and no arbitrary values, raw colours or raw font families outside ${DESIGN_SYSTEM_LAYER}.`,
    );
  }
}

if (import.meta.main) {
  main();
}
