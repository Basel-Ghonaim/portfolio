import type { Catalogue } from './shape.ts';

/**
 * The Arabic catalogue, in English's shape: a missing line, an extra line, or a line taking other
 * values fails the typecheck. The owner approves its words (docs/frontend/localisation.md §4).
 */
export const ARABIC: Catalogue = {
  site: {
    placeholder: {
      notice: 'هذا الموقع قيد الإنشاء.',
    },
  },
};
