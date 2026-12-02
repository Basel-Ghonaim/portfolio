import { absolutePath, gitCall } from '../shellCommand.ts';
import type { Rule } from './rule.ts';

// H2: no forced push of any kind, and no push to main (docs/development/workflow.md §4).

const REASON =
  'H2: this forces a push, or pushes to main. Add a new commit, then push your branch and open a pull request (docs/development/workflow.md §4).';

const FORCE = /^--(force|force-with-lease|force-if-includes)(=|$)/;
const PUSH_OPTIONS_WITH_VALUE = new Set([
  '-o',
  '--push-option',
  '--repo',
  '--receive-pack',
  '--exec',
]);

/** Whether a refspec's destination is main. */
const targetsMain = (refspec: string) => {
  const destination = refspec.includes(':') ? refspec.slice(refspec.lastIndexOf(':') + 1) : refspec;
  return destination === 'main' || destination === 'refs/heads/main';
};

export const noForcePush: Rule = ({ commands }, context) => {
  for (const command of commands) {
    const call = gitCall(command);
    if (call?.subcommand !== 'push') continue;

    const positional: string[] = [];
    for (let index = 0; index < call.args.length; index += 1) {
      const arg = call.args[index] ?? '';
      if (FORCE.test(arg) || /^-[A-Za-z]*f[A-Za-z]*$/.test(arg)) {
        return { decision: 'deny', reason: REASON };
      }
      if (PUSH_OPTIONS_WITH_VALUE.has(arg)) index += 1;
      else if (!arg.startsWith('-')) positional.push(arg);
    }

    const [, ...refspecs] = positional;
    if (refspecs.some((refspec) => refspec.startsWith('+') || targetsMain(refspec))) {
      return { decision: 'deny', reason: REASON };
    }
    // A bare `git push`, or `git push <remote>`, pushes the current branch.
    if (refspecs.length === 0) {
      const directory = absolutePath(context.cwd, call.directory ?? '.');
      if (context.currentBranch(directory) === 'main') return { decision: 'deny', reason: REASON };
    }
  }
  return undefined;
};
