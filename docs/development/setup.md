# Setup

How to work on the project, and what checks it. How it is deployed is in [deployment](deployment.md).

## 1. Nothing heavy runs locally

The owner's machine is busy with video work, so nothing is installed, built, tested, or served there. Write the code and push it: GitHub Actions runs the checks, and Vercel builds a preview, each in under a minute.

| Check | Blocks a merge | What it holds |
|---|---|---|
| `lint` | Yes | ESLint, including the layers and the import directions |
| `typecheck` | Yes | TypeScript in every workspace |
| `build` | Yes | The three workspaces build |
| `test:api` | Yes | The migrations apply with no drift, and the API's tests pass against a real PostgreSQL. The test that nobody but the owner enters the dashboard or changes data is here |
| `reports` | No | Formatting, unit tests, class names, links, and `npm audit` |
| CodeQL | No | GitHub's code scanning |

Every Monday the `Weekly` workflow runs a full `npm audit`.

## 2. On another machine

It needs Node 24 (`.nvmrc`) and a PostgreSQL database.

1. `npm ci`
2. Copy `apps/api/.env.example` to `apps/api/.env` and fill it in. It is never committed.
3. `npm run db:migrate` applies the migrations.
4. `npm run build`, then `npm start`, and open `http://127.0.0.1:3400`.

A migration is written with `npm run db:migrate:dev -- --name <name>`, and committed with the schema.

**A temporary override.** The root `package.json` overrides `effect` to `^3.22.1` under `@prisma/config`, because the version Prisma 7.10.1 pins has a high advisory. Remove it once Prisma depends on 3.22.1 or later.

## 3. The agent hooks

`.claude/settings.json` runs hooks before each shell command: no staging everything, no force-push or push to `main`, no tool attribution, and a question before a merge. A fifth, which keeps a reference folder read-only, lives in the untracked `.claude/settings.local.json`, since its path belongs to one machine.
