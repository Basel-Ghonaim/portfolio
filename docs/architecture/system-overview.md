# System Overview

This document describes the parts of the portfolio's system and how a request crosses them, as designed in ADR 0001 to 0006. It owns no rule: every part links the document or ADR that owns its rules. It describes the design; once code exists, the code is the source of truth and this document follows it ([documentation §5](documentation.md#5-truth)).

## 1. The parts

```
Browser ──► one origin on Vercel ──► one Express server (apps/api)
                                       ├── /api/v1/…         the public API
                                       ├── /api/v1/admin/…   the dashboard's API (session cookie)
                                       └── every other path  the application HTML, with language,
                                                             direction, metadata, and data injected
Browser runs apps/web: the public site under /en and /ar, the dashboard under /admin (separate chunk)
apps/api ──► PostgreSQL through Prisma (Neon online; Docker locally and in tests)
Browser ──► Cloudinary (uploads signed by the server; image and CV delivery)
packages/shared: the Zod request schemas and response types, imported by both apps
```

| Part | What it is | Rules |
|---|---|---|
| **The web** (`apps/web`) | One single-page application for the public site and the dashboard | [frontend architecture](../frontend/architecture.md), [localisation](../frontend/localisation.md), [ADR 0002](adr/0002-application-shape-and-rendering.md) |
| **The server** (`apps/api`) | One Express server: the API under `/api/v1`, and the application HTML for every other path | [backend conventions](../backend/conventions.md), [API contract](../api/api-contract.md), [ADR 0002](adr/0002-application-shape-and-rendering.md) |
| **The shared package** (`packages/shared`) | The contract between the two apps, in code | [shared package](shared-package.md), [ADR 0001](adr/0001-core-stack-and-monorepo.md) |
| **The database** | PostgreSQL through Prisma | [backend conventions §6](../backend/conventions.md#6-data-conventions), the data model (a [deferred document](../README.md#deferred-documents)), [ADR 0003](adr/0003-hosting-database-and-media.md) |
| **Media** | Cloudinary: images and the CV, uploaded straight from the browser | [security §5](../backend/security.md#5-inputs-uploads-and-content), [ADR 0003](adr/0003-hosting-database-and-media.md) |
| **Sign-in** | GitHub OAuth, with sessions stored in the database | [security §1–2](../backend/security.md#1-sign-in), [ADR 0004](adr/0004-authentication.md) |
| **Analytics** | Umami Cloud, loaded after the page and never on `/admin` | [ADR 0005](adr/0005-analytics.md) |
| **Hosting** | Vercel and Neon in Frankfurt, on free plans | [engineering principles §7](../development/engineering-principles.md#7-cost-and-providers), [ADR 0003](adr/0003-hosting-database-and-media.md) |

## 2. A public page, as designed

1. A visitor opens a shared link, such as `/ar/projects/<slug>`.
2. Express takes the language from the path prefix and reads the page's published data ([security §4](../backend/security.md#4-public-visibility)).
3. It sends the application HTML with the page's language, metadata, and data injected, as [frontend §3](../frontend/architecture.md#3-rendering) lists.
4. The pre-paint script sets the theme before the first paint.
5. The JavaScript loads and renders the page from the embedded data, without a further request.
6. The analytics script loads after the page and records the view ([ADR 0005](adr/0005-analytics.md)).

## 3. The dashboard, as designed

1. The owner opens `/admin`. The server sends the same application HTML, marked `noindex`.
2. The dashboard's code loads as a separate chunk, which visitors never download.
3. Without a session, sign-in goes through GitHub. The callback creates a session in the database and sets its cookie ([security §1–2](../backend/security.md#1-sign-in)).
4. Dashboard screens call `/api/v1/admin/…` on the same origin, so the cookie travels with each call. The session guard checks it, and TanStack Query holds the answers ([frontend §5](../frontend/architecture.md#5-state)).
5. To upload, the dashboard asks the API for a signature, then sends the file straight to Cloudinary ([security §5](../backend/security.md#5-inputs-uploads-and-content)).

## 4. Outside the application

- **Backups:** a private repository runs a weekly GitHub Actions workflow that copies the database and the media ([ADR 0006](adr/0006-backups.md)).
- **Checks and deployment:** GitHub Actions run the checks on every pull request, and Vercel deploys `main` ([ADR 0008](adr/0008-testing-and-ci-cd.md); [harness §4](../development/harness.md#4-sensors)).

## 5. Where next

- For the rules of a part, follow its row in §1. Every document is listed in the [documentation map](../README.md).
- For why a part is shaped as it is, see the [ADRs](adr/README.md).
