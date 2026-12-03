import { runHook } from './hookIo.ts';
import type { HookInput } from './hookIo.ts';
import type { Verdict } from './rules/rule.ts';
import { absolutePath, gitCall, parseCommandLine } from './shellCommand.ts';

// H5: a folder is a read-only reference (docs/development/harness.md §5). The folder arrives as the
// first argument, from the local, untracked settings, so no machine's path is committed. The write
// tools are checked exactly; shell commands are checked by their write verbs and operators, which is
// best-effort. Reading in the folder stays allowed.

const REASON = 'H5: Masaha is a read-only reference: copy into this repository instead.';

const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const WRITE_PROGRAMS = new Set([
  'tee',
  'cp',
  'mv',
  'rm',
  'rmdir',
  'mkdir',
  'touch',
  'ln',
  'chmod',
  'set-content',
  'add-content',
  'out-file',
  'new-item',
  'remove-item',
  'copy-item',
  'move-item',
  'rename-item',
  'clear-content',
]);
// Redirections that write nowhere, so they never count as a write.
const DISCARDED_OUTPUT = /\d?>\s*(\/dev\/null|\$null|&\d)/g;

/** A path in one spelling: lowercase, forward slashes, `/c/…` as `c:/…`, no trailing slash. */
export function normalizePath(path: string): string {
  return path
    .replaceAll('\\', '/')
    .toLowerCase()
    .replace(/^\/([a-z])(\/|$)/, '$1:/')
    .replace(/\/+$/, '');
}

/** Whether `path` is `folder` or inside it. */
export const isInside = (path: string, folder: string) => {
  const target = normalizePath(path);
  const root = normalizePath(folder);
  return target === root || target.startsWith(`${root}/`);
};

/** Whether `text` names `folder` (or a path inside it) in any spelling. */
export function namesFolder(text: string, folder: string): boolean {
  const spelled = text
    .replaceAll('\\', '/')
    .toLowerCase()
    .replace(/(^|[\s'"=(])\/([a-z])\//g, '$1$2:/');
  const root = normalizePath(folder);
  let index = spelled.indexOf(root);
  while (index !== -1) {
    const after = spelled.charAt(index + root.length);
    if (!/[a-z0-9_.-]/.test(after)) return true;
    index = spelled.indexOf(root, index + 1);
  }
  return false;
}

/** The verdict on one tool call, or undefined to let it run. */
export function decideReadOnly(input: HookInput, folder: string): Verdict | undefined {
  const tool = input.tool_name ?? '';
  const cwd = input.cwd ?? process.cwd();

  if (WRITE_TOOLS.has(tool)) {
    const path = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
    return typeof path === 'string' && isInside(absolutePath(cwd, path), folder)
      ? { decision: 'deny', reason: REASON }
      : undefined;
  }

  const raw = input.tool_input?.command;
  if (typeof raw !== 'string') return undefined;
  const commands = parseCommandLine(raw, cwd);

  // Any git command run in the folder.
  for (const command of commands) {
    const call = gitCall(command);
    if (command.program !== 'git') continue;
    const directory = absolutePath(cwd, call?.directory ?? command.directory ?? '.');
    if (isInside(directory, folder)) return { decision: 'deny', reason: REASON };
  }

  // A write, on a line that names the folder or runs inside it.
  const inFolder =
    namesFolder(raw, folder) ||
    isInside(cwd, folder) ||
    commands.some(
      (command) => command.directory !== undefined && isInside(command.directory, folder),
    );
  const writes =
    raw.replace(DISCARDED_OUTPUT, '').includes('>') ||
    commands.some(
      (command) =>
        WRITE_PROGRAMS.has(command.program) ||
        (command.program === 'sed' &&
          command.args.some((arg) => /^-[a-z]*i/.test(arg) || arg.startsWith('--in-place'))),
    );
  return inFolder && writes ? { decision: 'deny', reason: REASON } : undefined;
}

/** The hook's entry, which `run.mjs` calls with the folder as its first argument. */
export function main(args: string[]): void {
  const [folder] = args;
  runHook((input) => {
    if (folder === undefined || folder === '') {
      throw new Error(
        'the read-only folder is missing from the hook command in settings.local.json',
      );
    }
    return decideReadOnly(input, folder);
  });
}

// Run directly, as a local settings file written before `run.mjs` existed runs it.
if (import.meta.main) main(process.argv.slice(2));
