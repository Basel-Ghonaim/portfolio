import { absolutePath, ghCall, gitCall, optionValues } from '../shellCommand.ts';
import type { Rule } from './rule.ts';

// H3: no tool attribution in a commit message, a pull request, or an issue
// (docs/development/workflow.md §4).

const REASON =
  'H3: the message carries a tool attribution line. Remove the attribution line (docs/development/workflow.md §4).';

const TOOLS = String.raw`claude|anthropic|copilot|openai|gpt|codex|cursor|gemini`;
// A Co-Authored-By trailer naming a tool or a bot, and any "generated with" line.
const ATTRIBUTION = new RegExp(
  String.raw`co-authored-by:[^\n]*(\b(${TOOLS})\b|\[bot\])|generated with`,
  'i',
);

const GH_WRITES = new Set(['create', 'edit', 'comment']);

export const noAttribution: Rule = ({ raw, commands }, context) => {
  const texts: string[] = [];
  for (const command of commands) {
    const git = gitCall(command);
    const gh = ghCall(command);
    const directory = absolutePath(context.cwd, git?.directory ?? command.directory ?? '.');
    if (git?.subcommand === 'commit') {
      texts.push(raw, ...readAll(optionValues(git.args, ['-F', '--file']), directory, context));
    } else if (gh && (gh.area === 'pr' || gh.area === 'issue') && GH_WRITES.has(gh.action)) {
      texts.push(raw, ...readAll(optionValues(gh.args, ['-F', '--body-file']), directory, context));
    }
  }
  return texts.some((text) => ATTRIBUTION.test(text))
    ? { decision: 'deny', reason: REASON }
    : undefined;
};

/** The text of each file named, from `directory`. Standard input (`-`) is already in the line. */
function readAll(files: string[], directory: string, context: Parameters<Rule>[1]): string[] {
  return files
    .filter((file) => file !== '-')
    .map((file) => context.readFile(absolutePath(directory, file)) ?? '');
}
