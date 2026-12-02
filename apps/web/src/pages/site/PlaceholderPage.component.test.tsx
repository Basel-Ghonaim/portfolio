import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { axe } from '../../test/componentSetup.ts';
import { PlaceholderPage } from './PlaceholderPage.tsx';

describe('PlaceholderPage', () => {
  it("shows the site's name as the page's heading", () => {
    render(<PlaceholderPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Basel Ghoneim' })).toBeDefined();
  });

  it("sets the site's name as the document's title", () => {
    render(<PlaceholderPage />);
    expect(document.title).toBe('Basel Ghoneim');
  });

  it('has no accessibility violation', async () => {
    const { container } = render(<PlaceholderPage />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
