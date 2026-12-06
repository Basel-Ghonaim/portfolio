import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { axe } from '../../test/componentSetup.ts';
import { LanguageBlock } from './LanguageBlock.tsx';

describe('LanguageBlock', () => {
  it('sets an English passage left to right inside a right-to-left page', () => {
    render(
      <div lang="ar" dir="rtl">
        <LanguageBlock language="en">
          <p>Built with TypeScript.</p>
        </LanguageBlock>
      </div>,
    );

    const block = screen.getByText('Built with TypeScript.').parentElement;
    expect(block?.tagName).toBe('DIV');
    expect(block?.getAttribute('lang')).toBe('en');
    expect(block?.getAttribute('dir')).toBe('ltr');
  });

  it('sets an Arabic passage right to left inside a left-to-right page', () => {
    render(
      <div lang="en" dir="ltr">
        <LanguageBlock language="ar" as="p">
          نص قصير
        </LanguageBlock>
      </div>,
    );

    const block = screen.getByText('نص قصير');
    expect(block.getAttribute('lang')).toBe('ar');
    expect(block.getAttribute('dir')).toBe('rtl');
  });

  it('renders the element it is given', () => {
    render(
      <LanguageBlock language="en" as="section">
        <p>A short passage.</p>
      </LanguageBlock>,
    );

    expect(screen.getByText('A short passage.').parentElement?.tagName).toBe('SECTION');
  });

  it('has no accessibility violation', async () => {
    const { container } = render(
      <main lang="ar" dir="rtl">
        <LanguageBlock language="en" as="article">
          <h1>Case study</h1>
          <p>A short passage.</p>
        </LanguageBlock>
      </main>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
