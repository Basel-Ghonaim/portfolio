/**
 * The themes the design-system layer defines, each one complete resolution of the semantic tokens in
 * semantic.css (docs/frontend/design-system/tokens.md). semantic.unit.test.ts holds this list equal
 * to the themes the stylesheet defines, so a theme is added in both places or the test fails.
 */
export const THEMES = ['light', 'dark'] as const;

export type Theme = (typeof THEMES)[number];
