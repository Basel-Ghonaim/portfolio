import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { CATALOGUES } from '@shared/copy';
import { setupLocalisation } from '@shared/localisation';

import { axe } from '../../test/componentSetup.ts';
import { PlaceholderPage } from './PlaceholderPage.tsx';

let language = 'en';

beforeEach(() => {
  language = 'en';
  setupLocalisation({
    catalogues: CATALOGUES,
    language: { current: () => language, subscribe: () => () => undefined },
  });
});

describe('PlaceholderPage', () => {
  it("shows the site's name as the page's heading", () => {
    render(<PlaceholderPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Basel Ghoneim' })).toBeDefined();
  });

  it("sets the site's name as the document's title", () => {
    render(<PlaceholderPage />);
    expect(document.title).toBe('Basel Ghoneim');
  });

  it.each([
    { page: 'en', notice: 'This site is being built.' },
    { page: 'ar', notice: 'هذا الموقع قيد الإنشاء.' },
  ])('says the site is being built, in the $page catalogue', ({ page, notice }) => {
    language = page;
    render(<PlaceholderPage />);
    expect(screen.getByText(notice)).toBeDefined();
  });

  it('has no accessibility violation', async () => {
    const { container } = render(<PlaceholderPage />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
