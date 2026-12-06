import { describe, expect, it } from 'vitest';
import packageJson from '@fontsource/ibm-plex-sans-arabic/package.json?raw';
import unicodeJson from '@fontsource/ibm-plex-sans-arabic/unicode.json?raw';
import fontsCss from './fonts.css?raw';

// The font decisions (docs/frontend/design-system/typography.md), held on fonts.css: one family,
// self-hosted from its package, nine woff2 faces (weights 400, 500, 600 × subsets arabic, latin,
// latin-ext), each limited to its subset's characters and swapped in when it arrives.

const PACKAGE = '@fontsource/ibm-plex-sans-arabic';
const FAMILY = "'IBM Plex Sans Arabic'";
const WEIGHTS = ['400', '500', '600'];
const SUBSETS = ['arabic', 'latin', 'latin-ext'];
// The unicode ranges were copied from this major version; a major upgrade is a reviewed change.
const PACKAGE_MAJOR = 5;

const FILE = new RegExp(
  String.raw`^url\('${PACKAGE}/files/ibm-plex-sans-arabic-(${SUBSETS.join('|')})-(\d+)-normal\.woff2'\) format\('woff2'\)$`,
);

const stylesheetTokenFiles = import.meta.glob<string>('./*.css', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Every @font-face rule's descriptors, whitespace collapsed. */
const faces = Array.from(
  fontsCss.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@font-face\s*\{([^{}]*)\}/g),
  ([, body = '']) =>
    Object.fromEntries(
      Array.from(body.matchAll(/([\w-]+)\s*:\s*([^;]+);/g), ([, name = '', value = '']) => [
        name,
        value.replace(/\s+/g, ' ').trim(),
      ]),
    ) as Record<string, string | undefined>,
);

/** The subset and weight a face's one file is for, or undefined when its src is not one woff2. */
const fileOf = (face: Record<string, string | undefined>) => {
  const [, subset, weight] = FILE.exec(face.src ?? '') ?? [];
  return subset && weight ? { subset, weight } : undefined;
};

const unicodeRanges = JSON.parse(unicodeJson) as Record<string, string>;

describe('fonts.css', () => {
  it('declares exactly nine faces', () => {
    expect(faces).toHaveLength(9);
  });

  it('declares each weight and subset pair exactly once', () => {
    const pairs = faces.map(
      (face) => `${face['font-weight'] ?? '?'} ${fileOf(face)?.subset ?? '?'}`,
    );
    const expected = WEIGHTS.flatMap((weight) => SUBSETS.map((subset) => `${weight} ${subset}`));
    expect(pairs.sort()).toEqual(expected.sort());
  });

  it.each(faces.map((face, index) => ({ face, index })))(
    'face $index: one family, normal style, font-display swap',
    ({ face }) => {
      expect([face['font-family'], face['font-style'], face['font-display']]).toEqual([
        FAMILY,
        'normal',
        'swap',
      ]);
    },
  );

  it.each(faces.map((face, index) => ({ face, index })))(
    'face $index: its src is one woff2 file from the package, of its own weight',
    ({ face }) => {
      const file = fileOf(face);
      expect(file, `not one woff2 file from ${PACKAGE}: ${face.src ?? 'no src'}`).toBeDefined();
      expect(WEIGHTS).toContain(face['font-weight']);
      expect(file?.weight).toBe(face['font-weight']);
    },
  );

  it.each(faces.map((face, index) => ({ face, index })))(
    "face $index: its unicode-range is the package's own for its subset",
    ({ face }) => {
      const subset = fileOf(face)?.subset ?? '';
      const ranges = (value = '') => value.split(',').map((range) => range.trim());
      expect(ranges(face['unicode-range'])).toEqual(ranges(unicodeRanges[subset]));
    },
  );

  it('names no woff file, and no subset but the three', () => {
    expect(fontsCss).not.toMatch(/\.woff['")]/);
    expect(fontsCss).not.toMatch(/format\(\s*['"]woff['"]\s*\)/);
    expect(fontsCss).not.toMatch(/cyrillic/);
  });
});

describe('the font package', () => {
  it(`is version ${String(PACKAGE_MAJOR)}, the version the unicode ranges were copied from`, () => {
    const { version } = JSON.parse(packageJson) as { version: string };
    expect(Number(version.split('.')[0])).toBe(PACKAGE_MAJOR);
  });

  it("is loaded through fonts.css alone, never through the package's own stylesheets", () => {
    const importers = Object.entries(stylesheetTokenFiles)
      .filter(([, css]) => new RegExp(String.raw`@import\s+['"]${PACKAGE}`).test(css))
      .map(([path]) => path);
    expect(importers).toEqual([]);
    expect(stylesheetTokenFiles['./tailwind.css']).toMatch(/@import\s+'\.\/fonts\.css';/);
  });
});
