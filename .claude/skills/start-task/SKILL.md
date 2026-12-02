---
name: start-task
description: Use at the very start of a worker session on the portfolio that was given a task prompt file, before any planning or change. Checks the start state, reads what the task needs, then either writes the plan and stops, or follows the approved plan the prompt points to.
---

# Start a task

This is a runbook, not a source of truth. Each step links the section that owns its rule, and if this file and a document disagree, the document wins.

1. **Read the prompt file whole.** It is the task: its scope, what to read, its stops, the paths of the plan and the report, and any cap on sub-agents ([workflow §2](../../../docs/development/workflow.md#2-a-task)).
2. **Check the start state the prompt gives:** the branch and its commit, `main` equal to `origin/main` after `git fetch`, and a clean `git status`. If anything differs, stop and report it ([workflow §8](../../../docs/development/workflow.md#8-stop-rules)).
3. **Read** `CLAUDE.md`, the [workflow](../../../docs/development/workflow.md), and the [documentation map](../../../docs/README.md). Then read each document whose "read it when" line matches the task ([workflow §3](../../../docs/development/workflow.md#3-reading-before-work)).
4. **Plan, or follow the approved plan:**
   - **If the prompt names a plan stop,** write the plan to the path the prompt gives, covering what the prompt asks. Then stop and wait for the owner's approval, and change nothing in the repository before it comes.
   - **Otherwise,** follow the approved plan the prompt points to.
5. **Cut the branch** from the latest `main` once the plan is approved. Name it `<type>/<short-name>` ([workflow §4](../../../docs/development/workflow.md#4-branches-and-commits)).
6. **Keep to the prompt's scope** and to its cap on sub-agents. At every stop the prompt names, follow `task-report`.
