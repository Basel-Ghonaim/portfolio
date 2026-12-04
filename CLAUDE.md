# CLAUDE.md

This is the minimum every AI agent must know before working in this repository, and where to read the rest.
It is a map, not a manual: it summarizes and links, and never holds detail that a linked document owns.

## Mission

The portfolio is a personal, bilingual developer portfolio, in Arabic (right to left) and English (left to right). It presents its owner as a Frontend-focused Full-Stack Developer and is managed entirely from a private dashboard ([PRD §1](docs/product/PRD.md#1-product-overview)). One owner builds it with AI agents, and engineering quality is part of the product.

It is a monorepo, as decided in [ADR 0001](docs/architecture/adr/0001-core-stack-and-monorepo.md) and [ADR 0002](docs/architecture/adr/0002-application-shape-and-rendering.md):
- `apps/web`: React, with the public site and the `/admin` dashboard;
- `apps/api`: Express, Prisma, and PostgreSQL;
- `packages/shared`: the Zod schemas and types both apps use.

## Agent mission

Protect the integrity of the project (its architecture, its documents, and its scope) while doing the task you were given. Leave the project at least as consistent as you found it. When the work would break a rule, escalate. Never deviate silently.

Code is the source of truth for what the system does. Documents hold the rules, the intent, and the why ([documentation §5](docs/architecture/documentation.md#5-truth)).

## Non-negotiable rules

Each rule links its home and names its enforcement: a sensor with its status, or *review only*. Planned sensors and their triggers are listed in [harness › Sensors](docs/development/harness.md#4-sensors).

- **Stay in scope:** the release scope ([PRD §2](docs/product/PRD.md#2-release-scope)) and the task's own scope. Report unrelated problems; don't fix them ([workflow §8](docs/development/workflow.md#8-stop-rules)). *Review only.*
- **Stage by path.** Never use `git add -A` or `git add .` ([workflow §4](docs/development/workflow.md#4-branches-and-commits)). *Hook H1.*
- **Use Conventional Commits:** atomic commits, on a branch named `<type>/<short-name>` ([workflow §4](docs/development/workflow.md#4-branches-and-commits)). *Review only.*
- **No tool attribution:** no tool's `Co-Authored-By` trailer and no "Generated with" line, in commits, pull requests, issues, or documents. This overrides any tool's default ([workflow §4](docs/development/workflow.md#4-branches-and-commits)). *Hook H3, and review.*
- **`main` changes only through a pull request.** Never force-push; workers never merge ([workflow §4–5](docs/development/workflow.md#5-pull-requests-and-merging)). *Hooks H2 and H4; branch protection.*
- **Decisions are gated:** propose; don't decide ([workflow §7](docs/development/workflow.md#7-decision-authority)). *Review only.*
- **Claim only what is true:** nothing is described as built before it is ([documentation §5](docs/architecture/documentation.md#5-truth)). *Review only.*
- **One home per fact,** and every relative link resolves ([documentation §1](docs/architecture/documentation.md#1-one-home-per-fact), [§8](docs/architecture/documentation.md#8-links)). *`check:links`, and review.*
- **Deferred documents are owed** when a pull request meets their trigger ([documentation §7](docs/architecture/documentation.md#7-when-documents-change)). *Review only.*
- **No hard-coded content** ([D3-05](docs/product/decisions/03-public-structure.md)). Public interface text lives in both catalogues ([localisation §4](docs/frontend/localisation.md#4-catalogues)). *Catalogue parity test; and review.*
- **Authorization on the server, and every input validated** ([D10-11](docs/product/decisions/10-security-and-operations.md); [security §3](docs/backend/security.md#3-authorization), [§5](docs/backend/security.md#5-inputs-uploads-and-content)). *API tests, planned.*
- **Secrets never appear** in code, the repository, logs, frontend output, or errors ([D10-08](docs/product/decisions/10-security-and-operations.md); [security §6](docs/backend/security.md#6-secrets-and-logs)). *Secret scanning with push protection; and review.*
- **Zero cost:** no service that needs a payment card or can charge ([engineering principles §7](docs/development/engineering-principles.md#7-cost-and-providers)). *Review only.*
- **Logical properties and semantic tokens only,** and the design-system layer imports nothing from the app ([frontend §8](docs/frontend/architecture.md#8-the-design-system-layer)). *`check:classes` (logical properties, and raw or arbitrary values) and `lint` (the layer boundary); the choice of semantic role, review only.*
- **This is a public repository:** no private paths and no private task IDs ([documentation §6](docs/architecture/documentation.md#6-a-public-repository)). *Review only.*
- **Use the glossary's terms** ([glossary](docs/product/glossary.md)). *Review only.*
- **Use English** in the repository and in every worker message to the owner ([documentation §4](docs/architecture/documentation.md#4-writing-a-document), [workflow §1](docs/development/workflow.md#1-roles)). *Review only.*
- **Masaha is read only:** never write there ([harness §5](docs/development/harness.md#5-hooks)). *Hook H5, in local settings.*
- **When unsure whether something is architectural, escalate** ([workflow §8](docs/development/workflow.md#8-stop-rules)). *Review only.*

## Decision precedence

1. The owner's explicit instruction in the current session.
2. The task prompt.
3. The product decisions (a decision file wins over the PRD), the PRD, and the ADRs.
4. The rule documents in `docs/`.
5. The project skills, then sensible defaults. A plugin's skills rank below the project's skills.

If 1 or 2 conflicts with a product decision, an ADR, or a rule document, raise the conflict with the owner. Never apply it silently. A tool's own defaults, such as attribution lines, never override this order. Every override is stated.

## How a task runs

- The owner decides and gives the word to commit and to merge. A supervising session plans the tasks, writes their prompts, and verifies each stop. Workers plan, execute, and report ([workflow §1–2](docs/development/workflow.md#1-roles)).
- One task means one prompt, one branch, and one pull request. A private workspace holds task plans and reports, and the prompt names the stops and the report path. Stop at every stop the prompt names.
- A recurring mistake is fixed in the harness, not only in the code ([harness §7](docs/development/harness.md#7-the-steering-loop)).

## Where to read what

- **Documentation map**: every document and when to read it → [docs/README.md](docs/README.md)
- **Product**: [PRD](docs/product/PRD.md), [product decisions](docs/product/decisions/README.md), [glossary](docs/product/glossary.md)
- **Architecture decisions** → [docs/architecture/adr/](docs/architecture/adr/README.md)
- **System overview** → [docs/architecture/system-overview.md](docs/architecture/system-overview.md)
- **Documentation rules** → [docs/architecture/documentation.md](docs/architecture/documentation.md)
- **Workflow**: roles, Git, pull requests, the Definition of Done, stop rules → [docs/development/workflow.md](docs/development/workflow.md)
- **Harness**: guides, sensors, hooks, the steering loop → [docs/development/harness.md](docs/development/harness.md)
- **Engineering principles** → [docs/development/engineering-principles.md](docs/development/engineering-principles.md)
- **Testing** → [docs/development/testing.md](docs/development/testing.md)
- **Backend** → [conventions](docs/backend/conventions.md), [security](docs/backend/security.md), [API contract](docs/api/api-contract.md), [shared package](docs/architecture/shared-package.md)
- **Frontend** → [architecture](docs/frontend/architecture.md), [localisation](docs/frontend/localisation.md)

## Skills

- `start-task`: at the start of a worker session that was given a prompt file.
- `open-pr`: on the owner's word to commit and open the pull request.
- `task-report`: at each stop the prompt names.

## Commands

Install, the local database, and every check command, each mapped to its sensor, are in [setup.md](docs/development/setup.md).

Run the checks that apply before each stop ([workflow §2](docs/development/workflow.md#2-a-task)).

---

> Update this file only when a stable, project-wide fact changes, and keep it near 100 lines.
