import 'vitest-axe/extend-expect';

import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { configureAxe } from 'vitest-axe';

// The component lane's accessibility check (docs/development/testing.md §5): the WCAG 2.2 AA rules,
// with target-size switched on, since axe leaves it off by default. jsdom has no layout, so contrast
// and real target sizes are checked in the end-to-end lane.
export const axe = configureAxe({
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
  rules: { 'target-size': { enabled: true } },
});

afterEach(() => {
  cleanup();
});
