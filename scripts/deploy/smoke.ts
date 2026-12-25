// The post-deploy smoke test (docs/development/deployment.md): run as `npm run smoke -- <base URL>`.
// It checks that the function starts and reaches its database (/health), and that the public page, in
// each language, goes through Express, which puts the works in it. A network error or a 5xx is retried once after 10
// seconds, so a cold function and a waking database are not a false alarm. It has no dependency, so
// the workflow runs it without an install.

export type Fetched = { status: number; contentType: string; body: string };
export type Problem = { what: string; fix: string };

const TIMEOUT_MS = 15_000;
const RETRY_WAIT_MS = 10_000;

const HEALTH_FIX =
  "the function did not start, or the database did not answer: read the deployment's runtime log (kept 1 hour), and check DATABASE_URL, the pooled string, in Vercel";
const PAGE_FIX =
  'the page did not go through Express: check that index.html and en.html are not in the CDN output and that vercel.json rewrites every other path to /api';

// The tag that opens a line, so a comment that mentions it is ignored, as the server ignores it.
const HTML_START_TAG = /^\s*<html\b[^>]*>/im;

/** The problem with a /health answer, if any: it must be 200 with {"status":"ok"}. */
export function checkHealth(response: Fetched): Problem | undefined {
  if (response.status !== 200) {
    return { what: `answered ${String(response.status)}, not 200`, fix: HEALTH_FIX };
  }
  let body: unknown;
  try {
    body = JSON.parse(response.body);
  } catch {
    body = undefined;
  }
  const ok =
    typeof body === 'object' && body !== null && (body as { status?: unknown }).status === 'ok';
  return ok ? undefined : { what: 'did not answer {"status":"ok"}', fix: HEALTH_FIX };
}

/** The value of `name` on an HTML start tag, if it has one. */
function attributeOf(tag: string, name: string): string | undefined {
  return new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
}

/** How each language's page says what it is, on its <html> tag. */
const LANGUAGES = { ar: { dir: 'rtl' }, en: { dir: 'ltr' } };

/** The problem with a public page, if any: HTML in `lang`, with the works the server puts in it. */
export function checkPage(response: Fetched, lang: keyof typeof LANGUAGES): Problem | undefined {
  if (response.status !== 200) {
    return { what: `answered ${String(response.status)}, not 200`, fix: PAGE_FIX };
  }
  if (!/^text\/html\b/i.test(response.contentType)) {
    return { what: `is ${response.contentType || 'untyped'}, not HTML`, fix: PAGE_FIX };
  }
  const tag = HTML_START_TAG.exec(response.body)?.[0];
  if (tag === undefined) return { what: 'has no <html> start tag', fix: PAGE_FIX };
  const { dir } = LANGUAGES[lang];
  if (attributeOf(tag, 'lang') !== lang || attributeOf(tag, 'dir') !== dir) {
    return { what: `<html> does not have lang="${lang}" dir="${dir}"`, fix: PAGE_FIX };
  }
  if (!response.body.includes('id="works-data"')) {
    return { what: 'holds no works data', fix: PAGE_FIX };
  }
  return undefined;
}

/** Whether an attempt is worth one retry: no answer, or a server error. */
export function needsRetry(result: Fetched | Error): boolean {
  return result instanceof Error || result.status >= 500;
}

async function fetchOnce(url: string): Promise<Fetched | Error> {
  try {
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return {
      status: response.status,
      contentType: response.headers.get('content-type') ?? '',
      body: await response.text(),
    };
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

async function fetchWithRetry(url: string): Promise<Fetched | Error> {
  const first = await fetchOnce(url);
  if (!needsRetry(first)) return first;
  await new Promise((resolve) => setTimeout(resolve, RETRY_WAIT_MS));
  return fetchOnce(url);
}

/** What a failed request says: the error and its system code, never more. */
function describeFailure(error: Error): string {
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return `no answer (${error.name}${typeof code === 'string' ? `, ${code}` : ''})`;
}

const CHECKS: { path: string; check: (response: Fetched) => Problem | undefined }[] = [
  { path: '/health', check: checkHealth },
  { path: '/', check: (response) => checkPage(response, 'ar') },
  { path: '/en', check: (response) => checkPage(response, 'en') },
];

async function main() {
  const base = (process.argv[2] ?? '').replace(/\/+$/, '');
  if (!/^https?:\/\/\S+$/.test(base)) {
    console.error(
      'FAIL  no base URL  →  run `npm run smoke -- <base URL>`; in the Smoke workflow, set the PRODUCTION_URL repository variable (docs/development/deployment.md).',
    );
    process.exitCode = 1;
    return;
  }
  let failed = 0;
  for (const { path, check } of CHECKS) {
    const url = `${base}${path}`;
    const result = await fetchWithRetry(url);
    const problem =
      result instanceof Error
        ? {
            what: describeFailure(result),
            fix: 'check the address, and that the deployment is Ready in Vercel',
          }
        : check(result);
    if (problem === undefined) {
      console.log(`PASS  ${url}`);
    } else {
      failed += 1;
      console.error(`FAIL  ${url}  ${problem.what}  →  ${problem.fix}`);
    }
  }
  if (failed > 0) {
    console.error(
      `\n${String(failed)} of ${String(CHECKS.length)} smoke checks failed. The deployment must answer /health and the public page in both languages.`,
    );
    process.exitCode = 1;
  } else {
    console.log(`\nAll ${String(CHECKS.length)} smoke checks pass.`);
  }
}

if (import.meta.main) {
  await main();
}
