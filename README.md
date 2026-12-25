# Portfolio

The portfolio of Basel Ghonaim, video editor and motion designer: one page for clients, in Arabic and in English, made for the phone first, and one private page that manages its works.

- **The public page** (`/` in Arabic, `/en` in English, each in a light and a dark mode): the five dots of the owner's name lead to five chapters, one for each trade: writing, editing, motion graphics, AI, and visual identity. Then a template to try, WhatsApp, and the CV.
- **The dashboard** (`/admin`): add, edit, reorder, and hide works, for the owner's GitHub account only.

What it does, its one table, and its API are in [docs/product.md](docs/product.md).

## Stack

React, TypeScript, Vite, and Tailwind CSS for both pages; Express and Prisma over PostgreSQL behind them. It runs on Vercel, Neon, and Cloudinary, on free plans that hold no payment card.

```
apps/web          the public page and the dashboard
apps/api          the server: the pages' HTML, and the API under /api/v1
packages/shared   the types both apps use
docs/             the product, the setup, the deployment, the security rules, and the decisions
```

[Setup](docs/development/setup.md) · [Deployment](docs/development/deployment.md) · [Security](docs/backend/security.md)

## Rights

© 2026 Basel Ghonaim. All rights reserved.
