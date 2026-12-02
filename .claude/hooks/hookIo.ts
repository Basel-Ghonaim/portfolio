import { readFileSync } from 'node:fs';

import type { Verdict } from './rules/rule.ts';

// What Claude Code sends a PreToolUse hook on stdin, and how the hook answers
// (docs/development/harness.md §5).

export type HookInput = {
  tool_name?: string;
  tool_input?: { command?: unknown; file_path?: unknown; notebook_path?: unknown };
  cwd?: string;
};

/** The hook's input, read from stdin. */
export function readHookInput(): HookInput {
  return JSON.parse(readFileSync(0, 'utf8')) as HookInput;
}

/** The JSON that gives Claude Code a verdict; no output at all lets the call run. */
export function verdictOutput(verdict: Verdict): string {
  return JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: verdict.decision,
      permissionDecisionReason: verdict.reason,
    },
  });
}

/** Runs a hook: its verdict, if any, on stdout; any error asks the human, never passes in silence. */
export function runHook(decide: (input: HookInput) => Verdict | undefined): void {
  let verdict: Verdict | undefined;
  try {
    verdict = decide(readHookInput());
  } catch (error) {
    verdict = {
      decision: 'ask',
      reason: `A safety hook could not check this call (${(error as Error).message}). Confirm only if it is safe.`,
    };
  }
  if (verdict) process.stdout.write(`${verdictOutput(verdict)}\n`);
}
