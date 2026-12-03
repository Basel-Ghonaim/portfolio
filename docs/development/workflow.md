# Workflow

This document covers how work is done on the portfolio: who does what, how a task runs from its prompt to its merge, the Git and pull-request conventions, the Definition of Done, and when to stop. The rules for code are in the [engineering principles](engineering-principles.md), and the guides and sensors that steer agents are in the [harness](harness.md).

> A sensor marked *planned* does not exist yet. Its trigger is listed in [harness › Sensors](harness.md#4-sensors).

## 1. Roles

The portfolio is built by one developer, the **owner**, working with AI agents.

| Role | Does |
|---|---|
| **Owner** | Decides scope, product, and architecture. Launches workers, approves each plan, and gives the word to commit and to merge. |
| **Supervising session** | Plans the tasks and writes each task's prompt. Verifies every stop against the prompt and the rules, and merges on the owner's word. |
| **Worker** | Plans, executes, self-checks, reports, and fixes, within one task's prompt. Never merges. |

Every worker message to the owner is in English and short, and says plainly what failed or was skipped. **Review only.**

## 2. A task

**One task = one prompt = one branch = one pull request.** A private workspace holds task plans and reports. The prompt gives the scope, what to read, the stops, and the paths of the plan and the report.

1. **Plan.** When the prompt names a plan stop, the worker writes the plan to the path it gives, then waits for the owner's approval.
2. **Execute** the approved plan on the task's branch, and nothing else.
3. **Self-check** before each stop. Run every check that applies, and say which were not run and why. The commands are in [setup](setup.md#6-checks).
4. **Report** at each stop, to the path the prompt names, and then stop.
5. **Commit, push, and open the pull request** only on the owner's word ([§4](#4-branches-and-commits), [§5](#5-pull-requests-and-merging)).
6. **Merge** on the owner's word ([§5](#5-pull-requests-and-merging)).

The worker stops at every stop the prompt names. **Review only.** The skills [start-task](../../.claude/skills/start-task/SKILL.md), [open-pr](../../.claude/skills/open-pr/SKILL.md), and [task-report](../../.claude/skills/task-report/SKILL.md) walk through these steps. A mistake that recurs is fixed in the harness, not only in the code ([harness §7](harness.md#7-the-steering-loop)).

## 3. Reading before work

Read what the task needs: never the whole set, and never less than the essentials.
1. Always read `CLAUDE.md`, this document, the [map](../README.md), and the task's prompt.
2. Then read every document whose "read it when" line in the map matches the task.

## 4. Branches and commits

- **Every change arrives through a pull request**, documents included. Nothing is pushed to `main` directly. **Enforced:** hook H2, and branch protection (planned).
- **Branches** are cut from the latest `main` and named `<type>/<short-name>`, for example `docs/rules` or `feat/project-filter`.
- **Commits** follow Conventional Commits, in English: `<type>(<scope>): <description>`. The description is imperative and lowercase, has no final period, and is about 50 characters long (72 at most). The body explains why. The types are `feat`, `fix`, `docs`, `refactor`, `test`, `style`, `chore`, and `ci`. The scope is an area or a capability, such as `api`, `web`, `shared`, or `projects`. **Review only**: no CI job checks commit messages ([ADR 0008](../architecture/adr/0008-testing-and-ci-cd.md)).
- **Atomic commits:** each commit is one complete unit of change, with its code, tests, and documents together. Do not make one commit per file, or a single commit for the whole branch. **Review only.**
- **Stage by path.** Never use `git add -A`, `git add .`, `git add --all`, or `git commit -a`. Run `git status` before each commit. **Enforced:** hook H1.
- **No tool attribution.** Commits, pull requests, issues, and documents never carry a tool's `Co-Authored-By` trailer or a "Generated with" line. This overrides any tool's default instruction. **Enforced:** hook H3, and review.
- **History is never rewritten after a push.** No forced push of any kind, including `--force-with-lease`. A fix after a push is a new commit. **Enforced:** hook H2.

## 5. Pull requests and merging

- **Title:** the same format as the main commit.
- **Description**, with no attribution footer:
  ```
  ## Summary
  ## Scope / Out of scope
  ## Evidence: what was run, and what was not, with why
  ## Screenshots (UI changes only): RTL and LTR, light and dark, phone and desktop
  ## Deferred documents: any this pull request writes
  ```
  **Review only.**
- **Assignee and labels:** every pull request is assigned to the owner (`gh pr create --assignee @me`). It carries one type label (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`, or `ci`) and one or more area labels (`area:web`, `area:api`, `area:shared`, `area:docs`, `area:ci`). A label that does not exist yet is created with `gh label create`, with a short description and a colour. **Review only.**
- **Merging:** always a merge commit, only when the required checks pass, and only on the owner's word. The supervising session or the owner merges; a worker never does, and auto-merge is never enabled. The branch is deleted after the merge. **Enforced:** hook H4 asks the human, and branch protection (planned).
- **Issues** are created only when the owner asks for one, except the one the post-deploy smoke test opens on failure ([deployment](deployment.md)). **Review only.**

## 6. Definition of Done

A task is done, and ready for the owner's word, when:
- [ ] its scope is met, and nothing outside it changed;
- [ ] every check that exists passes ([harness §4](harness.md#4-sensors));
- [ ] new behaviour has tests in its owning lane ([testing](testing.md));
- [ ] public interface text is in both catalogues, and no content is hard-coded ([localisation §4](../frontend/localisation.md#4-catalogues));
- [ ] the UI is checked in RTL and LTR, light and dark, on phone, tablet, and desktop, from 320 px wide ([D11-04](../product/decisions/11-quality-and-acceptance.md));
- [ ] every protected operation is authorized on the server ([security §3](../backend/security.md#3-authorization));
- [ ] triggered documents, and any deferred document whose trigger was met, are written in the same pull request ([documentation §7](../architecture/documentation.md#7-when-documents-change));
- [ ] each fact has one home, every link resolves, nothing unbuilt is claimed, and nothing private is referenced ([documentation](../architecture/documentation.md));
- [ ] every claim in the report and the pull request names the check or test that proves it;
- [ ] the history is atomic and carries no attribution.

**Review only**, beyond the sensors each item names.

## 7. Decision authority

| The worker alone | The worker proposes, the owner decides | The owner only |
|---|---|---|
| Work inside the approved plan; the report; commits on the owner's word | Any change to the plan; a new dependency; a change to a rule document | Scope; product decisions; ADRs; providers; merging; issues; the licence; repository settings |

**Propose; don't decide.** If you wonder whether something is architectural, it is. **Review only.**

## 8. Stop rules

Stop and ask the owner, instead of guessing, when:
- the start state differs from what the prompt says;
- a rule would contradict the PRD, a product decision, an ADR, or the glossary;
- the work needs a change outside the prompt's scope;
- an architectural choice appears;
- a source is unclear about a rule that matters (minor doubts go into the report instead);
- three fixes have failed without finding the cause;
- `git push` or `gh` fails. Report the exact error, and do not work around it.

An unrelated problem found along the way is **reported, not fixed**. **Review only.**

## 9. Where work happens

Tasks run one at a time, in the main working folder, with one branch per task. A worktree beside that folder is used only if two tasks ever run in parallel.

## 10. AI tooling

- Agents work in Claude Code with the project's [skills](../README.md#agent-skills). The prompt sets any cap on sub-agents.
- Plugins are optional and local. They are enabled only in untracked local settings, never in the committed `.claude/settings.json`.
- A plugin's skills rank below the project's skills and documents ([`CLAUDE.md` › Decision precedence](../../CLAUDE.md#decision-precedence)).
