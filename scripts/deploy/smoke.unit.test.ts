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

// The page as the server renders it, and the raw template a static host would serve instead.
const page = (attributes: string) =>
  `<!doctype html>\n<!-- The server sets lang and dir. -->\n<html${attributes}>\n<head></head>\n</html>`;
const RAW_TEMPLATE = page('');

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
    expect(checkHealth(html(RAW_TEMPLATE))?.what).toBe('did not answer {"status":"ok"}');
    expect(checkHealth(json(200, '{"status":"error"}'))?.what).toBe(
      'did not answer {"status":"ok"}',
    );
  });
});

describe('checkPage', () => {
  it('passes each language with its direction', () => {
    expect(checkPage(html(page(' lang="en" dir="ltr"')), 'en')).toBeUndefined();
    expect(checkPage(html(page(' lang="ar" dir="rtl"')), 'ar')).toBeUndefined();
  });

  it('fails the raw template a static host serves, with the routing fix', () => {
    const problem = checkPage(html(RAW_TEMPLATE), 'en');
    expect(problem?.what).toBe('<html> has lang="" dir="", not lang="en" dir="ltr"');
    expect(problem?.fix).toContain('index.html is not in the CDN output');
  });

  it('fails a swapped direction', () => {
    expect(checkPage(html(page(' lang="ar" dir="ltr"')), 'ar')?.what).toBe(
      '<html> has lang="ar" dir="ltr", not lang="ar" dir="rtl"',
    );
  });

  it('fails an answer that is not HTML', () => {
    expect(checkPage(json(200, '{}'), 'en')?.what).toBe(
      'is application/json; charset=utf-8, not HTML',
    );
  });

  it('fails a status other than 200', () => {
    expect(checkPage(html('Not found', 404), 'en')?.what).toBe('answered 404, not 200');
  });

  it('ignores an <html> tag inside a comment, as the server does', () => {
    const commented = `<!doctype html>\n<!-- <html lang="en" dir="ltr"> -->\n<html>\n</html>`;
    expect(checkPage(html(commented), 'en')?.what).toBe(
      '<html> has lang="" dir="", not lang="en" dir="ltr"',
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
