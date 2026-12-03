import { describe, expect, it } from 'vitest';
import { findPhysicalClasses, findPhysicalProperties, logicalFormOf } from './checkClasses.ts';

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

// Named spacing utilities, physical CSS properties, and inline style keys used to pass (review finding
// M-8).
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
