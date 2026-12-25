# Security

The rules that keep the dashboard the owner's alone. The decision behind the sign-in is [ADR 0004](../architecture/adr/0004-authentication.md).

## 1. Sign-in

- **GitHub only,** through a small OAuth flow in Express. The `state` parameter is random, kept in a short-lived cookie, and checked on the callback.
- **The owner is matched by their numeric GitHub account id,** never by username. Every other account is refused.
- **No scope beyond identity is requested.** GitHub's token is used once, to read the id, and is never stored or logged.
- **Recovery** goes only through the hosting account, never through the site.

## 2. Sessions

- A session is a signed cookie, valid for 7 days: `HttpOnly`, `Secure`, `SameSite=Lax`. Nothing is stored in the database.
- The signature is an HMAC with a server-side key, compared in constant time. Changing the key ends every session.
- The owner's id is checked again on every request, not only at sign-in.

## 3. Authorization

- **One guard protects every dashboard endpoint.** It is mounted once on the admin router, so a new endpoint cannot forget it. Only the session's own endpoints sit before it.
- **Hiding a button is never authorization.** The server decides.
- **A write is accepted only from the site's own origin,** checked with the `Origin` and `Sec-Fetch-Site` headers.

`test:api` holds all three: every endpoint, without a session, with a forged one, with an expired one, and with another account's, answers 401 and changes nothing.

## 4. Public visibility

Public responses and the page's embedded data hold visible works only, and those whose date has come, and only the columns named for the public. A work that waits for its date, and the owner's notes, are never in them. `test:api` holds this.

## 5. Inputs and uploads

- **Every input is validated on the server,** and a JSON body is limited to 16 KB.
- **Files go straight from the browser to Cloudinary,** with a signature the server issues only for the owner's session. It fixes the folder and the allowed formats, and expires.
- A saved address must be a file in the owner's own Cloudinary account, or one of the site's own `/media/` files.
- **Data embedded in a page** escapes every `<`, so no text can close its script element.

## 6. Secrets and logs

- Secrets live only in the hosting environment's settings, and in an untracked `.env` elsewhere: never in code, logs, the browser's code, or an error.
- Request bodies are never logged. An error answers a short message and a request id, never a stack, a query, or a detail.
