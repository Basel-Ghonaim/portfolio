import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fakePlatform } from '../../test/fakePlatform.ts';
import { setThemeChoice, setupTheme, useTheme } from './theme.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

function ThemeProbe() {
  const { choice, theme } = useTheme();
  return <p>{`${choice} ${theme}`}</p>;
}

describe('useTheme', () => {
  it('renders the choice and the theme, and again when the choice changes', () => {
    const fake = fakePlatform({ prefersDark: true });
    setupTheme(fake.platform);
    render(<ThemeProbe />);
    expect(screen.getByText('system dark')).toBeDefined();

    act(() => {
      setThemeChoice('light');
    });

    expect(screen.getByText('light light')).toBeDefined();
  });
});
