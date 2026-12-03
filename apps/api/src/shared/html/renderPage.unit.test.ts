import { describe, expect, it } from 'vitest';

import { languageOfPath, renderPage } from './renderPage.ts';

const TEMPLATE = '<!doctype html>\n<html>\n  <head>\n    <title>x</title>\n  </head>\n</html>\n';

describe('languageOfPath', () => {
  it.each([
    ['/ar', 'ar'],
    ['/ar/', 'ar'],
    ['/ar/projects/x', 'ar'],
    ['/', 'en'],
    ['/en', 'en'],
    ['/en/projects', 'en'],
    ['/admin', 'en'],
    ['/arabic', 'en'],
    ['/AR', 'en'],
  ])('reads %s as %s', (path, language) => {
    expect(languageOfPath(path)).toBe(language);
  });
});

describe('renderPage', () => {
  it('sets Arabic right to left on <html>', () => {
    expect(renderPage(TEMPLATE, { language: 'ar' })).toContain('<html lang="ar" dir="rtl">');
  });

  it('sets English left to right on <html>', () => {
    expect(renderPage(TEMPLATE, { language: 'en' })).toContain('<html lang="en" dir="ltr">');
  });

  it('replaces any lang and dir the template had', () => {
    const page = renderPage('<html lang="fr" dir="rtl"><head></head></html>', { language: 'en' });
    expect(page).toBe(
      '<html lang="en" dir="ltr"><head>  <meta name="robots" content="noindex" />\n  </head></html>',
    );
  });

  it('leaves a comment that mentions the tag alone', () => {
    const page = renderPage(`<!-- the <html> tag -->\n${TEMPLATE}`, { language: 'ar' });
    expect(page).toContain('<!-- the <html> tag -->\n<!doctype html>\n<html lang="ar" dir="rtl">');
  });

  it('asks robots not to index the page, inside <head>', () => {
    expect(renderPage(TEMPLATE, { language: 'en' })).toContain(
      '<meta name="robots" content="noindex" />\n  </head>',
    );
  });

  it('refuses a template with no </head>', () => {
    expect(() => renderPage('<html><body></body></html>', { language: 'en' })).toThrow(
      'rebuild the web app',
    );
  });
});
