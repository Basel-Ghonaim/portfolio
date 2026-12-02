# API Contract

This document holds the general rules of the API: its base path, the response envelope, the error types, and the codes. Endpoints and domain error codes are added here by the pull request that builds each one ([documentation §7](../architecture/documentation.md#7-when-documents-change)).

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](../development/harness.md#4-sensors).

## 1. Conventions

- **Base path** `/api/v1`, JSON only. `GET /health` sits outside it, and answers 200 when the database is reachable and 503 when it is not.
- **Two groups:** public endpoints under `/api/v1/…`, and the dashboard's under `/api/v1/admin/…`, which require the session ([security §3](../backend/security.md#3-authorization)).
- **Authentication** uses the session cookie, on the same origin ([ADR 0004](../architecture/adr/0004-authentication.md)). There are no bearer tokens.
- **The server never sends display text.** It sends an error type, an optional domain code, and field-error codes, and the web words them ([localisation §4](../frontend/localisation.md#4-catalogues)). **Review only.**
- **Request id:** every response carries `X-Request-Id`, a UUID the server generates, and an error repeats it in its envelope. An id sent by the client is ignored. **Enforced:** `test:api` (planned).
- **No pagination** until a list can grow without bound. From then on, offset pagination is used (`?page&limit`), with the totals in `meta`.
- **No idempotency keys,** because visitors create no records.

## 2. Response envelope

```ts
// success (a 204 has no body)
{ success: true, data: T, meta?: object }

// error
{
  success: false,
  error: {
    type: ErrorType,                    // §3
    code?: string,                      // a domain code in UPPER_SNAKE_CASE (§5)
    message: string,                    // English, for developers and logs only; never shown to users
    errors?: Record<string, string[]>,  // field → field-error codes (§4)
    requestId: string                   // this response's X-Request-Id
  }
}
```

**Enforced:** `test:api` (planned).

## 3. Error types

| `type` | HTTP | When |
|---|---|---|
| `bad_request` | 400 | A malformed request |
| `unauthorized` | 401 | No valid session, or the sign-in was refused |
| `forbidden` | 403 | Signed in but not permitted, such as a write from another origin |
| `not_found` | 404 | No such resource, or not visible to the caller |
| `conflict` | 409 | A unique value is already taken, or the state conflicts |
| `payload_too_large` | 413 | The body is over the limit |
| `unsupported_media_type` | 415 | The body is not JSON |
| `validation` | 422 | Field validation failed (`errors` is present) |
| `rate_limit` | 429 | Too many attempts |
| `server` | 500 | An unexpected error |
| `service_unavailable` | 503 | A dependency is unavailable |

## 4. Field-error codes

`required` · `too_short` · `too_long` · `invalid_format` · `out_of_range` · `not_unique` · `invalid_choice`

## 5. Domain error codes

None yet. Each code is added with its endpoint, following [backend §5](../backend/conventions.md#5-errors).

## 6. Endpoints

None yet. Each endpoint is added here by the pull request that builds it.
