# Documentation

This is the map of the portfolio's documentation: every document, what it owns, and when to read it. It holds navigation, not content, because each fact has one home ([documentation rules](architecture/documentation.md)). Start from [`CLAUDE.md`](../CLAUDE.md), then open only the documents whose "read it when" line matches your task.

## `product/`: what the product is

- [PRD.md](product/PRD.md): the approved product requirements. Read it when your task adds to or changes what the product does.
- [decisions/](product/decisions/README.md): the product decisions behind the PRD (`D<axis>-<n>`), with their reasons. They outrank the PRD. Read the axis your task touches.
- [glossary.md](product/glossary.md): the canonical terms, in English and Arabic. Read it when you name a concept in code, copy, or a document.

## `architecture/`: how the system fits together

- [system-overview.md](architecture/system-overview.md): the parts of the system and how a request crosses them. Read it on a first task, or on one that crosses the web and the API.
- [shared-package.md](architecture/shared-package.md): `packages/shared`, the web–API contract in code. Read it when your task adds or changes a request, a response, or a rule both sides compute.
- [documentation.md](architecture/documentation.md): the documentation rules. Read it when your task writes, moves, or reviews a document.
- [adr/](architecture/adr/README.md): the architecture decision records. Read one when your task applies, questions, or would change what it decided.

## `development/`: how work is done

- [workflow.md](development/workflow.md): roles, a task's lifecycle, Git, pull requests, the Definition of Done, and the stop rules. Read it at the start of every task.
- [harness.md](development/harness.md): the guides and sensors that steer agents, the hooks, and the steering loop. Read it when your task adds or changes a rule, a check, a hook, or a skill.
- [engineering-principles.md](development/engineering-principles.md): the code-design rules and the naming conventions. Read it when your task changes code.
- [testing.md](development/testing.md): where each behaviour is proven. Read it when your task changes code or its tests.
- [setup.md](development/setup.md): install, the environment, the local database, the commands and their sensors, and what CI runs. Read it when you install, run, or check the project, or change a script or the CI.
- [deployment.md](development/deployment.md): how the site is built and served on Vercel, the environments, the environment variables by name, the migration step, the preview database, and the free-plan limits. Read it when your task changes the build, the hosting, an environment variable, or a migration.

## `backend/` and `api/`: the server

- [conventions.md](backend/conventions.md): the layout, layers, modules, validation, errors, data conventions, environments, and logging of `apps/api`. Read it when your task changes the API or the database.
- [security.md](backend/security.md): sign-in, sessions, authorization, public visibility, uploads, secrets, and hardening. Read it when your task signs someone in, decides who may act, handles a secret or an upload, or renders user content.
- [api-contract.md](api/api-contract.md): the base path, the envelope, the error types, the codes, and the endpoints. Read it when your task adds, changes, or calls an endpoint or an error code.

## `frontend/`: the web application

- [architecture.md](frontend/architecture.md): the zones, page groups, rendering, capabilities, state, transport, forms, the design-system layer's rules, and the performance budget of `apps/web`. Read it when your task changes the web.
- [localisation.md](frontend/localisation.md): interface languages, direction, catalogues, and formatting. Read it when your task adds interface text, or shows a date or a number.
- [design-system/tokens.md](frontend/design-system/tokens.md): the token tiers, the colour roles, the themes, contrast, the other scales, and how Tailwind consumes them. Read it when your task adds or changes a colour, a theme, a radius, a shadow, a layer, or motion.
- [design-system/typography.md](frontend/design-system/typography.md): the font, its delivery, the layout-shift limit, the text styles, the per-language stacks, and digits. Read it when your task changes the font or the text styles.

## Agent skills

These are runbooks for the procedures every task repeats. They own no facts and link to the documents that do ([harness §8](development/harness.md#8-keeping-the-harness-coherent)). Each is used when its step comes:

- [start-task](../.claude/skills/start-task/SKILL.md): at the start of a worker session.
- [open-pr](../.claude/skills/open-pr/SKILL.md): on the owner's word to commit and open the pull request.
- [task-report](../.claude/skills/task-report/SKILL.md): at each stop the task prompt names.

## Deferred documents

These documents are not written yet, because what they describe does not exist yet. Each one is written by the pull request that meets its trigger, and that is part of the pull request's [Definition of Done](development/workflow.md#6-definition-of-done). Its row is then removed ([documentation §7](architecture/documentation.md#7-when-documents-change)).

| Document | Written when | Linked from, once written |
|---|---|---|
| `docs/architecture/data-model.md`: entities, relations, derived values, and constraints (the Prisma schema owns the fields) | the first database models are added | this map, the backend conventions, the system overview |
| The design-system documents for the components and icons, under `docs/frontend/design-system/` | the components and icons are copied into the layer | this map, the frontend architecture |
| Endpoints and domain error codes, in [api-contract.md](api/api-contract.md) §5–6 | each endpoint or code is built | this map, the API contract |
| `docs/operations/backup-restore.md`: the backup restore procedure ([ADR 0006](architecture/adr/0006-backups.md)) | the backup workflow is built | this map, security |
