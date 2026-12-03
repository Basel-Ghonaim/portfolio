import { absolutePath, gitCall } from '../shellCommand.ts';
import type { Context, Rule } from './rule.ts';

// H1: never stage everything (docs/development/workflow.md §4).

const REASON =
  'H1: this stages or commits everything. Stage by path: `git add <path>`, then check `git status` (docs/development/workflow.md §4).';

// `git stage` is git's own name for `git add`.
const ADD = new Set(['add', 'stage']);
const STAGE_ALL_OPTIONS = new Set(['-A', '--all', '--no-ignore-removal', '-u', '--update']);
const EVERY_PATH = new Set(['.', ':/', ':/*', '*', ':(top)', ':(top)*']);
const ADD_OPTIONS_WITH_VALUE = new Set(['--chmod', '--pathspec-from-file']);
// git commit options whose value is the next token, so a message such as "-a" is never a flag.
const COMMIT_OPTIONS_WITH_VALUE = new Set([
  '-m',
  '--message',
  '-F',
  '--file',
  '-C',
  '--reuse-message',
  '-c',
  '--reedit-message',
  '-t',
  '--template',
  '--author',
  '--date',
  '--trailer',
  '--fixup',
  '--squash',
  '--cleanup',
  '--pathspec-from-file',
]);

/** Whether a short-option cluster such as `-am` holds `letter`. */
const clusterHas = (arg: string, letter: string) =>
  /^-[A-Za-z]+$/.test(arg) && arg.slice(1).includes(letter);

const comparable = (path: string) => path.toLowerCase().replace(/\/+$/, '');

/** Whether a pathspec names every file: `.`, `:/`, or the repository's root (or above it). */
function namesEverything(pathspec: string, directory: string, context: Context): boolean {
  const slashed = pathspec.replaceAll('\\', '/');
  const spec = slashed.replace(/([^:])\/+$/, '$1');
  if (EVERY_PATH.has(slashed) || EVERY_PATH.has(spec)) return true;
  const root = context.repositoryRoot(directory);
  if (root === undefined) return false;
  const target = comparable(absolutePath(directory, spec));
  const top = comparable(absolutePath(directory, root));
  return top === target || top.startsWith(`${target}/`);
}

/** A command's pathspecs: its arguments that are neither options nor an option's value. */
function pathspecsOf(
  args: string[],
  withValue: Set<string>,
): { options: string[]; paths: string[] } {
  const options: string[] = [];
  const paths: string[] = [];
  let afterSeparator = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? '';
    if (afterSeparator || !arg.startsWith('-')) paths.push(arg);
    else if (arg === '--') afterSeparator = true;
    else {
      options.push(arg);
      if (withValue.has(arg)) index += 1;
    }
  }
  return { options, paths };
}

export const stageByPath: Rule = ({ commands }, context) => {
  for (const command of commands) {
    const call = gitCall(command);
    if (call === undefined) continue;
    const directory = absolutePath(context.cwd, call.directory ?? '.');

    if (ADD.has(call.subcommand)) {
      const { options, paths } = pathspecsOf(call.args, ADD_OPTIONS_WITH_VALUE);
      if (
        options.some(
          (arg) => STAGE_ALL_OPTIONS.has(arg) || clusterHas(arg, 'A') || clusterHas(arg, 'u'),
        ) ||
        paths.some((path) => namesEverything(path, directory, context))
      ) {
        return { decision: 'deny', reason: REASON };
      }
    }
    if (call.subcommand === 'commit') {
      const { options, paths } = pathspecsOf(call.args, COMMIT_OPTIONS_WITH_VALUE);
      if (
        options.some((arg) => arg === '--all' || clusterHas(arg, 'a')) ||
        paths.some((path) => namesEverything(path, directory, context))
      ) {
        return { decision: 'deny', reason: REASON };
      }
    }
  }
  return undefined;
};
