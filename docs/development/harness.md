# The Harness

This document covers how agents are steered on this project: the guides that shape their work before they act, the sensors that check it afterwards, the hooks that block what must never happen, and the loop that improves all three. It is the one home of every sensor's status and trigger. The roles themselves are defined in [workflow §1](workflow.md#1-roles).

## 1. What the harness is

A coding agent works inside a harness: everything around the model that makes good work likely and catches the rest ([Böckeler, "Harness engineering for coding agent users", martinfowler.com, 2026](https://www.martinfowler.com/articles/harness-engineering.html)).

- **Guides** (feedforward) steer the agent before it acts: `CLAUDE.md`, the documents, the skills, and each task's prompt.
- **Sensors** (feedback) observe the work after the agent acts: hooks, check scripts, lint, tests, CI jobs, and review.
- **Computational** sensors, such as checks and tests, are fast and deterministic, so they run on every change. **Inferential** sensors, such as review by a person or an agent, bring judgement, and are used where a check cannot decide.

Guides without sensors are rules that no one checks, and sensors without guides let the same mistake recur. Each important rule therefore has both.

## 2. Who steers

- The **owner** steers. They decide which mistakes matter and approve every change to the harness.
- The **supervising session** writes the guide each task needs, its prompt, and is the first inferential sensor at every stop.
- **Workers** run the sensors before each stop and report what they ran.

The author's self-check never replaces the supervisor's and the owner's review: writing the work and evaluating it stay separate. **Review only.**

## 3. Guides

| Guide | Steers |
|---|---|
| [`CLAUDE.md`](../../CLAUDE.md) | Every session: the mission, the non-negotiable rules, and where to read |
| The [documentation map](../README.md) | Which documents a task reads |
| The PRD, the product decisions, the glossary, and the ADRs | What to build, and the terms to use |
| The rule documents | How each part is built |
| The [skills](../README.md#agent-skills) | The procedures every task repeats |
| The task prompt, in the private workspace | One task's scope, reading, stops, and report path |

## 4. Sensors

Every non-negotiable rule in the documents names its enforcement: one of the sensors below with its status, or **review only**. Review-only rules are the candidates for new checks. A sensor is **active** or **planned**, and a planned sensor's trigger is given here and nowhere else.

| Sensor | Checks | Status |
|---|---|---|
| Hooks H1–H5 | See [§5](#5-hooks) | **active**; H5 once set up in local settings |
| `lint` | Zone and design-system boundaries (every file in a zone), the API’s layers (every module file named for its layer), import rules for static and dynamic imports, cycles, no `any`, naming where a rule exists; any warning fails it | **active** |
| `format:check` | Prettier formatting, for everything but Markdown | **active** |
| `typecheck` | TypeScript in every workspace, the catalogues' shape included | **active** |
| `test:unit`, `test:component`, `test:api`, `test:e2e` | The lanes of [testing](testing.md); `test:unit` also fails when a test file matches no lane | **active** |
| `check:classes` | Logical properties only, in Tailwind classes, CSS properties, and camel-case inline style keys; and no arbitrary value, raw colour, or raw font family outside the design-system layer ([frontend §8](../frontend/architecture.md#8-the-design-system-layer)) | **active** |
| `check:links` | Every relative link, image path, and anchor in Markdown, and every document path cited in any other text file of the repository: code, configuration, workflows, and dotfiles ([documentation §8](../architecture/documentation.md#8-links)) | **active** |
| `check:conflicts` | Merge-conflict markers anywhere in the repository | **active** |
| `build` | A production build of every workspace | **active** |
| `db:migrate` | The migrations apply from scratch, with no drift from the schema ([backend §6](../backend/conventions.md#6-data-conventions)) | **active** |
| `budget` | The public site's initial JavaScript is at most 150 KB gzip ([frontend §9](../frontend/architecture.md#9-performance)) | **active** |
| `audit` | `npm audit` fails on high or critical vulnerabilities ([security §9](../backend/security.md#9-dependencies-and-backups)) | **active** |
| `lighthouse` | A lab performance report; not blocking until the release check | **active** |
| Weekly workflow | Firefox and WebKit, Lighthouse, and a full audit | **active** |
| Package `exports` | No deep imports into the [shared package](../architecture/shared-package.md) | **active** |
| `.gitattributes` | LF line endings in the repository | **active** |
| CodeQL, with its weekly full scan; secret scanning with push protection | Code security; leaked keys and credentials ([security §6](../backend/security.md#6-secrets-and-logs)) | **active**: CodeQL's default setup, on every pull request and weekly |
| Dependabot | Vulnerable and outdated dependencies | **active**: its file, its alerts, and its security updates |
| Branch protection on `main` | Pull requests only, with the [required checks](setup.md#7-what-ci-runs) passing on an up-to-date branch; no bypass, no force push, no deletion | **active** |
| Post-deploy smoke test | `/health`, both home pages, `lang`, `dir`, and the share tags, after each production deployment ([ADR 0008](../architecture/adr/0008-testing-and-ci-cd.md#deployment-cd); [deployment](deployment.md)) | **active** for `/health`, both home pages, `lang`, and `dir`; the share tags planned: when the server first injects them |
| Worker self-check | The prompt's checks and the [Definition of Done](workflow.md#6-definition-of-done) | **active** |
| Supervisor review | Each stop, against the prompt and the rules | **active** |
| Owner review | Decisions, and the word to commit and to merge | **active** |

The CI jobs run on every pull request, and branch protection requires them, except `lighthouse`. The commands that run each sensor, and what CI runs, are in [setup](setup.md#6-checks).

## 5. Hooks

These are Claude Code hooks. Each one inspects an agent's tool call before it runs, and either blocks it or asks the human. They match every shell tool (Bash and PowerShell), and H5 also matches the tools that write files. Hooks bind agents only; branch protection is the backstop on the server.

| # | Blocks | Response | Lives in |
|---|---|---|---|
| H1 | Staging or committing everything: `git add` or `git stage` with `-A`, `--all`, `-u`, `.`, or a path that names the repository’s root; `git commit -a`, or `git commit` with such a path | Deny: "Stage by path: `git add <path>`" | the committed `.claude/settings.json` |
| H2 | Any forced push (`--force`, `-f`, `--force-with-lease`, a `+` refspec, `--mirror`), a push of every branch (`--all`), and any push to `main`, `HEAD` and `@` included while `main` is checked out | Deny: "Add a new commit, then push your branch and open a pull request" | the committed `.claude/settings.json` |
| H3 | A commit, merge, tag, or note message, or a pull-request, review, issue, or `gh api` body, with a tool's `Co-Authored-By` trailer or a "Generated with" line | Deny: "Remove the attribution line ([workflow §4](workflow.md#4-branches-and-commits))" | the committed `.claude/settings.json` |
| H4 | `gh pr merge`, enabling auto-merge, and a merge or a move of `main` through `gh api` | **Ask**: the human confirms, which gives the owner's word | the committed `.claude/settings.json` |
| H5 | Writes under the Masaha folder, and `git` commands run there | Deny: "Masaha is a read-only reference: copy into this repository instead" | the local, untracked `.claude/settings.local.json`, because the path is specific to one machine |

The hooks are scripts in `.claude/hooks/`, run by Node through `run.mjs`: `guardShell.ts` runs H1–H4, and `guardReadOnlyFolder.ts` runs H5 with the folder as its argument. One parser reads Bash and PowerShell lines alike, so a rule sees every command of a line, whatever its quoting or chaining: a subshell, a substitution, a group, a command after a keyword or a wrapper such as `env` or `xargs`, and a script handed to `bash -c` or `pwsh -Command`. A hook that cannot read a call asks the human; a hook that cannot load or run at all blocks the call, because `run.mjs` exits with code 2. Neither lets a call through in silence. Git aliases and abbreviated long options are not resolved. Their unit and process tests run in `test:unit`. The `attribution` setting in `.claude/settings.json`, set to empty strings, keeps Claude Code from adding its own lines: it is H3's guide, and H3 is its sensor. H5 is exact for the tools that write files, and best-effort for shell commands, which it judges by their write commands and redirections, and which it does not follow through relative paths; [setup §9](setup.md#9-hook-h5-locally) shows how to set it up. H3 checks a line in the agent's own tool call. It is not the CI commit-message linting that [ADR 0008](../architecture/adr/0008-testing-and-ci-cd.md) rejects.

## 6. Rules for sensors

- **Every non-negotiable rule names its enforcement**: a sensor with its status, or *review only*. **Review only.**
- **Checks state the fix.** Every check script, lint rule, and hook prints what failed, where (file and line), and how to fix it, in words an agent can act on. This applies to each check as it is built. **Review only.**
- **A sensor checks something real** from the day it is added. A job that cannot fail is not a sensor. **Review only.**
- **Keep quality left.** First a hook at the tool call, then local checks before a push, CI on every pull request, the smoke test after each deployment, and the weekly workflow. The earlier a sensor fires, the cheaper the fix.

## 7. The steering loop

When a mistake recurs, it is fixed **in the harness**, not only in the code. The fix is a rule in its owning document, a check, a hook, or a skill, so that the mistake becomes unlikely or impossible the next time. The pull request that changes the harness says which. Review-only rules that keep being broken are the first candidates for a check. **Review only.**

## 8. Keeping the harness coherent

- **A rule and its sensor change together**, in the same pull request. [§4](#4-sensors) and [§5](#5-hooks) are updated whenever a sensor is added or changes status.
- **Skills are runbooks.** They own no facts, and each step links the section that owns its rule. If a skill and a document disagree, the document wins.
- **`CLAUDE.md` stays a short map** ([documentation §4](../architecture/documentation.md#4-writing-a-document)).

**Review only.**
