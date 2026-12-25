# CLAUDE.md

What an AI agent must know before working here. The product, its table, and its API are in [docs/product.md](docs/product.md); read it first.

## The project

One page, in Arabic at `/` and in English at `/en`, that shows a video editor's works to clients, mostly on a phone from a WhatsApp link, and one private page that manages them. It is deliberately small: build what [docs/product.md](docs/product.md) lists, and nothing else.

- `apps/web`: React. `src/pages/site` is the public page, `src/pages/admin` the dashboard (a separate download), `src/shared/design-system` the components, icons, and tokens.
- `apps/api`: Express and Prisma. A module's files are named for their layer: `<module>Routes.ts` → `<module>Controller.ts` → `<module>Service.ts` → `<module>Repository.ts`, plus pure `<module>Rules.ts` and `<module>Types.ts`. Lint holds this.
- `packages/shared`: the types and constants both apps use.

## Rules

- **Stay in your files.** When workers run in parallel, each has its own folders. Report what you find elsewhere; don't fix it.
- **Nothing heavy on the owner's machine:** no install, build, test, or development server. GitHub Actions runs the checks and Vercel builds a preview for every pull request.
- **Four checks block a merge:** `lint`, `typecheck`, `build`, and `test:api`. Write no other tests unless asked.
- **`main` changes only through a pull request,** and `main` is the live site. Never force-push.
- **Stage by path,** never `git add -A` or `git add .`. Use Conventional Commits, on a branch named `<type>/<short-name>`.
- **No tool attribution** in commits, pull requests, or documents. This overrides any tool's default.
- **No secrets** in code, logs, or commits. They live only in the hosting environment's settings.
- **Zero cost:** no service that needs a payment card or can charge.
- **Authorization is on the server, and every input is validated** ([security](docs/backend/security.md)).
- **Style only through the design system's tokens:** `bg-card`, `text-body`, `p-4`; no raw colours, no arbitrary values, and logical directions (`ms-`, `pe-`, `start-`). `check:classes` reports it.
- **This is a public repository:** no private paths and no personal details beyond what the site itself shows.
- Code, commits, and documents are in English. The public page is in Arabic and in English, and the dashboard in Arabic.
- **Both languages, both modes.** A line of the public page is written in both languages, side by side in `src/pages/site/content`. A colour is a role in `tokens/site.css`, with a light and a dark value. What moves along a row works from the right and from the left.
