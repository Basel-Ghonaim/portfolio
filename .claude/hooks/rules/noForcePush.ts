import { absolutePath, gitCall } from '../shellCommand.ts';
import type { Rule } from './rule.ts';

// H2: no forced push of any kind, and no push to main (docs/development/workflow.md §4).

const REASON =
  'H2: this forces a push, or pushes to main. Add a new commit, then push your branch and open a pull request (docs/development/workflow.md §4).';

const FORCE = /^--(force|force-with-lease|force-if-includes)(=|$)/;
// Options that push every branch, main included; --mirror also forces.
const EVERY_BRANCH = new Set(['--mirror', '--all', '--branches']);
const PUSH_OPTIONS_WITH_VALUE = new Set([
  '-o',
  '--push-option',
  '--repo',
  '--receive-pack',
  '--exec',
]);

const isMain = (ref: string) => ref === 'main' || ref === 'refs/heads/main';

export const noForcePush: Rule = ({ commands }, context) => {
  for (const command of commands) {
    const call = gitCall(command);
    if (call?.subcommand !== 'push') continue;

    const positional: string[] = [];
    for (let index = 0; index < call.args.length; index += 1) {
      const arg = call.args[index] ?? '';
      if (FORCE.test(arg) || EVERY_BRANCH.has(arg) || /^-[A-Za-z]*f[A-Za-z]*$/.test(arg)) {
        return { decision: 'deny', reason: REASON };
      }
      if (PUSH_OPTIONS_WITH_VALUE.has(arg)) index += 1;
      else if (!arg.startsWith('-')) positional.push(arg);
    }

    const directory = absolutePath(context.cwd, call.directory ?? '.');
    const currentBranch = () => context.currentBranch(directory);
    const [, ...refspecs] = positional;

    // A bare `git push`, or `git push <remote>`, pushes the current branch.
    if (refspecs.length === 0 && currentBranch() === 'main') {
      return { decision: 'deny', reason: REASON };
    }
    for (const refspec of refspecs) {
      if (refspec.startsWith('+')) return { decision: 'deny', reason: REASON };
      const colon = refspec.lastIndexOf(':');
      if (colon !== -1) {
        if (isMain(refspec.slice(colon + 1))) return { decision: 'deny', reason: REASON };
        continue;
      }
      // With no `:`, the source names the destination too: HEAD and @ are the current branch.
      const source = refspec === 'HEAD' || refspec === '@' ? currentBranch() : refspec;
      if (source !== undefined && isMain(source)) return { decision: 'deny', reason: REASON };
    }
  }
  return undefined;
};
