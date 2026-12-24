import { z } from 'zod';

// GitHub's side of the sign-in. Its token lives only inside `readAccountId`: it is never stored,
// logged, or put in an error.

const TIMEOUT_MS = 5_000;

const tokenSchema = z.object({ access_token: z.string().min(1) });
const accountSchema = z.object({ id: z.number().int().positive() });

/** What GitHub needs to turn the code it sent to the callback into a token. */
export type CodeExchange = {
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
};

/** GitHub, as the sign-in uses it. Tests replace it. */
export type GitHubIdentity = {
  /** The numeric id of the account that approved the sign-in. Throws when GitHub does not say. */
  readAccountId: (exchange: CodeExchange) => Promise<number>;
};

/** The body as JSON, or undefined. A parser's own error would quote the body, which holds the token. */
const jsonOf = (response: Response): Promise<unknown> => response.json().catch(() => undefined);

async function requestToken(exchange: CodeExchange): Promise<string> {
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: exchange.clientId,
      client_secret: exchange.clientSecret,
      code: exchange.code,
      redirect_uri: exchange.redirectUri,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // GitHub answers 200 to a code it refuses, with an error in place of the token.
  const body = tokenSchema.safeParse(await jsonOf(response));
  if (!body.success) throw new Error(`GitHub gave no token (${String(response.status)}).`);
  return body.data.access_token;
}

export const gitHubIdentity: GitHubIdentity = {
  readAccountId: async (exchange) => {
    const token = await requestToken(exchange);
    const response = await fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        // GitHub refuses a request without one.
        'User-Agent': 'portfolio-dashboard',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = accountSchema.safeParse(await jsonOf(response));
    if (!response.ok || !body.success) {
      throw new Error(`GitHub gave no account (${String(response.status)}).`);
    }
    return body.data.id;
  },
};
