import { posix } from 'node:path';

// Splits a Bash or PowerShell command line into its commands, and each command into its tokens, so
// the hooks see each command whatever shape the line arrives in: `cd 'x' && git push`, a pipeline,
// several lines, a here-document, a subshell `( … )` or group `{ …; }`, a substitution `$( … )` or
// `` `…` ``, a command after a keyword (`then`, `do`, `!`) or a wrapper (`env`, `xargs`, `sudo`), or
// a script handed to another shell (`bash -c "…"`, `pwsh -Command "…"`). It is not a shell: it reads
// quoting well enough to find each command's program and arguments (docs/development/harness.md §5).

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

/** The command substitutions inside a double-quoted string: `$( … )` and `` `…` ``. */
function substitutionsIn(value: string): string[] {
  const found: string[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (value.startsWith('$(', index)) {
      let depth = 1;
      let cursor = index + 2;
      while (cursor < value.length && depth > 0) {
        if (value.charAt(cursor) === '(') depth += 1;
        if (value.charAt(cursor) === ')') depth -= 1;
        cursor += 1;
      }
      found.push(value.slice(index + 2, depth === 0 ? cursor - 1 : cursor));
      index = cursor - 1;
    } else if (value.charAt(index) === '`') {
      const close = value.indexOf('`', index + 1);
      if (close === -1) break;
      found.push(value.slice(index + 1, close));
      index = close;
    }
  }
  return found;
}

/**
 * The commands of a line, each as its tokens. Commands are split on `;`, `&&`, `||`, `|`, `&`,
 * newlines, `(`, `)`, `$(`, a backtick, and a `{` or `}` that stands alone. A substitution inside a
 * double-quoted string is read as a command of its own, after the command that holds it.
 */
export function tokenize(line: string): string[][] {
  const text = withoutHeredocBodies(line);
  const parts: string[][] = [[]];
  const nested: string[] = [];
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
      nested.push(...substitutionsIn(value));
      index = cursor;
    } else if (character === ' ' || character === '\t' || character === '\r') {
      endToken();
    } else if (character === '\n' || character === ';' || character === '(' || character === ')') {
      endPart();
    } else if (character === '$' && next === '(') {
      index += 1;
      endPart();
    } else if ((character === '{' || character === '}') && token === undefined) {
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
    } else if (character === '`' && (next === '\n' || next === '\r')) {
      // PowerShell's line continuation.
      index += next === '\r' && text.charAt(index + 2) === '\n' ? 2 : 1;
    } else if (character === '`') {
      // Bash's command substitution. PowerShell's escape outside quotes is rare, and splitting there
      // only gives the rules one more command to read.
      endPart();
    } else {
      append(character);
    }
  }
  endToken();
  return [
    ...parts.filter((tokens) => tokens.length > 0),
    ...nested.flatMap((substitution) => tokenize(substitution)),
  ];
}

// Words that come before a command without being one.
const KEYWORDS = new Set(['do', 'then', 'else', 'elif', 'if', 'while', 'until', '!']);
// Programs that run the command after their options, and the options that take a value.
const WRAPPERS: Record<string, Set<string>> = {
  env: new Set(['-u', '--unset', '-C', '--chdir', '-S', '--split-string']),
  command: new Set(),
  exec: new Set(['-a']),
  xargs: new Set(['-a', '-d', '-E', '-I', '-L', '-n', '-P', '-s', '--arg-file', '--delimiter']),
  nohup: new Set(),
  sudo: new Set(['-u', '-g', '-C', '-D', '-h', '-p', '-U', '-r', '-t', '-T']),
  time: new Set(['-f', '-o']),
};
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);
const POWERSHELLS = new Set(['pwsh', 'powershell']);

/** The tokens of one command past its leading assignments, keywords, and wrappers. */
function unwrap(tokens: string[]): string[] {
  let rest = tokens;
  for (;;) {
    const [first, ...after] = rest;
    if (first === undefined) return rest;
    // A variable assignment, as in `GIT_EDITOR=true git rebase`.
    if (/^[A-Za-z_]\w*=/.test(first) || KEYWORDS.has(first)) {
      rest = after;
      continue;
    }
    const withValue = WRAPPERS[programName(first)];
    if (withValue === undefined) return rest;
    // Its options, and the assignments `env` takes among them.
    let index = 0;
    while (index < after.length && /^(-|[A-Za-z_]\w*=)/.test(after[index] ?? '')) {
      index += withValue.has(after[index] ?? '') ? 2 : 1;
    }
    rest = after.slice(index);
  }
}

/** The script a shell is handed with `-c` (Bash) or `-Command` (PowerShell), if any. */
function scriptOf(program: string, args: string[]): string | undefined {
  if (SHELLS.has(program)) {
    const flag = args.findIndex((arg) => /^-[a-z]*c[a-z]*$/.test(arg));
    return flag === -1 ? undefined : args[flag + 1];
  }
  if (POWERSHELLS.has(program)) {
    const flag = args.findIndex((arg) => /^-(c|com|comm|comma|comman|command)$/i.test(arg));
    return flag === -1 ? undefined : args.slice(flag + 1).join(' ');
  }
  return undefined;
}

const CHANGE_DIRECTORY = new Set(['cd', 'chdir', 'pushd', 'set-location', 'sl']);

/** A program's name, without its folder, its case, or a Windows extension. */
export const programName = (token: string) =>
  (token.split(/[\\/]/).pop() ?? token).toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');

/**
 * The commands of a line, a script another shell is handed included. A `cd` moves the directory of
 * the commands after it.
 */
export function parseCommandLine(line: string, cwd: string, depth = 0): Command[] {
  const commands: Command[] = [];
  let directory: string | undefined;
  for (const tokens of tokenize(line)) {
    const [first, ...args] = unwrap(tokens);
    if (first === undefined) continue;
    const program = programName(first);
    commands.push({ program, args, directory });
    const script = scriptOf(program, args);
    if (script !== undefined && depth < 4) {
      for (const inner of parseCommandLine(script, directory ?? cwd, depth + 1)) {
        commands.push({ ...inner, directory: inner.directory ?? directory });
      }
    }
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

/**
 * A gh command's two subcommands, such as ["pr", "merge"], and its other arguments. The repository
 * option (`-R`, `--repo`) may come anywhere, so its value is never taken for a subcommand.
 */
export function ghCall(
  command: Command,
): { area: string; action: string; args: string[] } | undefined {
  if (command.program !== 'gh') return undefined;
  const words: string[] = [];
  for (let index = 0; index < command.args.length; index += 1) {
    const arg = command.args[index] ?? '';
    if (arg === '-R' || arg === '--repo') index += 1;
    else if (!arg.startsWith('-')) words.push(arg);
  }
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
