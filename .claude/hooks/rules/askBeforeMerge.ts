import { ghCall } from '../shellCommand.ts';
import type { Rule } from './rule.ts';

// H4: merging, and enabling auto-merge, need the owner's word (docs/development/workflow.md §5).

const REASON =
  "H4: merging needs the owner's word. Confirm only if the owner has given it (docs/development/workflow.md §5).";

const MERGE_ROUTE = /(^|\/)pulls\/\d+\/merge\b/;

export const askBeforeMerge: Rule = ({ commands }) => {
  for (const command of commands) {
    const gh = ghCall(command);
    if (gh?.area === 'pr' && gh.action === 'merge') return { decision: 'ask', reason: REASON };
    if (
      gh?.area === 'api' &&
      gh.args.some((arg) => arg.includes('enablePullRequestAutoMerge') || MERGE_ROUTE.test(arg))
    ) {
      return { decision: 'ask', reason: REASON };
    }
  }
  return undefined;
};
