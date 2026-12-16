/**
 * @module SessionCommandGuard
 * @description
 * Refuses the shell commands that skip a git hook or loosen a lock, when a
 * coding agent runs them. Each agent tool calls it before a shell command,
 * with the command as JSON on stdin: `.claude/settings.json` (Claude Code,
 * and Copilot and Cursor, which read that file too), `.github/hooks/` (the
 * Copilot cloud agent), `.cursor/hooks.json` and `.codex/hooks.json`. Exit
 * code 2 blocks the command in each of them; the reason goes to stderr, and
 * to stdout as JSON for the tools that read it there.
 *
 * It also refuses a push without `OB_PRE_PUSH_CHECK=1`, which makes the
 * pre-push hook run `npm run check` first.
 *
 * It is a speed bump, not a lock: the session can edit the hook files, and a
 * determined command gets past a pattern. The locks are the rulesets and the
 * required checks (docs/agents/development-cycle.md § 5).
 *
 * ```bash
 * echo '{"tool_input":{"command":"git commit --no-verify"}}' \
 *   | node packages/openbridge-webcomponents/script/session-command-guard.ts
 * ```
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/** One word of a command: its text without the quotes, and whether any of it was quoted. */
interface Word {
  text: string;
  quoted: boolean;
}

/**
 * Text that runs its command substitutions, a double-quoted string or an
 * unquoted heredoc body, read from `start` to an unescaped `close` or the
 * end: the text with its escapes resolved, where it stopped, and the script
 * of each `$(…)` and backtick substitution in it.
 */
function expanding(
  source: string,
  start: number,
  close: string
): {text: string; end: number; scripts: string[]} {
  let text = '';
  const scripts: string[] = [];
  let i = start;
  for (; i < source.length && source[i] !== close; i++) {
    const c = source[i];
    const next = source[i + 1];
    if (c === '\\' && next !== undefined && '$`"\\\n'.includes(next)) {
      i++;
      if (next !== '\n') text += next;
    } else if (c === '$' && next === '(') {
      const end = closingParen(source, i + 1);
      scripts.push(source.slice(i + 2, end));
      text += source.slice(i, end + 1);
      i = end;
    } else if (c === '`') {
      let end = i + 1;
      while (end < source.length && source[end] !== '`') {
        end += source[end] === '\\' ? 2 : 1;
      }
      scripts.push(source.slice(i + 1, end));
      text += source.slice(i, end + 1);
      i = end;
    } else {
      text += c;
    }
  }
  return {text, end: i, scripts};
}

/** Where the parenthesis opened at `open` closes, past quotes and nested parentheses. */
function closingParen(source: string, open: number): number {
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    const c = source[i];
    if (c === '\\') {
      i++;
    } else if (c === "'") {
      const end = source.indexOf("'", i + 1);
      i = end < 0 ? source.length : end;
    } else if (c === '"') {
      i = expanding(source, i + 1, '"').end;
    } else if (c === '(') {
      depth++;
    } else if (c === ')' && --depth === 0) {
      return i;
    }
  }
  return source.length;
}

const SHELLS = ['sh', 'bash', 'dash', 'zsh'];

/** Whether a line runs a shell that reads its script from stdin, such as `bash <<EOF` or `cat <<EOF | sh`. */
function feedsShell(line: string): boolean {
  return parse(line).commands.some((words) => {
    const texts = words.map((w) => w.text);
    const {at} = programOf(texts);
    return (
      SHELLS.includes(programName(texts[at] ?? '')) &&
      !texts.slice(at + 1).some((w) => /^-\w*c\w*$/.test(w))
    );
  });
}

/**
 * The command without the bodies of its heredocs, and the scripts those
 * bodies run: a body a shell reads is a script, and an unquoted one runs its
 * command substitutions. A quoted body for any other program is text.
 */
function heredocs(command: string): {rest: string; scripts: string[]} {
  const kept: string[] = [];
  const scripts: string[] = [];
  let body: {
    terminator: string;
    lines: string[];
    script: boolean;
    expands: boolean;
  } | null = null;
  const flush = () => {
    if (!body) return;
    const text = body.lines.join('\n');
    if (body.script) scripts.push(text);
    else if (body.expands) scripts.push(...expanding(text, 0, '').scripts);
    body = null;
  };
  for (const line of command.split('\n')) {
    if (body) {
      if (line.trim() === body.terminator) flush();
      else body.lines.push(line);
      continue;
    }
    kept.push(line);
    const heredoc = /<<-?\s*(['"]?)([\w-]+)\1/.exec(line);
    if (heredoc) {
      const rest =
        line.slice(0, heredoc.index) +
        ' ' +
        line.slice(heredoc.index + heredoc[0].length);
      body = {
        terminator: heredoc[2],
        lines: [],
        script: feedsShell(rest),
        expands: heredoc[1] === '',
      };
    }
  }
  flush();
  return {rest: kept.join('\n'), scripts};
}

/**
 * The command split into simple commands, each as its words, the way a shell
 * splits it: quotes hold a word together, and `;`, `&`, `|`, a newline, a
 * parenthesis or a command substitution ends a command. `scripts` are what
 * runs inside a double-quoted string or a heredoc, to be read on their own.
 */
function parse(command: string): {commands: Word[][]; scripts: string[]} {
  const commands: Word[][] = [];
  let words: Word[] = [];
  let word: Word | null = null;
  const add = (text: string, quoted = false) => {
    word ??= {text: '', quoted: false};
    word.text += text;
    word.quoted ||= quoted;
  };
  const endWord = () => {
    if (word) words.push(word);
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length) commands.push(words);
    words = [];
  };
  const {rest: source, scripts} = heredocs(command);
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === "'") {
      const end = source.indexOf("'", i + 1);
      const stop = end < 0 ? source.length : end;
      add(source.slice(i + 1, stop), true);
      i = stop;
    } else if (c === '"') {
      const quoted = expanding(source, i + 1, '"');
      add(quoted.text, true);
      scripts.push(...quoted.scripts);
      i = quoted.end;
    } else if (c === '\\') {
      if (source[i + 1] !== '\n') add(source[i + 1] ?? '');
      i++;
    } else if (c === ' ' || c === '\t') {
      endWord();
    } else if (c === '$' && source[i + 1] === '(') {
      endCommand();
      i++;
    } else if (';&|\n()`'.includes(c)) {
      endCommand();
    } else {
      add(c);
    }
  }
  endCommand();
  return {commands, scripts};
}

/**
 * The simple commands as the rules read them. Quoted text that holds a space
 * is a message and reads as `""`, so a commit message that mentions a flag
 * does not trip a rule; a quoted single word is still the word.
 */
export function simpleCommands(command: string): string[][] {
  return parse(command).commands.map((words) =>
    words.map((w) => (w.quoted && /\s/.test(w.text) ? '""' : w.text))
  );
}

/** The programs that run the command after them. */
const WRAPPERS = ['env', 'command', 'exec', 'nohup', 'time', 'sudo'];

const programName = (word: string) =>
  path.basename(word).replace(/\.exe$/i, '');

/**
 * Where the program of a simple command sits, past its variable assignments
 * and wrappers such as `env`, and the variables it runs with.
 */
function programOf(words: string[]): {at: number; env: string[]} {
  const env: string[] = [];
  let i = 0;
  for (;;) {
    while (i < words.length && /^[A-Za-z_]\w*=/.test(words[i])) {
      env.push(words[i++]);
    }
    if (i >= words.length || !WRAPPERS.includes(programName(words[i]))) {
      return {at: i, env};
    }
    for (i++; i < words.length && words[i].startsWith('-'); i++);
  }
}

/** The variables a command sets for the commands after it: `export`, or PowerShell's `$env:`. */
function exported(words: string[]): string[] {
  if (words[0] === 'export') {
    return words.slice(1).filter((w) => /^[A-Za-z_]\w*=/.test(w));
  }
  const powershell = /^\$env:(\w+)(=.*)?$/i.exec(words[0] ?? '');
  if (!powershell) return [];
  const rest = [powershell[2] ?? '', ...words.slice(1)].join(' ').trim();
  const value = /^=\s*(\S*)/.exec(rest)?.[1] ?? '';
  return [`${powershell[1].toUpperCase()}=${value}`];
}

/** The global options, the subcommand and its arguments when the simple command runs git or gh. */
function call(
  words: string[],
  program: 'git' | 'gh'
): {globals: string[]; sub: string; args: string[]} | null {
  const at = programOf(words).at;
  if (at >= words.length || programName(words[at]) !== program) return null;
  let i = at + 1;
  for (; i < words.length && words[i].startsWith('-'); i++) {
    if (
      ['-C', '-c', '--git-dir', '--work-tree', '-R', '--repo'].includes(
        words[i]
      )
    ) {
      i++;
    }
  }
  return {
    globals: words.slice(at + 1, i),
    sub: words[i] ?? '',
    args: words.slice(i + 1),
  };
}

const shortFlag = (letter: string) => (arg: string) =>
  new RegExp(`^-[a-zA-Z]*${letter}[a-zA-Z]*$`).test(arg);

/** The HTTP method a `gh api` call uses. */
function apiMethod(args: string[]): string {
  for (let i = 0; i < args.length; i++) {
    const inline = /^(?:-X|--method=)(\w+)$/.exec(args[i]);
    if (inline) return inline[1].toUpperCase();
    if (args[i] === '-X' || args[i] === '--method') {
      return (args[i + 1] ?? '').toUpperCase();
    }
  }
  const sendsFields = args.some((a) =>
    /^(-[fF]|--field|--raw-field|--input)/.test(a)
  );
  return sendsFields ? 'POST' : 'GET';
}

/** The `gh api` options that take a value as the next word. */
const API_VALUE_OPTIONS = [
  '-X',
  '--method',
  '-f',
  '--raw-field',
  '-F',
  '--field',
  '-H',
  '--header',
  '--input',
  '-q',
  '--jq',
  '-t',
  '--template',
  '--hostname',
  '--cache',
  '-p',
  '--preview',
];

/** The endpoint a `gh api` call names, past its options and their values. */
function apiEndpoint(args: string[]): string {
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('-')) return args[i];
    if (API_VALUE_OPTIONS.includes(args[i])) i++;
  }
  return '';
}

/** The script a simple command hands to `sh -c`, a shell's `<<<` or `eval`, which runs as commands too. */
function nestedScript(words: string[]): string | null {
  const {at} = programOf(words);
  const program = programName(words[at] ?? '');
  if (program === 'eval') return words.slice(at + 1).join(' ');
  if (!SHELLS.includes(program)) return null;
  const flag = words.findIndex((w, i) => i > at && /^-\w*c\w*$/.test(w));
  if (flag >= 0) return words[flag + 1] ?? null;
  const herestring = words.findIndex((w, i) => i > at && w.startsWith('<<<'));
  if (herestring < 0) return null;
  return words[herestring].slice(3) || (words[herestring + 1] ?? null);
}

/**
 * Whether a push only deletes remote refs: `--delete`, or every refspec
 * `:name`. A bare `:` pushes the matching branches, so it is not a deletion.
 */
function deletesOnly(args: string[]): boolean {
  if (args.some((a) => a === '--delete' || shortFlag('d')(a))) return true;
  const refspecs = args.filter((a) => !a.startsWith('-')).slice(1);
  return refspecs.length > 0 && refspecs.every((r) => /^:./.test(r));
}

/** The git subcommands whose hooks `--no-verify` skips. */
const HOOKED = ['commit', 'push', 'merge', 'rebase', 'am', 'cherry-pick'];

const HOOKS_OFF = 'switches the git hooks off. Fix what they report instead.';
const PUSH_CHECK = 'OB_PRE_PUSH_CHECK=1';
const MERGE =
  "Merging is a person's step. Arm auto-merge with gh pr merge --auto when the PR is complete, or leave the merge to the reviewer.";

/**
 * Why the command is refused, or null when it may run. `pushChecked` says
 * that the shell running it already exports `OB_PRE_PUSH_CHECK=1`.
 */
export function refusal(command: string, pushChecked = false): string | null {
  const parsed = parse(command);
  for (const script of parsed.scripts) {
    const inner = refusal(script, pushChecked);
    if (inner) return inner;
  }
  const raw = parsed.commands.map((words) => words.map((w) => w.text));
  const commands = simpleCommands(command);
  const checked = commands.map(
    (_, i) =>
      pushChecked ||
      commands.slice(0, i).some((w) => exported(w).includes(PUSH_CHECK))
  );
  for (const [i, words] of raw.entries()) {
    const nested = nestedScript(words);
    const inner =
      nested &&
      refusal(nested, checked[i] || programOf(words).env.includes(PUSH_CHECK));
    if (inner) return inner;
  }
  for (const [i, words] of commands.entries()) {
    const env = [...programOf(words).env, ...exported(words)];
    if (env.includes('HUSKY=0')) return `HUSKY=0 ${HOOKS_OFF}`;
    const git = call(words, 'git');
    if (git) {
      const globals = call(raw[i], 'git')?.globals ?? [];
      if (
        globals.some(
          (w, at) =>
            /^-ccore\.hookspath=/i.test(w) ||
            (w === '-c' && /^core\.hookspath=/i.test(globals[at + 1] ?? ''))
        )
      ) {
        return `Setting core.hooksPath ${HOOKS_OFF}`;
      }
      const end = git.args.indexOf('--');
      const options = end < 0 ? git.args : git.args.slice(0, end);
      if (
        HOOKED.includes(git.sub) &&
        options.some((a) => a.startsWith('--no-veri'))
      ) {
        return `--no-verify ${HOOKS_OFF}`;
      }
      if (git.sub === 'commit' && options.some(shortFlag('n'))) {
        return `git commit -n ${HOOKS_OFF}`;
      }
      const key = options.findIndex((a) => /^core\.hookspath$/i.test(a));
      if (
        git.sub === 'config' &&
        key >= 0 &&
        !options.some((a) => /^(--get(-all|-regexp)?|-l|--list)$/.test(a)) &&
        (options.length > key + 1 ||
          options.some((a) => a.startsWith('--unset')))
      ) {
        return `Changing core.hooksPath ${HOOKS_OFF}`;
      }
      if (
        git.sub === 'add' &&
        options.some((a) => a === '--force' || shortFlag('f')(a))
      ) {
        return 'git add -f commits a file .gitignore keeps out, such as a generated wrapper or a planning document. Ask the person you work for first.';
      }
      if (
        git.sub === 'push' &&
        options.some(
          (a) =>
            a === '--force' ||
            a === '--mirror' ||
            shortFlag('f')(a) ||
            a.startsWith('+')
        )
      ) {
        return 'A force push rewrites a branch others may have pulled. On a branch only you have pushed to, use --force-with-lease (docs/agents/development-cycle.md § 7).';
      }
      if (
        git.sub === 'push' &&
        !checked[i] &&
        !programOf(words).env.includes(PUSH_CHECK) &&
        !options.includes('--help') &&
        !deletesOnly(options)
      ) {
        return `Push with ${PUSH_CHECK} in front of git push, or after $env:OB_PRE_PUSH_CHECK=1; in PowerShell, so the pre-push hook runs npm run check first, and give the command a timeout of 5 minutes (docs/agents/development-cycle.md § 5).`;
      }
    }
    const gh = call(words, 'gh');
    if (!gh || gh.args.some((a) => a === '--help' || a === '-h')) continue;
    if (
      gh.sub === 'api' &&
      apiEndpoint(gh.args) === 'graphql' &&
      /\b(mergePullRequest|(create|update|delete)(BranchProtectionRule|RepositoryRuleset))\b/.test(
        raw[i].join(' ')
      )
    ) {
      return 'Merges, rulesets and branch protection are not changed from a session.';
    }
    if (gh.sub === 'pr' && gh.args[0] === 'merge') {
      if (gh.args.includes('--admin')) {
        return `gh pr merge --admin bypasses the ruleset. ${MERGE}`;
      }
      if (!gh.args.some((a) => a === '--auto' || a === '--disable-auto')) {
        return MERGE;
      }
    }
    if (gh.sub === 'api' && apiMethod(gh.args) !== 'GET') {
      if (gh.args.some((a) => /\/pulls\/\d+\/merge(\/|$|\?)/.test(a))) {
        return MERGE;
      }
      if (gh.args.some((a) => /(^|\/)(rulesets|protection)(\/|$|\?)/.test(a))) {
        return 'Rulesets and branch protection are changed by a repository admin, not from a session.';
      }
    }
  }
  return null;
}

/**
 * The shell command in a hook's input. Claude Code, Codex and the tools that
 * read `.claude/settings.json` send `tool_input.command`; Cursor's own hook
 * sends `command`; Copilot's own hook sends `toolArgs`, a JSON string.
 */
export function commandFrom(input: unknown): string | null {
  const payload = (input ?? {}) as Record<string, unknown>;
  const toolInput = payload.tool_input as Record<string, unknown> | undefined;
  let toolArgs = payload.toolArgs;
  if (typeof toolArgs === 'string') {
    try {
      toolArgs = JSON.parse(toolArgs);
    } catch {
      toolArgs = undefined;
    }
  }
  const candidates = [
    toolInput?.command,
    payload.command,
    (toolArgs as Record<string, unknown> | undefined)?.command,
  ];
  return candidates.find((c): c is string => typeof c === 'string') ?? null;
}

function main() {
  const command = commandFrom(JSON.parse(fs.readFileSync(0, 'utf8')));
  if (command === null) return;
  const reason = refusal(command);
  if (reason) {
    const message = `session-command-guard: ${reason}`;
    console.error(message);
    // Cursor reads permission and the two messages, Copilot permissionDecision.
    console.log(
      JSON.stringify({
        permission: 'deny',
        user_message: message,
        agent_message: message,
        permissionDecision: 'deny',
        permissionDecisionReason: message,
      })
    );
    process.exit(2);
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
