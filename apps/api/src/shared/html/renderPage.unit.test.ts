import { describe, expect, it } from 'vitest';

import type { PublicWork } from '@portfolio/shared/works';

import { renderPage } from './renderPage.ts';

const TEMPLATE = '<!doctype html>\n<html>\n  <head>\n  </head>\n  <body></body>\n</html>';

const work = (title: string): PublicWork => ({
  id: 1,
  title,
  client: null,
  kind: 'motion',
  description: null,
  titleEn: null,
  descriptionEn: null,
  videoUrl: '/v.mp4',
  clipUrl: null,
  coverUrl: '/c.jpg',
  width: 720,
  height: 1280,
});

/** The works a browser would read back from the page. */
const worksIn = (html: string): unknown =>
  JSON.parse(/<script id="works-data"[^>]*>(.*)<\/script>/.exec(html)?.[1] ?? 'null');

describe('renderPage', () => {
  it('puts the works in the page', () => {
    expect(worksIn(renderPage(TEMPLATE, [work('إعلان')]))).toEqual([work('إعلان')]);
  });

  it('never lets a title close the script element, or act as a replacement pattern', () => {
    const title = "</script><script>alert(1)</script> $& $' $1";
    const html = renderPage(TEMPLATE, [work(title)]);
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(worksIn(html)).toEqual([work(title)]);
  });

  it('refuses a template it cannot fill', () => {
    expect(() => renderPage('<p>', [])).toThrow('no </head>');
  });
});
