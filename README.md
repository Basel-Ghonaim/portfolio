# Portfolio

A personal, bilingual developer portfolio, in Arabic (right to left) and English (left to right), managed entirely from a private dashboard.

This README describes the product as it is designed, in its [requirements](docs/product/PRD.md) and its [architecture decisions](docs/architecture/adr/README.md).

## What it is

The portfolio presents its owner as a **Frontend-focused Full-Stack Developer** and evolves with their work. Every piece of variable content, such as the biography, the projects, and the contact channels, is managed from a private dashboard. Routine changes therefore never need code.

## For visitors

- Home, Projects, a page for each project with its case study, About, and Privacy, in Arabic and English. Each language has its own address (`/ar/…`, `/en/…`).
- Projects can be filtered by category. Each shows its progress status and a "Last updated" date.
- Direct contact channels, and a CV behind a link that never changes.
- Light and dark themes, following the device by default.
- A share preview in the page's language for every public page.

## For the owner

- One private, English-only dashboard, with sign-in through GitHub only.
- Staged publishing for projects: edits stay private until they are published, with a preview in both languages and both themes.
- Bilingual completeness: bilingual content is shown publicly only when complete in both languages; English-only content, such as case studies and the CV, never waits for a translation.
- Weekly backups, stored outside the hosting providers, with a backup restore tested before launch and every six months.

## Principles

- **Bilingual in both directions,** with every page usable from 320 px wide.
- **Accessible:** WCAG 2.2 AA, for both the site and the dashboard.
- **Fast on a mid-range phone:** LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
- **Private by design:** cookieless analytics, and no personal data collected.
- **Zero cost:** no service that requires a payment card or can charge.

## Stack, as decided

- React, TypeScript in strict mode, Vite, Tailwind CSS, and shadcn/ui with Radix, in one single-page application for both the site and the dashboard.
- Express and Prisma on Node.js, with PostgreSQL.
- Vercel, Neon, and Cloudinary on free plans, with Umami Cloud for analytics.
- Vitest, Testing Library, Supertest, and Playwright, with automated checks on every pull request.

Each choice and its reasons are in the [architecture decision records](docs/architecture/adr/README.md).

## Repository layout, as designed

```
apps/web          the React application: the public site and the /admin dashboard
apps/api          the Express server: the API under /api/v1, and every page's HTML
packages/shared   the validation schemas and types both apps use
docs/             the product, the architecture, and the rules
```

## Documentation

Start from the [documentation map](docs/README.md), which lists every document, what it owns, and when to read it.

- [Product requirements](docs/product/PRD.md) and [product decisions](docs/product/decisions/README.md)
- [Glossary](docs/product/glossary.md)
- [Architecture decisions](docs/architecture/adr/README.md)
- [Workflow](docs/development/workflow.md)

## How it is built

One developer works with AI agents, steered by a documented harness. It consists of the rules in `docs/`, a short [`CLAUDE.md`](CLAUDE.md), project skills, hooks, and automated checks that run locally and on every pull request ([harness](docs/development/harness.md), [setup](docs/development/setup.md)).

## Rights

© 2026 Basel Ghoneim. All rights reserved.
