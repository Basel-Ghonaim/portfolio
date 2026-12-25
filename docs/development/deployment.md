# Deployment

This document covers how the portfolio is deployed and served online: the Vercel project, the environments, the environment variables by name, the migration step, the preview database, the post-deploy smoke test, the free-plan limits, and what to read when a deployment fails. The hosting decision is [ADR 0003](../architecture/adr/0003-hosting-database-and-media.md). What checks the project is in [setup](setup.md).

## 1. How it is served

One Vercel project, on the Hobby plan, builds the repository's root. `vercel.json` sets the build, the output, the region (`fra1`, Frankfurt), and the routing:

- **The CDN** serves `apps/web/dist-cdn`: the hashed assets, cached for a year, and the files of `apps/web/public` (the CV, and anything under `/media/`, cached for a day). `scripts/deploy/cdnOutput.ts` makes it from `apps/web/dist`, **without the pages, `index.html` and `en.html`,** and without `.vite/`. A file wins over a rewrite, so an `index.html` there would serve `/` raw, without the works.
- **One function**, `api/index.js`, answers every other path: `/health`, `/api/…`, `/` and `/en` with the works in them, and `/admin`. It runs the API's built entry, `apps/api/dist/function.js`, with both pages included: the web's build makes one for each language from one `index.html`. The CDN keeps `/` and `/en` for a minute and refreshes them behind visitors, so a sleeping database never slows a visit.

**The build**, in order:
1. `npm ci --include=dev`: the build tools too, although `NODE_ENV` is `production`.
2. `node --version`: the build log shows Node 24, which `engines` selects.
3. `npm run build`: every workspace.
4. `node scripts/deploy/cdnOutput.ts`: the CDN output.
5. `node scripts/deploy/migrateOnDeploy.ts`: the migrations (§4).

Vercel also runs the root `vercel-build` script (`npm run build`) for the function, so its files exist in any build order.

## 2. The environments

| Environment | Built from | Database | Search |
|---|---|---|---|
| **Production** | `main`, on each merge | Neon branch `production` | Open to search engines |
| **Preview** | every other branch, so every pull request | Neon branch `preview` (§5) | Vercel adds `X-Robots-Tag: noindex` |

- Production is `https://basel-ghoneim.vercel.app`, until `basel-ghonaim.vercel.app` is added to the project.
- Previews are public. A fork's pull request deploys only with the owner's authorization.
- Vercel's Development scope has no variables: local work never uses `vercel dev`.

## 3. The environment variables

Values live only in Vercel's settings, connection strings as **Sensitive**, never in a file, a log, a message, or an issue ([security §6](../backend/security.md#6-secrets-and-logs)).

| Variable | Production | Preview | Read by |
|---|---|---|---|
| `NODE_ENV` | `production` | `production` | The function |
| `NODEJS_HELPERS` | `0` | `0` | Vercel's Node runtime: Express parses the body and the query itself, as locally |
| `DATABASE_URL` | the **pooled** string of branch `production` | the **pooled** string of branch `preview` | The function |
| `DATABASE_URL_UNPOOLED` | the **direct** string of branch `production` | the **direct** string of branch `preview` | The migration step, at build time |

Without the dashboard's own variables, the public page works and `/admin` says what is missing. They are listed in `apps/api/.env.example`.

- Each string comes from Neon's **Connect** dialog (database `neondb`, role `neondb_owner`), with **Connection pooling** on (the host contains `-pooler`) or off, kept whole.
- Vercel sets `VERCEL_ENV`, which the migration step reads. `PORT` and `HOST` are not set online: the function never listens.

## 4. The migration step

`scripts/deploy/migrateOnDeploy.ts` runs last in the build:

| `VERCEL_ENV` | `DATABASE_URL_UNPOOLED` | What happens |
|---|---|---|
| unset (local, CI) | any | No migration |
| `production` or `preview` | missing | The deployment fails, naming the variable |
| `production` or `preview` | set | `prisma migrate deploy` in `apps/api`, over the direct string |

- Migrations never use the pooler, which Prisma does not support: Prisma gets the direct string as `DATABASE_URL`, for its own process only.
- A connection failure (`P1001` or `P1002`, a waking compute) is retried after 5, 10, and 20 seconds. Any other failure fails at once.
- **A failed migration fails the deployment, and the previous production deployment keeps serving.**
- **Every migration must work with the code that is live before it.** A rollback on Vercel brings back old code, never an old database. The migration also runs before the function is bundled, so a later build failure can leave the database migrated.
- If Prisma refuses `channel_binding=require`, remove only `&channel_binding=require` from `DATABASE_URL_UNPOOLED` in Vercel, and redeploy.

## 5. The preview database

Every preview uses one Neon branch, `preview`, with its own password, so its strings never open `production`. Each preview deployment migrates it, so two open pull requests must not both add a migration.

**To reset it**, after a pull request whose migration was never merged: in Neon's SQL Editor, on branch `preview`, run `DROP SCHEMA public CASCADE; CREATE SCHEMA public;`, then redeploy the preview.

The Neon integrations for Vercel are not used: a branch per preview would reach the free plan's branch limit.

## 6. The post-deploy smoke test

`scripts/deploy/smoke.ts` checks a deployed address: `/health` answers 200 with `{"status":"ok"}`, and `/` and `/en` are HTML in Arabic and in English, each with the works data in it. It fails when the function cannot start, when the database does not answer, and when the CDN serves a page raw. A network error or a 5xx is retried once, after 10 seconds, so a cold start is not a false alarm.

- **By hand:** `npm run smoke -- <base URL>`, against a preview, production, or `npm start`.
- **After each production deployment:** the `Smoke` workflow, on Vercel's `repository_dispatch` (`vercel.deployment.success`). It checks `PRODUCTION_URL`, a repository variable; previews show as skipped runs. It can also be started by hand, with an optional address. It needs Vercel's `repository_dispatch` events turned on: Vercel → the project's Settings → Git → `repository_dispatch` Events: on.
- **On failure,** the workflow opens the issue "Post-deploy smoke test failed", assigned to the owner, or comments on it if it is open. A run that Vercel triggers emails nobody, and an assigned issue does. The owner closes the issue once the smoke test passes again.

## 7. The free-plan limits

Checked on 2026-12-24. No account has a payment card, so none can charge: a limit pauses a service, and never bills.

- **Vercel Hobby** ([limits](https://vercel.com/docs/limits), [functions](https://vercel.com/docs/functions/limitations), [fair use](https://vercel.com/docs/limits/fair-use-guidelines)): personal, non-commercial use only. Bodies up to 4.5 MB each way, so uploads go from the browser to the media store. 300 seconds per request; 100 deployments a day; runtime logs kept **1 hour**. The monthly allowances are per account, shared with the owner's other projects; past one, that feature waits 30 days.
- **Cloudinary Free** ([billing and plans](https://cloudinary.com/documentation/billing_and_plans)): 25 credits over the last 30 days, shared by storage and delivery. A gigabyte stored or delivered is one credit, and a video is at most 100 MB. Files are delivered as uploaded, so no credit goes to transformations, but for three: the face on the WhatsApp button is cut from the owner's photo, once, for a thousandth of a credit, a work added in the dashboard gets a four-second clip cut from its video, once, for a few hundredths of a credit at most, and a video above 10 MB gets a light version, once, for about an eighth of a credit a minute of video ([counts](https://cloudinary.com/documentation/transformation_counts)).
- **Neon Free** ([plans](https://neon.com/docs/introduction/plans), [scale to zero](https://neon.com/docs/introduction/scale-to-zero), [branch archiving](https://neon.com/docs/guides/branch-archiving)): 100 CU-hours a month per project, shared by both branches, and 5 GB of transfer: past either, the compute is suspended until the next month. When the 1 GB of storage is full, writes fail. No limit deletes data. The compute sleeps after 5 minutes idle and wakes in a few hundred milliseconds. A quiet branch may be archived, and is restored on first access. The project is on AWS Frankfurt (`aws-eu-central-1`): the deletion of idle free projects applies only to Azure regions.

## 8. When a deployment fails

1. **The build log** in Vercel: each step's message says what failed and how to fix it.
2. **The runtime log** in Vercel, kept for 1 hour. An invalid environment answers every request with `server` (500), and the log names each invalid variable, never its value.
3. **The smoke issue** links its run, whose log shows which check failed and its fix.
