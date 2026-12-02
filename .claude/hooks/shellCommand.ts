import { posix } from 'node:path';

// Splits a Bash or PowerShell command line into its commands, and each command into its tokens, so
// the hooks see each command whatever shape the line arrives in: `cd 'x' && git push`, a pipeline,
// several lines, or a here-document. It is not a shell: it reads quoting well enough to find a
// command's program and arguments (docs/development/harness.md §5).

export type Command = {
  /** The program's name: lowercase, without its folder or a .exe-style extension. */
  program: string;
  /** The arguments after the program, unquoted. */
  args: string[];
  /** The directory a `cd` earlier on the line moved to, if any. */
  directory: string | undefined;
};

export type GitCall = { subcommand: string; args: string[]; directory: string | undefined };

/**
 * `path` made absolute from `base`, with forward slashes, the same on every platform: a Windows
 * path (C:\x or C:/x), a Git Bash one (/c/x, read as c:/x), or a relative one.
 */
export function absolutePath(base: string, path: string): string {
  const slashed = path.replaceAll('\\', '/').replace(/^\/([A-Za-z])(\/|$)/, '$1:/');
  if (/^[A-Za-z]:\//.test(slashed) || slashed.startsWith('/')) return posix.normalize(slashed);
  return posix.normalize(`${absolutePath('/', base)}/${slashed}`);
}

/** Removes here-document bodies (`<<EOF` … `EOF`), so their text is never read as commands. */
export function withoutHeredocBodies(line: string): string {
  const kept: string[] = [];
  let terminator: string | undefined;
  for (const text of line.split('\n')) {
    if (terminator !== undefined) {
      if (text.replace(/\r$/, '').trim() === terminator) terminator = undefined;
      continue;
    }
    kept.push(text);
    terminator = /<<-?\s*(['"]?)([\w-]+)\1/.exec(text)?.[2];
  }
  return kept.join('\n');
}

/** The commands of a line, each as its tokens, split on `;`, `&&`, `||`, `|`, `&`, and newlines. */
export function tokenize(line: string): string[][] {
  const text = withoutHeredocBodies(line);
  const parts: string[][] = [[]];
  let token: string | undefined;

  const part = () => parts[parts.length - 1] ?? [];
  const endToken = () => {
    if (token !== undefined) part().push(token);
    token = undefined;
  };
  const endPart = () => {
    endToken();
    if (part().length > 0) parts.push([]);
  };
  const append = (value: string) => {
    token = (token ?? '') + value;
  };

  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);
    const next = text.charAt(index + 1);

    // A PowerShell here-string: @' or @" at a token's start, up to the quote and @ opening a line.
    if (character === '@' && (next === "'" || next === '"') && token === undefined) {
      const opening = /^\r?\n/.exec(text.slice(index + 2));
      if (opening) {
        const body = index + 2 + opening[0].length;
        const close = text.indexOf(`\n${next}@`, body);
        const end = close === -1 ? text.length : close;
        append(text.slice(body, end).replace(/\r$/, ''));
        index = close === -1 ? text.length : close + 2;
        continue;
      }
    }

    if (character === "'") {
      const close = text.indexOf("'", index + 1);
      const end = close === -1 ? text.length : close;
      append(text.slice(index + 1, end));
      index = end;
    } else if (character === '"') {
      let value = '';
      let cursor = index + 1;
      while (cursor < text.length && text.charAt(cursor) !== '"') {
        const inner = text.charAt(cursor);
        const after = text.charAt(cursor + 1);
        if ((inner === '\\' || inner === '`') && (after === '"' || after === inner)) {
          value += after;
          cursor += 2;
        } else {
          value += inner;
          cursor += 1;
        }
      }
      append(value);
      index = cursor;
    } else if (character === ' ' || character === '\t' || character === '\r') {
      endToken();
    } else if (character === '\n' || character === ';') {
      endPart();
    } else if (character === '|') {
      if (next === '|') index += 1;
      endPart();
    } else if (character === '&') {
      if (next === '&') {
        index += 1;
        endPart();
      } else if (text.charAt(index - 1) === '>' || next === '>') {
        append(character);
      } else if (token === undefined && part().length === 0) {
        // PowerShell's call operator, as in `& git push`.
      } else {
        endPart();
      }
    } else if (character === '\\' && ' "\'\\\n;&|$'.includes(next) && next !== '') {
      if (next !== '\n') append(next);
      index += 1;
    } else if (character === '`' && next !== '') {
      if (next !== '\n') append(next);
      index += 1;
    } else {
      append(character);
    }
  }
  endToken();
  return parts.filter((tokens) => tokens.length > 0);
}

const CHANGE_DIRECTORY = new Set(['cd', 'chdir', 'pushd', 'set-location', 'sl']);

/** A program's name, without its folder, its case, or a Windows extension. */
export const programName = (token: string) =>
  (token.split(/[\\/]/).pop() ?? token).toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');

/** The commands of a line. A `cd` moves the directory of the commands after it. */
export function parseCommandLine(line: string, cwd: string): Command[] {
  const commands: Command[] = [];
  let directory: string | undefined;
  for (const tokens of tokenize(line)) {
    // Leading variable assignments, as in `GIT_EDITOR=true git rebase`.
    const start = tokens.findIndex((token) => !/^[A-Za-z_]\w*=/.test(token));
    if (start === -1) continue;
    const [first = '', ...args] = tokens.slice(start);
    const program = programName(first);
    commands.push({ program, args, directory });
    if (CHANGE_DIRECTORY.has(program)) {
      const target = args.find((arg) => !arg.startsWith('-'));
      if (target !== undefined) {
        directory = absolutePath(directory ?? cwd, target);
      }
    }
  }
  return commands;
}

// Git's global options that take a value as the next token.
const GIT_OPTIONS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace']);

/** A git command's subcommand and arguments, past git's global options; undefined for any other. */
export function gitCall(command: Command): GitCall | undefined {
  if (command.program !== 'git') return undefined;
  let directory = command.directory;
  for (let index = 0; index < command.args.length; index += 1) {
    const arg = command.args[index] ?? '';
    if (GIT_OPTIONS_WITH_VALUE.has(arg)) {
      if (arg === '-C') {
        const target = command.args[index + 1] ?? '';
        directory = directory === undefined ? target : absolutePath(directory, target);
      }
      index += 1;
    } else if (!arg.startsWith('-')) {
      return { subcommand: arg, args: command.args.slice(index + 1), directory };
    }
  }
  return undefined;
}

/** A gh command's two subcommands, such as ["pr", "merge"], and its other arguments. */
export function ghCall(
  command: Command,
): { area: string; action: string; args: string[] } | undefined {
  if (command.program !== 'gh') return undefined;
  const words = command.args.filter((arg) => !arg.startsWith('-'));
  const [area = '', action = ''] = words;
  return { area, action, args: command.args };
}

/** The value of an option given as `--name value`, `--name=value`, or `-n value`. */
export function optionValues(args: string[], names: string[]): string[] {
  const values: string[] = [];
  args.forEach((arg, index) => {
    for (const name of names) {
      if (arg === name && index + 1 < args.length) values.push(args[index + 1] ?? '');
      else if (name.startsWith('--') && arg.startsWith(`${name}=`))
        values.push(arg.slice(name.length + 1));
    }
  });
  return values;
}
