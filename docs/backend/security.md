# Security

These are the portfolio's security rules: sign-in, sessions, authorization, what the public may see, inputs and uploads, secrets, hardening, and errors. Every rule whose reason is security lives here. The decisions behind them are in [ADR 0004](../architecture/adr/0004-authentication.md) and in the product decisions on [security and operations](../product/decisions/10-security-and-operations.md).

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](../development/harness.md#4-sensors).

## 1. Sign-in

- **GitHub only** ([D10-01](../product/decisions/10-security-and-operations.md)), through a small OAuth flow inside Express. The `state` parameter is checked on the callback.
- **The owner is matched by their numeric GitHub account ID**, read from an environment variable, never by username. Every other account is rejected. **Enforced:** `test:api` (planned; priority test 1).
- **No scope beyond identity is requested.** GitHub's access token is used once, to read the account ID, and is never stored. **Review only.**
- **Sign-in attempts are rate-limited**, with the counters stored in the database, because in-memory counters do not work across function instances ([D10-03](../product/decisions/10-security-and-operations.md)). **Enforced:** `test:api` (planned).
- **Emergency recovery** goes only through the hosting account, never through the site ([D10-02](../product/decisions/10-security-and-operations.md)).

These rules restate [ADR 0004](../architecture/adr/0004-authentication.md), which holds the decision and its reasons.

## 2. Sessions

- A session is stored in the database and lasts 7 days ([D10-03](../product/decisions/10-security-and-operations.md)).
- Its cookie is `HttpOnly`, `Secure`, and `SameSite=Lax`.
- The session token is random (at least 256 bits). The stored value is an **HMAC of the session token, keyed by the session secret**, so a copy of the database yields no usable session, and rotating the secret ends every session ([ADR 0004 §5](../architecture/adr/0004-authentication.md#decision)).
- "Sign out of all devices" deletes every session.

These rules restate [ADR 0004](../architecture/adr/0004-authentication.md), which holds the decision and its reasons. **Enforced:** `test:api` (planned).

## 3. Authorization

- **One session guard protects every admin API route.** It is mounted once on the admin router, so a new route cannot forget it.
- **Hiding UI is never authorization.** Every protected operation is authorized on the server ([D10-11](../product/decisions/10-security-and-operations.md)).
- **State-changing requests** are accepted only from the same origin, checked with the `Origin` and `Sec-Fetch-Site` headers.

**Enforced:** `test:api` (planned): every admin endpoint answers 401 without a session.

## 4. Public visibility

Public routes read only published data. Drafts, archived projects, and unpublished changes never reach a public response, the data embedded in a page, the sitemap, or a share preview. This holds for every URL, old ones included ([D5-01](../product/decisions/05-content-and-publishing.md), [D5-04](../product/decisions/05-content-and-publishing.md), [D6-14](../product/decisions/06-languages-and-urls.md)). **Enforced:** `test:api` and `test:e2e` (planned; priority tests 2 and 3).

## 5. Inputs, uploads, and content

- **Every input is validated** at the boundary ([backend §4](conventions.md#4-validation)), and JSON bodies have a small size limit. **Enforced:** `test:api` (planned).
- **Uploads go straight from the browser to Cloudinary** ([ADR 0003](../architecture/adr/0003-hosting-database-and-media.md)):
  - the server issues an upload signature only for the owner's session;
  - the signature fixes the folder, the allowed formats (JPG, PNG, and WebP; PDF for the CV only), and the 5 MB limit;
  - SVG is never accepted ([D8-01, D8-02](../product/decisions/08-media-and-cv.md));
  - before saving a reference to a file, the server checks the stored file's type and size;
  - location metadata is removed ([D8-03](../product/decisions/08-media-and-cv.md)).

  **Enforced:** `test:api` (planned; priority test 7).
- **Case-study Markdown** becomes HTML on the server, and is sanitised with an allowlist before it reaches a page ([ADR 0007](../architecture/adr/0007-supporting-libraries.md)). **Enforced:** `test:unit` with script payloads (planned).
- **Data embedded in a page** is serialised so that it cannot close its `<script>` element: every `<` is escaped. **Enforced:** `test:unit` (planned).

## 6. Secrets and logs

- **Secrets live only in environment variables:** the host's settings online, and an untracked `.env` file locally. They never appear in code, the repository, logs, frontend output, or error messages ([D10-08](../product/decisions/10-security-and-operations.md)). They are never put in a variable the browser build can read. **Enforced:** secret scanning with push protection (planned), and review.
- **Logs redact** the `cookie`, `authorization`, and `set-cookie` headers, and any field named like a secret, a token, or a password. Request bodies are **never logged**. **Enforced:** `test:unit` for the error handler, which logs no body and no error's own fields; the request log's redaction is planned, when it is added.

## 7. HTTP hardening

- `helmet` sets the security headers.
- The Content-Security-Policy lists only the sources the site uses: the analytics script, the media host, and the video player once a visitor clicks play. The inline pre-paint script is allowed by its hash or by a nonce.
- There is no CORS, because the web and the API share one origin ([ADR 0002](../architecture/adr/0002-application-shape-and-rendering.md)).

**Review only.**

## 8. Errors

Visitors see a simple message in their language, and the dashboard shows a simple message in English. No stack trace, query, or internal detail is ever sent ([D10-08](../product/decisions/10-security-and-operations.md)). **Review only.**

## 9. Dependencies and backups

- `npm audit` blocks high and critical vulnerabilities, and Dependabot and CodeQL watch the rest ([ADR 0008](../architecture/adr/0008-testing-and-ci-cd.md)). **Enforced:** `audit`, and CodeQL (planned).
- **Backups never go into this public repository.** Their secrets live only in the private backups repository, whose database user is read-only ([ADR 0006](../architecture/adr/0006-backups.md)). The restore procedure will be `docs/operations/backup-restore.md`, a [deferred document](../README.md#deferred-documents). **Review only.**
