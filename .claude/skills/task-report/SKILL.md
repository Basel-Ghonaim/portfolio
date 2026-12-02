---
name: task-report
description: Use on the portfolio at each stop a task prompt names (for example, a draft ready for review, or a pull request opened) to write that part of the task report, tell the owner, and stop.
---

# Write a report part

This is a runbook, not a source of truth. Each step links the section that owns its rule, and if this file and a document disagree, the document wins.

1. **Write to the report path the prompt names.** Add a new part, and never rewrite an earlier one. The report belongs to the private workspace, never to the repository ([documentation §6](../../../docs/architecture/documentation.md#6-a-public-repository)).
2. **Give, in this order:**
   1. the files, with their sizes and line counts;
   2. each check that was run, with its command and output, and each that was not, with why;
   3. each deviation from the approved plan, with its reason;
   4. the questions still open.
3. **After a pull request, also give:** `git log --oneline main..HEAD`, `git diff --name-status main...HEAD`, the pull request's URL and number, and the head SHA from `gh pr view --json headRefOid`.
4. **State failures and skips plainly.** Never present a planned check as one that ran ([documentation §5](../../../docs/architecture/documentation.md#5-truth)).
5. **Tell the owner,** in one short message in English, that the part is written and where. Then stop and wait ([workflow §2](../../../docs/development/workflow.md#2-a-task)).
