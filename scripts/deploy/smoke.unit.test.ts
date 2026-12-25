import { describe, expect, it } from 'vitest';

import { checkHealth, checkPage, needsRetry } from './smoke.ts';
import type { Fetched } from './smoke.ts';

const json = (status: number, body: string): Fetched => ({
  status,
  contentType: 'application/json; charset=utf-8',
  body,
});
const html = (body: string, status = 200): Fetched => ({
  status,
  contentType: 'text/html; charset=utf-8',
  body,
});

describe('checkHealth', () => {
  it('passes 200 with {"status":"ok"}', () => {
    expect(checkHealth(json(200, '{"status":"ok"}'))).toBeUndefined();
  });

  it('fails 503, with the fix', () => {
    const problem = checkHealth(json(503, '{"status":"error"}'));
    expect(problem?.what).toBe('answered 503, not 200');
    expect(problem?.fix).toContain('DATABASE_URL');
  });

  it('fails a 200 that is not the health answer', () => {
    expect(checkHealth(html('<html></html>'))?.what).toBe('did not answer {"status":"ok"}');
    expect(checkHealth(json(200, '{"status":"error"}'))?.what).toBe(
      'did not answer {"status":"ok"}',
    );
  });
});

describe('checkPage', () => {
  const WORKS = '<script id="works-data" type="application/json">[]</script>';
  const page = (attributes: string, head = WORKS) =>
    `<!doctype html>\n<!-- <html> in a comment. -->\n<html${attributes}>\n<head>${head}</head>\n</html>`;

  it('passes the page the server renders, in each language', () => {
    expect(checkPage(html(page(' lang="ar" dir="rtl"')), 'ar')).toBeUndefined();
    expect(checkPage(html(page(' lang="en" dir="ltr"')), 'en')).toBeUndefined();
  });

  it('fails the raw template a static host serves, with the routing fix', () => {
    const problem = checkPage(html(page(' lang="ar" dir="rtl"', '')), 'ar');
    expect(problem?.what).toBe('holds no works data');
    expect(problem?.fix).toContain('are not in the CDN output');
  });

  it('fails the other language or direction, another type, and another status', () => {
    expect(checkPage(html(page(' lang="en" dir="ltr"')), 'ar')?.what).toContain(
      'does not have lang="ar"',
    );
    expect(checkPage(html(page(' lang="ar" dir="rtl"')), 'en')?.what).toContain(
      'does not have lang="en"',
    );
    expect(checkPage(json(200, '{}'), 'ar')?.what).toContain('not HTML');
    expect(checkPage(html(page(' lang="ar" dir="rtl"'), 500), 'ar')?.what).toBe(
      'answered 500, not 200',
    );
  });
});

describe('needsRetry', () => {
  it('retries no answer and a server error, and nothing else', () => {
    expect(needsRetry(new Error('fetch failed'))).toBe(true);
    expect(needsRetry(json(503, ''))).toBe(true);
    expect(needsRetry(json(200, ''))).toBe(false);
    expect(needsRetry(html('', 404))).toBe(false);
  });
});
