import { gitCall } from '../shellCommand.ts';
import type { Rule } from './rule.ts';

// H1: never stage everything (docs/development/workflow.md §4).

const REASON =
  'H1: this stages everything. Stage by path: `git add <path>`, then check `git status` (docs/development/workflow.md §4).';

const STAGE_EVERYTHING = new Set(['-A', '--all', '.', ':/', '*', './', ':/*']);
// git commit options whose value is the next token, so a message such as "-a" is never a flag.
const COMMIT_OPTIONS_WITH_VALUE = new Set([
  '-m',
  '--message',
  '-F',
  '--file',
  '-C',
  '-c',
  '-t',
  '--template',
  '--author',
  '--date',
]);

/** Whether a short-option cluster such as `-am` holds `letter`. */
const clusterHas = (arg: string, letter: string) =>
  /^-[A-Za-z]+$/.test(arg) && arg.slice(1).includes(letter);

export const stageByPath: Rule = ({ commands }) => {
  for (const command of commands) {
    const call = gitCall(command);
    if (call?.subcommand === 'add') {
      if (call.args.some((arg) => STAGE_EVERYTHING.has(arg) || clusterHas(arg, 'A'))) {
        return { decision: 'deny', reason: REASON };
      }
    }
    if (call?.subcommand === 'commit') {
      for (let index = 0; index < call.args.length; index += 1) {
        const arg = call.args[index] ?? '';
        if (arg === '--all' || clusterHas(arg, 'a')) return { decision: 'deny', reason: REASON };
        if (COMMIT_OPTIONS_WITH_VALUE.has(arg)) index += 1;
      }
    }
  }
  return undefined;
};
