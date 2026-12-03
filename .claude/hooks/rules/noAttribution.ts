import { absolutePath, ghCall, gitCall, optionValues } from '../shellCommand.ts';
import type { Context, Rule } from './rule.ts';

// H3: no tool attribution in a commit, a tag, a note, a pull request, a review, or an issue
// (docs/development/workflow.md §4).

const REASON =
  'H3: the message carries a tool attribution line. Remove the attribution line (docs/development/workflow.md §4).';

const TOOLS = String.raw`claude|anthropic|copilot|openai|gpt|codex|cursor|gemini`;
// A Co-Authored-By trailer (with `:`, or `=` as `--trailer` takes it) naming a tool or a bot, and
// any "generated with" line.
const ATTRIBUTION = new RegExp(
  String.raw`co-authored-by\s*[:=][^\n]*(\b(${TOOLS})\b|\[bot\])|generated with`,
  'i',
);

// git subcommands that write a message.
const GIT_MESSAGES = new Set(['commit', 'merge', 'tag', 'notes']);
const GH_WRITES = new Set(['create', 'edit', 'comment', 'review']);
// gh api fields that carry a pull request's, an issue's, or a comment's text.
const API_TEXT_FIELD = /(^|[^\w])(body|title)=/;

export const noAttribution: Rule = ({ raw, commands }, context) => {
  const texts: string[] = [];
  for (const command of commands) {
    const git = gitCall(command);
    const gh = ghCall(command);
    const directory = absolutePath(context.cwd, git?.directory ?? command.directory ?? '.');
    if (git && GIT_MESSAGES.has(git.subcommand)) {
      texts.push(raw, ...readAll(optionValues(git.args, ['-F', '--file']), directory, context));
    } else if (gh && (gh.area === 'pr' || gh.area === 'issue') && GH_WRITES.has(gh.action)) {
      texts.push(raw, ...readAll(optionValues(gh.args, ['-F', '--body-file']), directory, context));
    } else if (
      gh?.area === 'api' &&
      gh.args.some((arg) => API_TEXT_FIELD.test(arg) || arg === '--input')
    ) {
      // A field read from a file (`-F body=@file`), and a body read whole (`--input file`).
      const fieldFiles = optionValues(gh.args, ['-F', '--field'])
        .map((field) => /^(?:body|title)=@(.+)$/.exec(field)?.[1])
        .filter((file) => file !== undefined);
      const inputs = optionValues(gh.args, ['--input']);
      texts.push(raw, ...readAll([...fieldFiles, ...inputs], directory, context));
    }
  }
  return texts.some((text) => ATTRIBUTION.test(text))
    ? { decision: 'deny', reason: REASON }
    : undefined;
};

/** The text of each file named, from `directory`. Standard input (`-`) is already in the line. */
function readAll(files: string[], directory: string, context: Context): string[] {
  return files
    .filter((file) => file !== '-')
    .map((file) => context.readFile(absolutePath(directory, file)) ?? '');
}
