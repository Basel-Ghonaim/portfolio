// Runs one hook entry for Claude Code, and blocks the tool call when the hook cannot run: a syntax
// error, a missing module, or anything else thrown while it loads or decides
// (docs/development/harness.md §5). Exit code 2 is the one that blocks a PreToolUse call; any other
// failure would let the call through. Plain JavaScript that imports only Node itself, so it loads
// even when the hook it runs does not.

import process from 'node:process';
import { URL } from 'node:url';

const ENTRIES = new Set(['guardShell', 'guardReadOnlyFolder']);

const [entry = '', ...args] = process.argv.slice(2);

try {
  if (!ENTRIES.has(entry)) throw new Error(`unknown hook entry "${entry}"`);
  const hook = await import(new URL(`./${entry}.ts`, import.meta.url).href);
  if (typeof hook.main !== 'function') throw new Error(`${entry}.ts exports no main()`);
  hook.main(args);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(
    `A safety hook could not run, so the call is blocked (${message}). Fix the hook in .claude/hooks/, then retry.\n`,
  );
  process.exit(2);
}
