import { describe, expect, it } from 'vitest';

import { isCdnFile } from './cdnOutput.ts';

describe('isCdnFile', () => {
  it('keeps the hashed assets', () => {
    expect(isCdnFile('assets/index-B4x1.js')).toBe(true);
    expect(isCdnFile('assets/index-C9z2.css')).toBe(true);
    expect(isCdnFile('assets')).toBe(true);
  });

  // The filesystem wins over the rewrite: a CDN index.html would serve `/` raw, without its works.
  it('drops the page of each language, which Express serves', () => {
    expect(isCdnFile('index.html')).toBe(false);
    expect(isCdnFile('en.html')).toBe(false);
  });

  it("drops Vite's internal manifest", () => {
    expect(isCdnFile('.vite')).toBe(false);
    expect(isCdnFile('.vite/manifest.json')).toBe(false);
  });

  it('reads Windows separators as well', () => {
    expect(isCdnFile('.vite\\manifest.json')).toBe(false);
    expect(isCdnFile('assets\\index-B4x1.js')).toBe(true);
  });
});
