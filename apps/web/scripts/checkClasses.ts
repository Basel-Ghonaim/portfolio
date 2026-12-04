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
// design-system layer, no arbitrary-value utility, no raw colour, no raw font family, and no role
// redefined or primitive used. The layer itself binds the tokens to their values this way, so these
// rules skip it. They skip tests too, as Tailwind's `@source not` does: a test's class strings and
// style assertions only exercise code. The logical-properties rule above still covers both.
const DESIGN_SYSTEM_LAYER = 'src/shared/design-system/';
const TEST_FILE = /\.test\.tsx?$/;

export const ARBITRARY_VALUE_FIX =
  'use a token utility (bg-card, text-body, p-4); a value no token covers is added to the design-system layer (docs/frontend/design-system/tokens.md)';
export const RAW_COLOUR_FIX =
  'use a semantic colour role (text-foreground, bg-muted); a colour no role covers is added to the design-system layer (docs/frontend/design-system/tokens.md)';
export const RAW_FONT_FIX =
  "use the layer's font stacks through lang (docs/frontend/design-system/typography.md)";
export const TOKEN_OVERRIDE_FIX =
  "use the role's utility (text-muted-foreground); a role is defined and a primitive used only in the design-system layer (docs/frontend/design-system/tokens.md)";

/** Whether `file`, a path from the app's root such as src/pages/x.tsx, is in the layer. */
export function isInDesignSystemLayer(file: string): boolean {
  return file.startsWith(DESIGN_SYSTEM_LAYER);
}

/** Whether the value rules read `file`: every file outside the layer, except tests. */
export function valueRulesApplyTo(file: string): boolean {
  return !isInDesignSystemLayer(file) && !TEST_FILE.test(file);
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
// signature ([key: string]) is not one. A /[..] or /(..) modifier follows a utility with a value
// (bg-card, text-muted-foreground) or a bare utility that takes a colour modifier (shadow, ring), so a
// path such as projects/[slug] or a sum such as total/(count+1) is not one.
const ARBITRARY_UTILITY =
  /^!?(?:-?[a-z][\w-]*?-[[(]|-?(?:[a-z]\w*(?:-[\w.]+)+|shadow|ring|outline|border|divide)\/[[(]|\[-*[a-z][\w-]*:[^\s\]])/;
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

/** The named colours of CSS Color 4. transparent and currentColor are keywords, not in the list. */
export const NAMED_COLOURS: ReadonlySet<string> = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
  brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue
  darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
  darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise
  darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia
  gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo
  ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue
  lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon
  mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
  mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
  navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen
  paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red
  rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue
  slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white
  whitesmoke yellow yellowgreen`.split(/\s+/),
);

// A raw colour is a hex colour (#rgb, #rgba, #rrggbb, #rrggbbaa), a colour function in any letter
// case, or a named colour. A named colour is a whole value token: never part of a longer name
// (red-500, --muted-foreground, .white) or a function of the same name (tan()).
const NAMED_COLOUR = `(?:${[...NAMED_COLOURS].sort((a, b) => b.length - a.length).join('|')})`;
const COLOUR_FUNCTION = String.raw`(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(`;
const COLOUR_IN_VALUE = new RegExp(
  String.raw`(?<![\w&-])#[0-9a-f]+(?![\w-])|(?<![\w-])${COLOUR_FUNCTION}|(?<![\w#.$@%-])${NAMED_COLOUR}(?![\w(-])`,
  'gi',
);
const isHexLength = (hex: string) => [4, 5, 7, 9].includes(hex.length);

// Properties whose value is a name the author chose, not a colour: `animation-name: tan` names a
// keyframes rule. A hex colour or a colour function in them is still read.
const NAME_PROPERTY =
  /^(?:animation(?:-name)?|container(?:-name)?|counter-(?:increment|reset|set)|font|font-family|grid-area|grid-(?:column|row)(?:-start|-end)?|grid-template-areas|list-style(?:-type)?|transition-property|view-transition-name|will-change)$/i;

/** `text` with every quoted string replaced by spaces, so positions stay where they were. */
const withoutCssStrings = (text: string) =>
  text.replace(/'[^'\n]*'|"[^"\n]*"/g, (string) => ' '.repeat(string.length));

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

// In script, a raw colour is a string literal that is wholly a colour: an object's value, a JSX
// attribute (fill="#ff0000"), a const, or an array item. A string that is only a hash, such as an
// id, a fragment, or a selector, is read as one where its name or call says so (href, to, id,
// navigate(..), querySelector(..)), since #add is also a hex colour.
const STRING_LITERAL = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\x60(?:[^\x60\\]|\\.)*\x60/g;
const WHOLE_COLOUR = new RegExp(
  String.raw`^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|${COLOUR_FUNCTION}[^]*\)|${NAMED_COLOUR})$`,
  'i',
);
const HASH_CONTEXT =
  /(?:(?<![\w$])(?:href|to|hash|id|htmlFor|selector)\s*[:=]\s*\{?\s*|(?<![\w$])(?:navigate|querySelector|querySelectorAll|closest|matches)\s*\(\s*)$/;

/**
 * Every raw colour in `source`, with its place: in a CSS declaration value, gradients and custom
 * properties included, or as a whole string literal in script. A colour in a comment is not read.
 */
export function findRawColours(source: string, kind: 'css' | 'script'): ClassHit[] {
  const hits: { index: number; className: string }[] = [];
  if (kind === 'css') {
    for (const { property, value, valueIndex } of declarationsIn(source)) {
      // A string (content: 'red') is text, not a colour. A colour function's arguments are skipped,
      // so color-mix(.., rgb(..)) is one hit.
      const readable = withoutCssStrings(value);
      const colours = new RegExp(COLOUR_IN_VALUE);
      for (let match = colours.exec(readable); match; match = colours.exec(readable)) {
        const found = match[0];
        if (found.startsWith('#')) {
          if (isHexLength(found)) hits.push({ index: valueIndex + match.index, className: found });
        } else if (found.endsWith('(')) {
          const end = closingParenthesis(readable, match.index + found.length);
          hits.push({ index: valueIndex + match.index, className: value.slice(match.index, end) });
          colours.lastIndex = end;
        } else if (!NAME_PROPERTY.test(property)) {
          hits.push({ index: valueIndex + match.index, className: found });
        }
      }
    }
  } else {
    const code = withoutComments(source, 'script');
    for (const match of code.matchAll(STRING_LITERAL)) {
      const body = match[0].slice(1, -1);
      const colour = body.trim();
      if (!WHOLE_COLOUR.test(colour)) continue;
      if (
        colour.startsWith('#') &&
        HASH_CONTEXT.test(code.slice(Math.max(0, match.index - 80), match.index))
      )
        continue;
      const leading = body.length - body.trimStart().length;
      hits.push({ index: match.index + 1 + leading, className: colour });
    }
  }
  return hits.map(({ index, className }) => ({
    ...positionOf(source, index),
    className,
    fix: RAW_COLOUR_FIX,
  }));
}

// A font family other than the layer's own, through a variable, or a CSS-wide keyword is raw. The
// `font` shorthand is raw unless it is a CSS-wide keyword or ends in the family's variable, so a
// system font (font: caption) is raw too. A variable with a fallback (var(--f, serif)) names a family.
const CSS_WIDE = String.raw`inherit|initial|unset|revert|revert-layer`;
const VARIABLE = String.raw`var\(\s*--[\w-]+\s*\)`;
const ALLOWED_FONT_FAMILY = new RegExp(String.raw`^(?:${VARIABLE}|${CSS_WIDE})$`, 'i');
const ALLOWED_FONT = new RegExp(String.raw`^(?:${CSS_WIDE}|(?:.*\s)?${VARIABLE})$`, 'is');
const FONT_KEY = /(?<![\w$])(fontFamily|font)\s*:\s*(['"\x60])([^'"\x60\n]*)\2/g;
// A custom property holds a family when its value names a generic family (--f: serif, --stack:
// "Inter", sans-serif), or, in a stylesheet, when font-family or font reads it in the same file.
const GENERIC_FAMILY =
  /(?<![\w-])(?:serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace|ui-rounded|math|emoji|fangsong)(?![\w-])/i;
const CUSTOM_PROPERTY_KEY = /(['"])--[\w-]+\1\s*:\s*(['"\x60])([^'"\x60\n]*)\2/g;

const allowsFont = (property: string, value: string) =>
  (property === 'font' ? ALLOWED_FONT : ALLOWED_FONT_FAMILY).test(value.trim());

/**
 * Every raw font family in `source`, with its place: a CSS font-family or font declaration, a custom
 * property that holds a family, or a fontFamily, font, or custom-property key whose value is a
 * string. A font family in a comment is not read.
 */
export function findRawFontFamilies(source: string, kind: 'css' | 'script'): ClassHit[] {
  const hits: { index: number; className: string }[] = [];
  const written = (property: string, value: string) =>
    `${property}: ${value.trim().replace(/\s+/g, ' ')}`;
  if (kind === 'css') {
    const declarations = declarationsIn(source);
    const familyVariables = new Set(
      declarations
        .filter(({ property }) => property === 'font-family' || property === 'font')
        .flatMap(({ value }) => Array.from(value.matchAll(/var\(\s*(--[\w-]+)/g), (m) => m[1])),
    );
    for (const { property, value, index } of declarations) {
      if (property === 'font-family' || property === 'font') {
        if (!allowsFont(property, value)) hits.push({ index, className: written(property, value) });
      } else if (property.startsWith('--') && !ALLOWED_FONT_FAMILY.test(value.trim())) {
        const holdsFamily =
          GENERIC_FAMILY.test(withoutCssStrings(value)) || familyVariables.has(property);
        if (holdsFamily) hits.push({ index, className: written(property, value) });
      }
    }
  } else {
    const code = withoutComments(source, 'script');
    for (const match of code.matchAll(FONT_KEY)) {
      const property = match[1] === 'font' ? 'font' : 'font-family';
      if (!allowsFont(property, match[3] ?? '')) {
        hits.push({ index: match.index, className: match[0] });
      }
    }
    for (const match of code.matchAll(CUSTOM_PROPERTY_KEY)) {
      if (GENERIC_FAMILY.test(match[3] ?? ''))
        hits.push({ index: match.index, className: match[0] });
    }
  }
  return hits
    .sort((a, b) => a.index - b.index)
    .map(({ index, className }) => ({
      ...positionOf(source, index),
      className,
      fix: RAW_FONT_FIX,
    }));
}

/** The custom properties the layer declares: primitives in primitives.css, roles in semantic.css. */
export type TokenNames = { primitives: ReadonlySet<string>; roles: ReadonlySet<string> };

const TOKENS_DIRECTORY = 'src/shared/design-system/tokens';

/** The names, without their leading `--`, that each token file declares. */
export function tokenNamesFrom(primitivesCss: string, semanticCss: string): TokenNames {
  const declared = (css: string) =>
    new Set(
      Array.from(
        withoutComments(css, 'css').matchAll(/(?<![\w-])--([\w-]+)\s*:/g),
        (match) => match[1] ?? '',
      ),
    );
  return { primitives: declared(primitivesCss), roles: declared(semanticCss) };
}

/** The token names, read from the layer's files under `webRoot`, the app's root. */
export function readTokenNames(webRoot: string): TokenNames {
  const read = (file: string) => readFileSync(join(webRoot, TOKENS_DIRECTORY, file), 'utf8');
  return tokenNamesFrom(read('primitives.css'), read('semantic.css'));
}

const VARIABLE_REFERENCE = /var\(\s*--([\w-]+)/g;
const CUSTOM_PROPERTY_WRITE = /(?:(['"])--([\w-]+)\1\s*:|setProperty\(\s*(['"\x60])--([\w-]+)\3)/g;

/**
 * Every role or primitive redefined, and every primitive referenced, in `source`, with its place:
 * a custom-property declaration or a var() in a stylesheet, or a custom-property key, a setProperty
 * call, or a var() in script. A role is referenced freely; it is defined only in the layer.
 */
export function findTokenOverrides(
  source: string,
  kind: 'css' | 'script',
  names: TokenNames,
): ClassHit[] {
  const isToken = (name: string) => names.primitives.has(name) || names.roles.has(name);
  const hits: { index: number; className: string }[] = [];
  const references = (text: string, offset: number) => {
    for (const match of text.matchAll(VARIABLE_REFERENCE)) {
      const name = match[1] ?? '';
      if (names.primitives.has(name)) {
        hits.push({ index: offset + match.index, className: `var(--${name})` });
      }
    }
  };
  if (kind === 'css') {
    for (const { property, value, index, valueIndex } of declarationsIn(source)) {
      if (property.startsWith('--') && isToken(property.slice(2))) {
        hits.push({ index, className: property });
      }
      references(value, valueIndex);
    }
  } else {
    const code = withoutComments(source, 'script');
    for (const match of code.matchAll(CUSTOM_PROPERTY_WRITE)) {
      const name = match[2] ?? match[4] ?? '';
      if (!isToken(name)) continue;
      hits.push({ index: match.index + match[0].indexOf('--'), className: `--${name}` });
    }
    references(code, 0);
  }
  return hits
    .sort((a, b) => a.index - b.index)
    .map(({ index, className }) => ({
      ...positionOf(source, index),
      className,
      fix: TOKEN_OVERRIDE_FIX,
    }));
}

function main() {
  const webRoot = join(import.meta.dirname, '..');
  const tokenNames = readTokenNames(webRoot);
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
    if (!valueRulesApplyTo(file)) continue;
    for (const hit of [
      ...findArbitraryValueClasses(source, kind),
      ...findRawColours(source, kind),
      ...findRawFontFamilies(source, kind),
      ...findTokenOverrides(source, kind, tokenNames),
    ]) {
      report(file, hit, hit.fix);
    }
  }

  if (hits > 0) {
    console.error(
      `\n${String(hits)} physical direction(s), arbitrary value(s), raw colour(s), raw font family(ies), or role(s) or primitive(s) used outside the layer. Use logical properties and semantic tokens only, so every screen works in RTL and LTR and every value comes from the design-system layer (docs/frontend/architecture.md §8).`,
    );
    process.exitCode = 1;
  } else {
    console.log(
      `No physical direction classes or properties in ${String(files.length)} files, and no arbitrary values, raw colours, raw font families, redefined roles or used primitives outside ${DESIGN_SYSTEM_LAYER} and tests.`,
    );
  }
}

if (import.meta.main) {
  main();
}
