import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { runHook } from './hookIo.ts';
import type { HookInput } from './hookIo.ts';
import { askBeforeMerge } from './rules/askBeforeMerge.ts';
import { noAttribution } from './rules/noAttribution.ts';
import { noForcePush } from './rules/noForcePush.ts';
import type { Context, Verdict } from './rules/rule.ts';
import { stageByPath } from './rules/stageByPath.ts';
import { parseCommandLine } from './shellCommand.ts';

// Hooks H1–H4, for the Bash and PowerShell tools (docs/development/harness.md §5). Every rule sees
// the whole line; the most restrictive verdict wins: deny, then ask.

const SHELL_RULES = [stageByPath, noForcePush, noAttribution, askBeforeMerge];

/** One line of git's output, run in `directory`, or undefined if git fails there. */
function gitLine(directory: string, args: string[]): string | undefined {
  try {
    return execFileSync('git', ['-C', directory, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return undefined;
  }
}

export const localContext = (cwd: string): Context => ({
  cwd,
  currentBranch: (directory) => gitLine(directory, ['branch', '--show-current']),
  repositoryRoot: (directory) => gitLine(directory, ['rev-parse', '--show-toplevel']),
  readFile: (path) => {
    try {
      return readFileSync(path, 'utf8');
    } catch {
      return undefined;
    }
  },
});

/** The verdict on one shell tool call, or undefined to let it run. */
export function decideShell(input: HookInput, context: Context): Verdict | undefined {
  const raw = input.tool_input?.command;
  if (typeof raw !== 'string') throw new Error('the tool call has no command');
  const line = { raw, commands: parseCommandLine(raw, context.cwd) };
  const verdicts = SHELL_RULES.map((rule) => rule(line, context)).filter(
    (verdict) => verdict !== undefined,
  );
  return verdicts.find((verdict) => verdict.decision === 'deny') ?? verdicts[0];
}

/** The hook's entry, which `run.mjs` calls. */
export function main(): void {
  runHook((input) => decideShell(input, localContext(input.cwd ?? process.cwd())));
}

if (import.meta.main) main();
