import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import {
  ARBITRARY_VALUE_FIX,
  NAMED_COLOURS,
  RAW_COLOUR_FIX,
  RAW_FONT_FIX,
  TOKEN_OVERRIDE_FIX,
  findArbitraryValueClasses,
  findPhysicalClasses,
  findPhysicalProperties,
  findRawColours,
  findRawFontFamilies,
  findTokenOverrides,
  isInDesignSystemLayer,
  logicalFormOf,
  readTokenNames,
  tokenNamesFrom,
  valueRulesApplyTo,
} from './checkClasses.ts';

const classesIn = (source: string) => findPhysicalClasses(source).map((hit) => hit.className);

describe('findPhysicalClasses', () => {
  it.each([
    'ml-2',
    'mr-auto',
    'pl-4',
    'pr-0.5',
    '-ml-px',
    'left-0',
    'right-1/2',
    '-left-[3px]',
    'right-(--offset)',
    'text-left',
    'text-right',
    'border-l',
    'border-r-2',
    'rounded-l-lg',
    'rounded-tr-md',
    'scroll-ml-2',
    'float-right',
    'clear-left',
  ])('flags %s', (className) => {
    expect(classesIn(`<div className="flex ${className} gap-2" />`)).toEqual([className]);
  });

  it.each([
    ['md:ml-2', 'ml-2'],
    ['hover:text-right', 'text-right'],
    ['rtl:-left-1', '-left-1'],
    ['!pl-2', 'pl-2'],
    ['pr-4!', 'pr-4!'],
  ])('flags a physical class behind a modifier: %s', (written, className) => {
    expect(classesIn(`cn('${written}')`)).toEqual([className]);
  });

  it('flags a physical class in a CSS @apply', () => {
    expect(classesIn('.x { @apply ms-2 mr-2; }')).toEqual(['mr-2']);
  });

  it.each([
    'ms-2',
    'me-auto',
    'ps-4',
    'pe-0.5',
    'start-0',
    'end-1/2',
    'text-start',
    'text-end',
    'border-s',
    'border-e-2',
    'rounded-s-lg',
    'rounded-se-md',
    'scroll-ms-2',
    'float-start',
    'clear-end',
    'mx-auto',
    'px-4',
    'inset-x-0',
    'border',
    'rounded-lg',
    'rounded-t-md',
  ])('does not flag the logical or symmetric class %s', (className) => {
    expect(classesIn(`<div className="${className}" />`)).toEqual([]);
  });

  it.each(['origin-top-left', 'bg-left', 'translate-x-2'])(
    'does not flag %s, which has no logical form',
    (className) => {
      expect(classesIn(`<div className="${className}" />`)).toEqual([]);
    },
  );

  it.each(['html-parser', 'copyright-notice', 'margin-left: 0;', "import x from './left-1';"])(
    'does not flag text that is not a class: %s',
    (source) => {
      expect(classesIn(source)).toEqual([]);
    },
  );

  it('reports the line and column of each hit', () => {
    expect(findPhysicalClasses("const a = 'ps-2';\nconst b = 'mt-1 ml-2';")).toEqual([
      { line: 2, column: 17, className: 'ml-2', fix: 'ms-2' },
    ]);
  });
});

describe('logicalFormOf', () => {
  it.each([
    ['ml-2', 'ms-2'],
    ['mr-auto', 'me-auto'],
    ['pl-4', 'ps-4'],
    ['pr-0.5', 'pe-0.5'],
    ['-ml-px', '-ms-px'],
    ['scroll-mr-2', 'scroll-me-2'],
    ['left-0', 'start-0'],
    ['-right-[3px]', '-end-[3px]'],
    ['text-left', 'text-start'],
    ['text-right', 'text-end'],
    ['float-right', 'float-end'],
    ['clear-left', 'clear-start'],
    ['border-l', 'border-s'],
    ['border-r-2', 'border-e-2'],
    ['rounded-l-lg', 'rounded-s-lg'],
    ['rounded-r', 'rounded-e'],
    ['rounded-tl-md', 'rounded-ss-md'],
    ['rounded-tr-md', 'rounded-se-md'],
    ['rounded-bl', 'rounded-es'],
    ['rounded-br-xl', 'rounded-ee-xl'],
    ['pr-4!', 'pe-4!'],
  ])('writes %s as %s', (physical, logical) => {
    expect(logicalFormOf(physical)).toBe(logical);
  });
});

// Named spacing utilities, physical CSS properties, and inline style keys used to pass.
describe('named spacing utilities', () => {
  it.each([
    ['ml-sm', 'ms-sm'],
    ['pl-gutter', 'ps-gutter'],
    ['-mr-lg', '-me-lg'],
    ['scroll-pl-safe', 'scroll-ps-safe'],
  ])('flags %s, whose logical form is %s', (className, fix) => {
    expect(findPhysicalClasses(`<div className="${className}" />`)).toEqual([
      { line: 1, column: 17, className, fix },
    ]);
  });
});

const propertiesIn = (source: string, kind: 'css' | 'script') =>
  findPhysicalProperties(source, kind).map((hit) => `${hit.className} → ${hit.fix}`);

describe('findPhysicalProperties, in CSS', () => {
  it.each([
    ['margin-left: 4px;', 'margin-left → margin-inline-start'],
    ['padding-right: 0;', 'padding-right → padding-inline-end'],
    ['scroll-margin-left: 1rem;', 'scroll-margin-left → scroll-margin-inline-start'],
    ['border-left: 1px solid;', 'border-left → border-inline-start'],
    ['border-right-width: 2px;', 'border-right-width → border-inline-end-width'],
    ['border-top-left-radius: 4px;', 'border-top-left-radius → border-start-start-radius'],
    ['border-bottom-right-radius: 4px;', 'border-bottom-right-radius → border-end-end-radius'],
    ['left: 0;', 'left → inset-inline-start'],
    ['right: 0;', 'right → inset-inline-end'],
    ['text-align: left;', 'text-align: left → text-align: start'],
    ['float: right;', 'float: right → float: inline-end'],
    ['clear: left;', 'clear: left → clear: inline-start'],
  ])('flags %s', (declaration, expected) => {
    expect(propertiesIn(`.a {\n  ${declaration}\n}`, 'css')).toEqual([expected]);
  });

  it.each([
    'margin-inline-start: 4px;',
    'inset-inline-end: 0;',
    'text-align: start;',
    'float: inline-start;',
    'margin: 0 auto;',
    'translate: 4px 0;',
    '.left-panel { color: red; }',
    'background-position: left;',
  ])('does not flag %s', (source) => {
    expect(propertiesIn(source, 'css')).toEqual([]);
  });

  it('reports the line and column', () => {
    expect(findPhysicalProperties('.a {\n  color: red;\n  margin-left: 0;\n}', 'css')).toEqual([
      { line: 3, column: 3, className: 'margin-left', fix: 'margin-inline-start' },
    ]);
  });
});

describe('findPhysicalProperties, in inline styles', () => {
  it.each([
    ['style={{ marginLeft: 4 }}', 'marginLeft → marginInlineStart'],
    ['style={{ paddingRight: 2 }}', 'paddingRight → paddingInlineEnd'],
    ['const s = { borderLeftWidth: 1 };', 'borderLeftWidth → borderInlineStartWidth'],
    ['{ borderTopRightRadius: 4 }', 'borderTopRightRadius → borderStartEndRadius'],
    ["{ textAlign: 'right' }", "textAlign: 'right' → textAlign: 'end'"],
    ['{ float: "left" }', 'float: "left" → float: "inline-start"'],
  ])('flags %s', (source, expected) => {
    expect(propertiesIn(source, 'script')).toEqual([expected]);
  });

  it.each([
    'style={{ marginInlineStart: 4 }}',
    "{ textAlign: 'start' }",
    'const margin = { left: 0, right: 1 };',
    'element.scrollLeft = 0;',
  ])('does not flag %s', (source) => {
    expect(propertiesIn(source, 'script')).toEqual([]);
  });
});

const arbitraryIn = (source: string) =>
  findArbitraryValueClasses(source).map((hit) => hit.className);

describe('findArbitraryValueClasses', () => {
  it.each([
    'text-[13px]',
    'bg-[#fff]',
    'bg-(--card)',
    'w-[calc(100%-2rem)]',
    'grid-cols-[1fr_2fr]',
    '-mt-[3px]',
    'bg-card/[.5]',
    'bg-card/(--alpha)',
    'text-muted-foreground/[.7]',
    'shadow/[.5]',
    '[mask-type:alpha]',
    '[--gap:4px]',
  ])('flags %s', (className) => {
    expect(arbitraryIn(`<div className="flex ${className} gap-2" />`)).toEqual([className]);
  });

  it.each([
    'md:p-[7px]',
    'hover:bg-[#fff]',
    'data-[state=open]:w-[3px]',
    '!p-[3px]',
    'dark:[color:red]',
  ])('flags an arbitrary value after its variants: %s', (className) => {
    expect(arbitraryIn(`cn('${className}')`)).toEqual([className]);
  });

  it('flags an arbitrary value in a CSS @apply', () => {
    expect(arbitraryIn('.x { @apply p-2 text-[13px]; }')).toEqual(['text-[13px]']);
  });

  it.each([
    'bg-card',
    'text-body',
    'p-4',
    'w-1/2',
    'bg-card/50',
    'data-[state=open]:bg-muted',
    'aria-[sort=ascending]:text-foreground',
    'group-data-[collapsed=true]:hidden',
    '[&>svg]:size-4',
  ])('does not flag %s, whose value is a token or whose brackets are a variant', (className) => {
    expect(arbitraryIn(`<div className="${className}" />`)).toEqual([]);
  });

  it.each([
    'const first = items[0];',
    "const value = record['key'];",
    'const options = { key: value };',
    'type Index = { [key: string]: number };',
    'const gap = width - [offset];',
    "const url = 'https://example.test/a-(b)';",
    '[data-theme="dark"] a:not([href]) { color: inherit; }',
    '// write text-[13px] as text-body',
    "const p = 'projects/[slug]';",
    'const n = total/(count+1);',
  ])('does not flag code that is not a class: %s', (source) => {
    expect(arbitraryIn(source)).toEqual([]);
  });

  it('reports the line, the column, and the fix of each hit', () => {
    expect(findArbitraryValueClasses("const a = 'p-2';\nconst b = 'mt-1 w-[3px]';")).toEqual([
      { line: 2, column: 17, className: 'w-[3px]', fix: ARBITRARY_VALUE_FIX },
    ]);
  });

  it('names a token utility and the tokens document in its fix', () => {
    expect(ARBITRARY_VALUE_FIX).toContain('bg-card');
    expect(ARBITRARY_VALUE_FIX).toContain('docs/frontend/design-system/tokens.md');
  });
});

const coloursIn = (source: string, kind: 'css' | 'script') =>
  findRawColours(source, kind).map((hit) => hit.className);

describe('findRawColours, in CSS', () => {
  it.each([
    ['color: #1a1f25;', '#1a1f25'],
    ['color: #fff;', '#fff'],
    ['color: #ffff;', '#ffff'],
    ['color: #11223344;', '#11223344'],
    ['background: rgb(0 0 0 / 50%);', 'rgb(0 0 0 / 50%)'],
    ['background: rgba(0, 0, 0, 0.5);', 'rgba(0, 0, 0, 0.5)'],
    ['color: hsl(210 20% 20%);', 'hsl(210 20% 20%)'],
    ['color: hsla(210, 20%, 20%, 1);', 'hsla(210, 20%, 20%, 1)'],
    ['color: hwb(0 0% 0%);', 'hwb(0 0% 0%)'],
    ['color: lab(50% 40 59);', 'lab(50% 40 59)'],
    ['color: lch(50% 40 59);', 'lch(50% 40 59)'],
    ['color: oklab(0.5 0.1 0.1);', 'oklab(0.5 0.1 0.1)'],
    ['color: oklch(0.5 0.1 200);', 'oklch(0.5 0.1 200)'],
    ['color: color(display-p3 1 0 0);', 'color(display-p3 1 0 0)'],
    [
      'color: color-mix(in oklch, var(--card), rgb(0 0 0));',
      'color-mix(in oklch, var(--card), rgb(0 0 0))',
    ],
    ['border: 1px solid #000;', '#000'],
    ['--brand: #0af;', '#0af'],
    ['box-shadow: 0 1px var(--shadow, #000)', '#000'],
  ])('flags %s', (declaration, colour) => {
    expect(coloursIn(`.a {\n  ${declaration}\n}`, 'css')).toEqual([colour]);
  });

  it.each([
    '.a { color: var(--foreground); }',
    '.a { background: transparent; color: currentColor; }',
    '#add { color: inherit; }',
    '#fab:hover, a:not(#bad) { color: var(--muted); }',
    '.a { mask: url(#add); }',
    '.a { color: var(--foreground); } /* was #1a1f25, then rgb(0 0 0) */',
    '@media (min-width: 40rem) { .a { gap: 1rem; } }',
    '.x { @apply hover:bg-muted; }',
  ])('does not flag %s', (source) => {
    expect(coloursIn(source, 'css')).toEqual([]);
  });

  it('reports the line, the column, and the fix of each hit', () => {
    expect(findRawColours('.a {\n  gap: 0;\n  color: rgb(0 0 0);\n}', 'css')).toEqual([
      { line: 3, column: 10, className: 'rgb(0 0 0)', fix: RAW_COLOUR_FIX },
    ]);
  });

  it('reads a declaration that spans lines', () => {
    expect(
      findRawColours('.a {\n  background:\n    linear-gradient(#fff, red);\n}', 'css'),
    ).toEqual([
      { line: 3, column: 21, className: '#fff', fix: RAW_COLOUR_FIX },
      { line: 3, column: 27, className: 'red', fix: RAW_COLOUR_FIX },
    ]);
  });

  it('names a semantic colour role in its fix', () => {
    expect(RAW_COLOUR_FIX).toContain('text-foreground');
    expect(RAW_COLOUR_FIX).toContain('bg-muted');
  });
});

describe('findRawColours, in inline styles', () => {
  it.each([
    ["style={{ color: '#fff' }}", '#fff'],
    ['style={{ backgroundColor: "#1a1f25" }}', '#1a1f25'],
    ['const s = { borderColor: `rgb(0 0 0 / 50%)` };', 'rgb(0 0 0 / 50%)'],
    ["{ fill: 'oklch(0.5 0.1 200)' }", 'oklch(0.5 0.1 200)'],
  ])('flags %s', (source, colour) => {
    expect(coloursIn(source, 'script')).toEqual([colour]);
  });

  it.each([
    "style={{ color: 'var(--foreground)' }}",
    "style={{ border: '1px solid #000' }}",
    "const id = '#fff';",
    "navigate('#add');",
    "{ href: '#main' }",
    "// style={{ color: '#fff' }}",
    "/* { color: 'rgb(0 0 0)' } */",
    "const url = 'https://example.test/'; // { color: '#fff' }",
  ])('does not flag %s', (source) => {
    expect(coloursIn(source, 'script')).toEqual([]);
  });

  it('reports the line, the column, and the fix of each hit', () => {
    expect(findRawColours("const a = 1;\n<p style={{ color: '#ffffff' }} />", 'script')).toEqual([
      { line: 2, column: 21, className: '#ffffff', fix: RAW_COLOUR_FIX },
    ]);
  });
});

const fontsIn = (source: string, kind: 'css' | 'script') =>
  findRawFontFamilies(source, kind).map((hit) => hit.className);

describe('findRawFontFamilies', () => {
  it.each([
    ['.a { font-family: Arial; }', 'font-family: Arial'],
    ['.a {\n  font-family: "Inter", sans-serif;\n}', 'font-family: "Inter", sans-serif'],
  ])('flags %s in CSS', (source, expected) => {
    expect(fontsIn(source, 'css')).toEqual([expected]);
  });

  it.each([
    ["style={{ fontFamily: 'serif' }}", "fontFamily: 'serif'"],
    ['{ fontFamily: "Arial, sans-serif" }', 'fontFamily: "Arial, sans-serif"'],
  ])('flags %s in an inline style', (source, expected) => {
    expect(fontsIn(source, 'script')).toEqual([expected]);
  });

  it.each([
    '.a { font-family: var(--font-sans); }',
    '.a { font-family: inherit; }',
    '.a { font-weight: 600; }',
    '/* font-family: Arial; */',
  ])('does not flag %s in CSS', (source) => {
    expect(fontsIn(source, 'css')).toEqual([]);
  });

  it.each([
    "style={{ fontFamily: 'var(--font-sans)' }}",
    'style={{ fontFamily: stack }}',
    "// style={{ fontFamily: 'serif' }}",
  ])('does not flag %s in script', (source) => {
    expect(fontsIn(source, 'script')).toEqual([]);
  });

  it('reports the line, the column, and the fix of each hit', () => {
    expect(findRawFontFamilies('.a {\n  font-family: Arial;\n}', 'css')).toEqual([
      { line: 2, column: 3, className: 'font-family: Arial', fix: RAW_FONT_FIX },
    ]);
  });

  it('names the typography document in its fix', () => {
    expect(RAW_FONT_FIX).toContain('docs/frontend/design-system/typography.md');
  });
});

// Named colours, colour functions in any letter case, and a colour as any whole string used to pass.
describe('NAMED_COLOURS', () => {
  it('holds the 148 named colours of CSS Color 4, without the keywords that are allowed', () => {
    expect(NAMED_COLOURS.size).toBe(148);
    for (const name of ['red', 'rebeccapurple', 'lightgoldenrodyellow', 'grey', 'gray']) {
      expect(NAMED_COLOURS.has(name)).toBe(true);
    }
    for (const keyword of ['transparent', 'currentcolor', 'inherit']) {
      expect(NAMED_COLOURS.has(keyword)).toBe(false);
    }
  });
});

describe('findRawColours, named colours and letter case in CSS', () => {
  it.each([
    ['.a { color: red; }', ['red']],
    ['.a { color: RebeccaPurple; }', ['RebeccaPurple']],
    ['.a { border: 1px solid Black; }', ['Black']],
    ['.a { background-image: linear-gradient(red, blue); }', ['red', 'blue']],
    ['.a { background: radial-gradient(circle, white 10%, #000); }', ['white', '#000']],
    ['.a { background: conic-gradient(from 90deg, gold, rgb(0 0 0)); }', ['gold', 'rgb(0 0 0)']],
    ['.a { background: repeating-linear-gradient(navy 0 2px, transparent 2px 4px); }', ['navy']],
    ['.a { color: RGB(0 0 0); }', ['RGB(0 0 0)']],
    ['.a { color: Hsl(0 0% 0%); }', ['Hsl(0 0% 0%)']],
    ['.a { color: OKLCH(0.5 0.1 200); }', ['OKLCH(0.5 0.1 200)']],
    ['.a { --c: red; color: var(--c); }', ['red']],
    ['.a { box-shadow: 0 1px 2px black !important; }', ['black']],
    ['.a { color: color-mix(in oklab, red, blue); }', ['color-mix(in oklab, red, blue)']],
  ])('flags %s', (source, colours) => {
    expect(coloursIn(source, 'css')).toEqual(colours);
  });

  it.each([
    '.a { color: var(--muted-foreground); }',
    '.red-500 { color: inherit; }',
    '.bordered { border: 1px solid transparent; }',
    '.a { color: currentColor; fill: currentcolor; }',
    ".a { content: 'red'; }",
    '.a { mask: url(red.svg); }',
    '.a { transition: color 150ms; white-space: nowrap; }',
    '.a { inline-size: calc(tan(45deg) * 1rem); }',
    '.a { animation-name: tan; grid-area: red; }',
    '.a { color: var(--red); }',
    '.white { gap: 0; }',
  ])('does not flag %s', (source) => {
    expect(coloursIn(source, 'css')).toEqual([]);
  });
});

describe('findRawColours, any whole string in script', () => {
  it.each([
    ["<p style={{ color: 'red' }} />", ['red']],
    ["{ backgroundColor: 'rebeccapurple' }", ['rebeccapurple']],
    ['<path fill="#ff0000" stroke="#00FF00" />', ['#ff0000', '#00FF00']],
    ['<Icon color="#fff" />', ['#fff']],
    ["const brand = '#ff0000'; <p style={{ color: brand }} />", ['#ff0000']],
    ["<p style={{ color: 'RGB(0 0 0)' }} />", ['RGB(0 0 0)']],
    ["<svg fill={'White'} />", ['White']],
    ['const shade = `Hsl(0 0% 0%)`;', ['Hsl(0 0% 0%)']],
    ["const colours = ['navy', 'gold'];", ['navy', 'gold']],
  ])('flags %s', (source, colours) => {
    expect(coloursIn(source, 'script')).toEqual(colours);
  });

  it.each([
    "const label = 'Red alert';",
    "t('colour.red');",
    "cn('text-red-500');",
    "const kind = 'bordered';",
    '<a href="#add">Add</a>',
    "{ to: '#bad' }",
    "document.querySelector('#fab');",
    'const grey = value;',
    '<p title="It\'s red" />',
  ])('does not flag %s', (source) => {
    expect(coloursIn(source, 'script')).toEqual([]);
  });

  it('reports the place of a JSX attribute colour', () => {
    expect(findRawColours('<svg>\n  <path fill="#ff0000" />\n</svg>', 'script')).toEqual([
      { line: 2, column: 15, className: '#ff0000', fix: RAW_COLOUR_FIX },
    ]);
  });
});

// The font shorthand and a custom property holding a family used to pass.
describe('findRawFontFamilies, the font shorthand and custom properties', () => {
  it.each([
    ['.a { font: 15px serif; }', ['font: 15px serif']],
    ['.a { font: 600 1rem/1.5 "Inter", sans-serif; }', ['font: 600 1rem/1.5 "Inter", sans-serif']],
    ['.a { font: caption; }', ['font: caption']],
    ['.a { --f: serif; font-family: var(--f); }', ['--f: serif']],
    ['.a { --f: Arial; font-family: var(--f); }', ['--f: Arial']],
    ['.a { --f: Arial; font: 1rem var(--f); }', ['--f: Arial']],
    ['.a { --stack: "Inter", sans-serif; }', ['--stack: "Inter", sans-serif']],
  ])('flags %s in CSS', (source, expected) => {
    expect(fontsIn(source, 'css')).toEqual(expected);
  });

  it.each([
    ["<p style={{ font: '15px serif' }} />", ["font: '15px serif'"]],
    ["<p style={{ '--f': 'monospace' }} />", ["'--f': 'monospace'"]],
  ])('flags %s in script', (source, expected) => {
    expect(fontsIn(source, 'script')).toEqual(expected);
  });

  it.each([
    '.a { font: inherit; }',
    '.a { font: revert-layer; }',
    '.a { font: var(--text-body); }',
    '.a { font: 600 1rem/1.5 var(--font-en); }',
    '.a { --gap: 1rem; font-family: var(--font-en); }',
    '.a { --f: var(--font-en); font-family: var(--f); }',
    '.a { --f: inherit; font-family: var(--f); }',
    '.a { --serif-ratio: 2; }',
  ])('does not flag %s in CSS', (source) => {
    expect(fontsIn(source, 'css')).toEqual([]);
  });

  it.each([
    "<p style={{ font: 'inherit' }} />",
    "<p style={{ font: 'var(--text-body)' }} />",
    "<p style={{ '--gap': '1rem' }} />",
  ])('does not flag %s in script', (source) => {
    expect(fontsIn(source, 'script')).toEqual([]);
  });
});

// A role redefined, or a primitive used, outside the layer used to pass.
const TOKEN_NAMES = {
  primitives: new Set(['neutral-300', 'neutral-600', 'brand-500', 'white']),
  roles: new Set(['background', 'card', 'muted-foreground']),
};
const overridesIn = (source: string, kind: 'css' | 'script') =>
  findTokenOverrides(source, kind, TOKEN_NAMES).map((hit) => hit.className);

describe('findTokenOverrides', () => {
  it.each([
    [
      "[data-theme='dark'] { --muted-foreground: var(--neutral-600); }",
      ['--muted-foreground', 'var(--neutral-600)'],
    ],
    ['.x { color: var(--neutral-300); }', ['var(--neutral-300)']],
    ['.x { --brand-500: #000; }', ['--brand-500']],
    ['.x { background: color-mix(in oklab, var(--card), var(--white) 10%); }', ['var(--white)']],
  ])('flags %s in CSS', (source, expected) => {
    expect(overridesIn(source, 'css')).toEqual(expected);
  });

  it.each([
    ["<p style={{ color: 'var(--brand-500)' }} />", ['var(--brand-500)']],
    [
      "<p style={{ '--muted-foreground': 'var(--neutral-300)' }} />",
      ['--muted-foreground', 'var(--neutral-300)'],
    ],
    ['const s = { "--card": value };', ['--card']],
    ["element.style.setProperty('--background', value);", ['--background']],
  ])('flags %s in script', (source, expected) => {
    expect(overridesIn(source, 'script')).toEqual(expected);
  });

  it.each([
    '.x { color: var(--muted-foreground); }',
    '.x { --gap: 1rem; color: var(--card); }',
    '.x { color: var(--neutral-3000); --card-x: 0; }',
    '/* --card: var(--white); */',
  ])('does not flag %s in CSS', (source) => {
    expect(overridesIn(source, 'css')).toEqual([]);
  });

  it.each([
    "<p style={{ color: 'var(--muted-foreground)' }} />",
    "<p style={{ '--gap': '1rem' }} />",
    "const card = { background: 'none' };",
    "// style={{ '--card': 'var(--white)' }}",
  ])('does not flag %s in script', (source) => {
    expect(overridesIn(source, 'script')).toEqual([]);
  });

  it('reports the line, the column, and the fix of each hit', () => {
    expect(findTokenOverrides('.x {\n  color: var(--neutral-300);\n}', 'css', TOKEN_NAMES)).toEqual(
      [{ line: 2, column: 10, className: 'var(--neutral-300)', fix: TOKEN_OVERRIDE_FIX }],
    );
  });

  it("names a role's utility and the tokens document in its fix", () => {
    expect(TOKEN_OVERRIDE_FIX).toContain('text-muted-foreground');
    expect(TOKEN_OVERRIDE_FIX).toContain('docs/frontend/design-system/tokens.md');
  });
});

describe('tokenNamesFrom and readTokenNames', () => {
  it('reads the primitives and the roles from the custom properties each file declares', () => {
    const names = tokenNamesFrom(
      ':root {\n  --neutral-50: #fff; /* --not-this: 0; */\n  --z-modal: 300;\n}',
      "[data-theme='light'] {\n  color-scheme: light;\n  --card: var(--neutral-50);\n}",
    );
    expect([...names.primitives]).toEqual(['neutral-50', 'z-modal']);
    expect([...names.roles]).toEqual(['card']);
  });

  it('reads the real token files', () => {
    const names = readTokenNames(join(import.meta.dirname, '..'));
    expect(names.primitives.has('neutral-600')).toBe(true);
    expect(names.primitives.has('muted-foreground')).toBe(false);
    expect(names.roles.has('muted-foreground')).toBe(true);
    expect(names.roles.has('elevation-raised')).toBe(true);
  });
});

// Style assertions in tests were read as raw values.
describe('valueRulesApplyTo', () => {
  it.each(['src/pages/site/Probe.tsx', 'src/shared/localisation/format.ts', 'src/app/x.css'])(
    'applies the value rules to %s',
    (file) => {
      expect(valueRulesApplyTo(file)).toBe(true);
    },
  );

  it.each([
    'src/pages/site/PlaceholderPage.component.test.tsx',
    'src/shared/copy/catalogues.unit.test.ts',
    'src/shared/design-system/tokens/semantic.css',
  ])('does not apply the value rules to %s', (file) => {
    expect(valueRulesApplyTo(file)).toBe(false);
  });
});

describe('isInDesignSystemLayer', () => {
  it.each(['src/shared/design-system/tokens/theme.css', 'src/shared/design-system/Probe.tsx'])(
    'places %s in the layer',
    (file) => {
      expect(isInDesignSystemLayer(file)).toBe(true);
    },
  );

  it.each([
    'src/pages/site/Probe.tsx',
    'src/shared/localisation/format.ts',
    'src/shared/design-systems/x.css',
  ])('places %s outside the layer', (file) => {
    expect(isInDesignSystemLayer(file)).toBe(false);
  });
});
