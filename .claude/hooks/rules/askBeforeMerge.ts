import { ghCall } from '../shellCommand.ts';
import type { Rule } from './rule.ts';

// H4: merging, enabling auto-merge, and moving main directly need the owner's word
// (docs/development/workflow.md §5).

const REASON =
  "H4: merging needs the owner's word. Confirm only if the owner has given it (docs/development/workflow.md §5).";

// What a `gh api` call merges or moves: a pull request's merge route, the merges route, main's ref,
// the merge mutations, and a GraphQL query read from a file, which the hook cannot see.
const MERGES = [
  /(^|\/)pulls\/\d+\/merge\b/,
  /(^|\/)merges\/?(\?|$)/,
  /(^|\/)git\/refs\/heads\/main\b/,
  /\b(mergePullRequest|enablePullRequestAutoMerge|mergeBranch)\b/,
  /(^|[^\w])query=@/,
];

export const askBeforeMerge: Rule = ({ commands }) => {
  for (const command of commands) {
    const gh = ghCall(command);
    if (gh?.area === 'pr' && gh.action === 'merge') return { decision: 'ask', reason: REASON };
    if (
      gh?.area === 'api' &&
      (gh.args.some((arg) => MERGES.some((pattern) => pattern.test(arg))) ||
        (gh.action === 'graphql' && gh.args.includes('--input')))
    ) {
      return { decision: 'ask', reason: REASON };
    }
  }
  return undefined;
};
