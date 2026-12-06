/**
 * English, the source catalogue: every other catalogue is written in this one's shape
 * (docs/frontend/localisation.md §4).
 *
 * Keys are dot.separated camelCase, grouped by area. A key holds a whole line, never a fragment; a
 * varying value comes in through a function's named parameters, never by concatenation; and no
 * line carries markup (docs/frontend/localisation.md §5).
 */
export const ENGLISH = {
  site: {
    placeholder: {
      notice: 'This site is being built.',
    },
  },
} as const;
