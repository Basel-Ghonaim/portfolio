import { describe, expect, it } from 'vitest';
import primitivesCss from './primitives.css?raw';
import tailwindCss from './tailwind.css?raw';

// Reduced motion (docs/frontend/design-system/tokens.md): under prefers-reduced-motion: reduce, the
// duration tokens are zero, so every transition bound to them stops, and a guard in the base layer
// stops what the tokens do not reach (keyframe animations, a transition given its own duration or
// delay, and smooth scrolling).

const REDUCED_MOTION = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/g;

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** The body of the block whose opening brace ends at `open`, nested blocks included. */
function blockFrom(css: string, open: number): string {
  let depth = 1;
  for (let index = open; index < css.length; index += 1) {
    depth += css[index] === '{' ? 1 : css[index] === '}' ? -1 : 0;
    if (depth === 0) {
      return css.slice(open, index);
    }
  }
  throw new Error('An unclosed block');
}

/** The body of every reduced-motion block in the stylesheet. */
const reducedMotionBlocks = (css: string): string[] =>
  Array.from(withoutComments(css).matchAll(REDUCED_MOTION), (match) =>
    blockFrom(match.input, match.index + match[0].length),
  );

/** The declarations of the rule with this exact selector, directly inside the block. */
function declarations(block: string, selector: string): Map<string, string> {
  const rule = Array.from(block.matchAll(/([^{}]+)\{([^{}]*)\}/g)).find(
    ([, ruleSelector]) => ruleSelector?.replace(/\s+/g, ' ').trim() === selector,
  );
  return new Map(
    Array.from(
      (rule?.[2] ?? '').matchAll(/([\w-]+)\s*:\s*([^;]+);/g),
      ([, name = '', value = '']) => [name, value.replace(/\s+/g, ' ').trim()],
    ),
  );
}

describe('reduced motion', () => {
  const durations = Array.from(
    withoutComments(primitivesCss).matchAll(/--(duration-[\w-]+)\s*:/g),
    ([, name = '']) => name,
  );

  it('has duration tokens to turn off', () => {
    expect(durations.length).toBeGreaterThan(0);
  });

  it('sets every duration token to 0ms under reduced motion', () => {
    const reduced = new Map(
      reducedMotionBlocks(primitivesCss).flatMap((block) => [
        ...declarations(block, ':root').entries(),
      ]),
    );
    const notZero = [...new Set(durations)].filter((name) => reduced.get(`--${name}`) !== '0ms');
    expect(notZero).toEqual([]);
  });

  it('binds the transition utilities to the duration and easing tokens', () => {
    const css = withoutComments(tailwindCss);
    expect(css).toMatch(/--default-transition-duration:\s*var\(--duration-short\);/);
    expect(css).toMatch(/--default-transition-timing-function:\s*var\(--easing-standard\);/);
  });

  it('guards animations, transitions, and smooth scrolling in the base layer', () => {
    const guard = reducedMotionBlocks(tailwindCss).map((block) =>
      declarations(block, '*, ::before, ::after'),
    );
    expect(guard.map((rule) => Object.fromEntries(rule))).toContainEqual({
      'animation-duration': '0.01ms !important',
      'animation-iteration-count': '1 !important',
      'transition-duration': '0.01ms !important',
      'transition-delay': '0s !important',
      'scroll-behavior': 'auto !important',
    });
  });

  it('keeps the guard in the base layer', () => {
    const css = withoutComments(tailwindCss);
    const base = /@layer\s+base\s*\{/.exec(css);
    expect(base).not.toBeNull();
    const layer = blockFrom(css, (base?.index ?? 0) + (base?.[0].length ?? 0));
    expect(reducedMotionBlocks(layer)).toHaveLength(1);
  });
});
