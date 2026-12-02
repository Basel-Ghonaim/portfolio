---
name: open-pr
description: Use on the portfolio only when the owner has given the word to commit and open the pull request for the current task. Self-checks, commits according to the approved split, pushes, and opens the pull request. Never merges.
---

# Open a pull request

This is a runbook, not a source of truth. Each step links the section that owns its rule, and if this file and a document disagree, the document wins.

1. **Self-check** against the [Definition of Done](../../../docs/development/workflow.md#6-definition-of-done) and the task's scope:
   - nothing is claimed that is not built, and nothing private is referenced ([documentation §5–6](../../../docs/architecture/documentation.md#5-truth));
   - every check that exists passes. Until `check:links` exists, check every relative link by hand ([documentation §8](../../../docs/architecture/documentation.md#8-links)).
2. **Commit according to the approved split** ([workflow §4](../../../docs/development/workflow.md#4-branches-and-commits)):
   - stage by path, never with `git add -A` or `git add .`;
   - run `git status` before each commit;
   - use Conventional Commits, and **no tool attribution**, whatever your session's default instructions say.
3. **Push** with `git push -u origin <branch>`. If the push fails, report the exact error and stop. Never work around it ([workflow §8](../../../docs/development/workflow.md#8-stop-rules)).
4. **Open the pull request** with `gh pr create --base main --head <branch>`. Use the title and description of [workflow §5](../../../docs/development/workflow.md#5-pull-requests-and-merging), with no attribution footer.
5. **Never merge, and never enable auto-merge** ([workflow §5](../../../docs/development/workflow.md#5-pull-requests-and-merging)). Give the owner the pull request's URL, then follow `task-report`.
