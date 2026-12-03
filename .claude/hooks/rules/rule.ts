import type { Command } from '../shellCommand.ts';

/** A hook's answer: deny the tool call, or ask the human first. */
export type Verdict = { decision: 'deny' | 'ask'; reason: string };

/** What a rule may read besides the command line. */
export type Context = {
  /** The session's working directory. */
  cwd: string;
  /** The branch checked out in `directory`, or undefined if it cannot be read. */
  currentBranch: (directory: string) => string | undefined;
  /** The root of the repository that holds `directory`, or undefined outside one. */
  repositoryRoot: (directory: string) => string | undefined;
  /** A file's text, or undefined if it cannot be read. */
  readFile: (path: string) => string | undefined;
};

/** One rule: its verdict on a whole command line, or undefined when it does not fire. */
export type Rule = (
  line: { raw: string; commands: Command[] },
  context: Context,
) => Verdict | undefined;
