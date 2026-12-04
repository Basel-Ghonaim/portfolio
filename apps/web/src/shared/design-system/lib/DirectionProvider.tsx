import { Direction } from 'radix-ui';
import type { ReactNode } from 'react';

type DirectionProviderProps = {
  dir: 'ltr' | 'rtl';
  children: ReactNode;
};

/**
 * Gives the layer's Radix-based components the reading direction (docs/frontend/localisation.md §2).
 * The app mounts one at the root, from the page's language; a subtree shown in the other direction
 * nests its own.
 */
export function DirectionProvider({ dir, children }: DirectionProviderProps) {
  return <Direction.Provider dir={dir}>{children}</Direction.Provider>;
}

export const useDirection = Direction.useDirection;
