import { compile } from 'tailwindcss';
import tailwindIndexCss from 'tailwindcss/index.css?raw';
import { describe, expect, it } from 'vitest';
import componentsCss from './components.css?raw';
import fontsCss from './fonts.css?raw';
import primitivesCss from './primitives.css?raw';
import semanticCss from './semantic.css?raw';
import siteCss from './site.css?raw';
import tailwindCss from './tailwind.css?raw';
import typographyCss from './typography.css?raw';

// The utilities Tailwind offers are the tokens' and nothing else: the real stylesheet entry is compiled with the installed Tailwind, as the build compiles it,
// and each class is built on its own.

const STYLESHEETS: Record<string, string> = {
  tailwindcss: tailwindIndexCss,
  './fonts.css': fontsCss,
  './primitives.css': primitivesCss,
  './semantic.css': semanticCss,
  './components.css': componentsCss,
  './typography.css': typographyCss,
  './site.css': siteCss,
};

function compileEntry() {
  return compile(tailwindCss, {
    base: '/tokens',
    loadStylesheet: (id, base) => {
      const content = STYLESHEETS[id];
      if (content === undefined) {
        throw new Error(`tailwind.css imports ${id}, which this test does not load`);
      }
      return Promise.resolve({ path: `${base}/${id}`, base, content });
    },
  });
}

/** The CSS the class adds to the stylesheet, or '' when Tailwind makes no rule for it. */
async function addedBy(candidate: string): Promise<string> {
  const compiler = await compileEntry();
  const without = compiler.build([]);
  const withIt = compiler.build([candidate]);
  if (withIt === without) {
    return '';
  }
  const start = withIt.indexOf(`.${candidate} {`);
  return start === -1 ? withIt : withIt.slice(start, withIt.indexOf('}', start) + 1);
}

describe('the Tailwind theme', () => {
  // Tailwind's defaults that would bypass the tokens: a raw family, weight, line height, letter
  // spacing, easing, animation, blur, or shadow.
  it.each([
    // Font families: only the layer's stacks name a family.
    'font-sans',
    'font-serif',
    'font-mono',
    // Font weights: only 400, 500, and 600 are self-hosted, and the text styles carry their weight.
    'font-normal',
    'font-medium',
    'font-semibold',
    'font-bold',
    'font-black',
    // A text style is used whole, its line height and tracking included.
    'leading-tight',
    'tracking-wide',
    // Motion takes the motion tokens.
    'ease-in',
    'animate-bounce',
    'blur-md',
    'backdrop-blur-md',
    // Colours, text sizes, and shadows come from the tokens.
    'bg-blue-500',
    'text-sm',
    'shadow-md',
    'inset-shadow-sm',
    'drop-shadow-md',
    'text-shadow-lg',
  ])('makes no rule for %s', async (candidate) => {
    expect(await addedBy(candidate)).toBe('');
  });

  it.each([
    ['bg-card', 'background-color: var(--card)'],
    ['bg-main-action', 'background-color: var(--main-action)'],
    ['text-muted-foreground', 'color: var(--muted-foreground)'],
    ['border-input', 'border-color: var(--input)'],
    ['text-body', 'font-size: var(--type-body-size)'],
    ['text-heading-1', 'font-weight: var(--tw-font-weight, var(--type-heading-1-weight))'],
    ['rounded-md', 'border-radius: var(--radius-scale-md)'],
    ['shadow-raised', '--tw-shadow: var(--elevation-raised)'],
    ['z-sticky', 'z-index: var(--z-sticky)'],
    ['transition', 'transition-duration: var(--tw-duration, var(--duration-short))'],
  ])('makes %s from the tokens', async (candidate, declaration) => {
    expect(await addedBy(candidate)).toContain(declaration);
  });

  // With Tailwind's families gone, the language stacks of typography.css set the page's family.
  it.each(['ar', 'en'])('sets the family of %s text from its stack', async (language) => {
    const css = (await compileEntry()).build([]);
    expect(css).toMatch(
      new RegExp(
        `\\[lang\\]:lang\\(${language}\\) \\{\\s*font-family: var\\(--font-${language}\\);`,
      ),
    );
  });
});
