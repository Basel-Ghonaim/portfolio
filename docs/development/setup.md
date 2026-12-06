# Setup

This document covers how to install, run, and check the project locally: the prerequisites, the environment, the local database, the commands and the sensor each one runs, what CI runs, and the local hook H5. Each sensor's status is owned by [harness §4](harness.md#4-sensors). How the project is deployed and served online is in [deployment](deployment.md).

## 1. Prerequisites

- **Node 24**, the version in `.nvmrc`. `engine-strict` refuses any other line.
- **npm**, which comes with Node. The lockfile is committed, so install with `npm ci`.
- **Docker**, with Compose, for the local PostgreSQL.

## 2. Install

```bash
npm ci
```

The API's `postinstall` runs `prisma generate`, which needs no database.

**A temporary override.** The root `package.json` overrides `effect` to `^3.22.1` under `@prisma/config`. Prisma 7.10.1 pins `effect` 3.20.0, which has a high advisory (GHSA-7589-6fvf-x4pw) that fails `audit`. The override is removed once Prisma depends on `effect` 3.22.1 or later. Until then, `npm ls effect` reports the overridden version as "invalid", which is expected.

## 3. Environment variables

The API reads `apps/api/.env`. Copy `apps/api/.env.example` there and fill it in. The local values are not secrets, because the local database has no password:

| Variable | Local value |
|---|---|
| `NODE_ENV` | `development` |
| `PORT` | `3400` |
| `HOST` | `127.0.0.1`, the default: the server listens on this machine only |
| `DATABASE_URL` | `postgresql://portfolio@localhost:5434/portfolio_dev` |
| `TEST_DATABASE_URL` | `postgresql://portfolio@localhost:5434/portfolio_test` |

`.env` is never committed. An invalid environment stops the server with a message that names each variable and its rule, never its value ([backend §8](../backend/conventions.md#8-environments-and-ports)).

## 4. The local database

PostgreSQL 18 runs in Docker, on `127.0.0.1:5434` only, with trust authentication. Its first start also creates `portfolio_test`.

| Command | Does |
|---|---|
| `npm run db:up` | Starts the database and waits until it is healthy |
| `npm run db:down` | Stops it; the data stays in its volume |
| `npm run db:migrate` | Applies the committed migrations, then fails if the database differs from `schema.prisma` (the `db:migrate` sensor) |
| `npm run db:migrate:dev` | Authors a migration from a schema change (`prisma migrate dev`). Commit the migration with the schema |

## 5. Running the app

- **Development, on two ports:** `npm run dev:api` (Express on 3400, restarting on change) and `npm run dev:web` (Vite on 5400, which forwards `/api` and `/health` to 3400). Open `http://127.0.0.1:5400/en`. Vite serves the page, so `lang` and `dir` are not set on it in this mode.
- **One origin, as online:** `npm run build`, then `npm start`. Express serves the API, `/health`, the assets, and the pages, with `lang`, `dir`, and `noindex` set, on `http://127.0.0.1:3400`. The end-to-end lane and Lighthouse use this mode.

## 6. Checks

Each command runs one sensor of [harness §4](harness.md#4-sensors), and CI runs the same command.

| Command | Sensor | Needs |
|---|---|---|
| `npm run lint` | `lint`; a warning fails it too | |
| `npm run format:check` | `format:check`; `npm run format` fixes it | |
| `npm run typecheck` | `typecheck` | |
| `npm run test:unit` | `test:unit`, including the lint rule and hook tests, and the check that every test file belongs to a lane | |
| `npm run test:component` | `test:component` | |
| `npm run test:api` | `test:api` | The database, and `TEST_DATABASE_URL` |
| `npm run test:e2e` | `test:e2e`, in Chromium | `npm run build`, `npx playwright install chromium`, and `DATABASE_URL` |
| `npm run check:classes` | `check:classes`: logical properties in classes, CSS properties, and inline style keys; no arbitrary or raw values outside the design-system layer | |
| `npm run check:links` | `check:links` | |
| `npm run check:conflicts` | `check:conflicts` | |
| `npm run build` | `build` | |
| `npm run budget` | `budget` | `npm run build` |
| `npm run audit` | `audit` | |
| `npm run lighthouse` | `lighthouse`, with reports in `.lighthouseci/` | `npm run build`, Chrome, and `DATABASE_URL` |
| `npm run smoke -- <base URL>` | The post-deploy smoke test ([deployment](deployment.md)) | A deployed or local server, such as `npm start` |

**`npm run audit` and a user-level `allow-scripts`.** If your own `~/.npmrc` sets `allow-scripts`, npm 11 passes it to the inner `npm audit` as a flag and refuses it with `EALLOWSCRIPTS`. Run `npm audit --audit-level=high` directly instead. CI has no user configuration, so it is not affected.

## 7. What CI runs

The `CI` workflow runs on every pull request and on every push to `main`. Its jobs are the rows of the table above but the smoke test, which runs after a deployment, and each job is named after its check. A newer push to a pull request cancels the run in progress. The API lane, `db:migrate`, and the end-to-end lane use a PostgreSQL 18 service container. Lighthouse uploads its reports as an artifact, and a failed end-to-end run uploads Playwright's report.

**The required checks.** Branch protection on `main` requires these checks to pass, on a branch that is up to date with `main`: `lint`, `format:check`, `typecheck`, `test:unit`, `test:component`, `check:classes`, `check:links`, `check:conflicts`, `build`, `test:api`, `db:migrate`, `budget`, `test:e2e`, `audit`, and code scanning's `CodeQL`. `lighthouse` is not required. A new job becomes required only when it is added to the rule, in the repository settings.

## 8. The weekly workflow

Every Monday at 04:00 UTC, the `Weekly` workflow runs the end-to-end lane in Firefox and WebKit, Lighthouse, and `npm audit` at every level. It also runs on a pull request that changes it, and it can be started by hand. Its checks are never required. GitHub disables a scheduled workflow after 60 days without activity in the repository, and any push enables it again.

## 9. Hook H5, locally

H5 keeps a read-only reference folder from being written ([harness §5](harness.md#5-hooks)). Its path belongs to one machine, so it lives only in the untracked `.claude/settings.local.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|PowerShell|Write|Edit|MultiEdit|NotebookEdit",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/run.mjs\" guardReadOnlyFolder \"<read-only folder>\""
          }
        ]
      }
    ]
  }
}
```

Replace `<read-only folder>` with the folder's absolute path. `run.mjs` blocks the call if the hook cannot run. A block written before `run.mjs` existed, which runs `guardReadOnlyFolder.ts` directly, still works, without that protection. H5 is exact for the write tools. For shell commands it is best-effort: it refuses any `git` command run in the folder, and any line that names the folder and also writes, through a redirection or a write command such as `cp`, `rm`, `sed -i`, `Set-Content`, or `New-Item`. It does not follow a relative path into the folder. Reading there stays allowed.

## 10. Line endings on Windows

`.gitattributes` keeps every text file LF in the repository and in the working tree, whatever `core.autocrlf` says. A fresh clone needs nothing. A working tree checked out before `.gitattributes` existed may hold CRLF copies. With a clean tree, remove the tracked files and check them out again (`git ls-files -z | xargs -0 rm -f`, then `git checkout -- .`). Git then shows no change, and every file is LF.
