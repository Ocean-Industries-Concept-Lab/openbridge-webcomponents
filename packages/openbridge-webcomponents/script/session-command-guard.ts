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

/**
 * The command without heredoc bodies and without quoted text that holds a
 * space, so a commit message that mentions a flag does not trip a rule.
 * A quoted single word stays, unquoted: `"--no-verify"` is still the flag.
 */
export function stripMessages(command: string): string {
  return withoutHeredocs(command).replace(
    /'([^']*)'|"((?:[^"\\]|\\.)*)"/g,
    (_, single, double) => {
      const text: string = single ?? double;
      return /\s/.test(text) ? '""' : text;
    }
  );
}

/** The command without the bodies of its heredocs. */
function withoutHeredocs(command: string): string {
  const kept: string[] = [];
  let terminator: string | null = null;
  for (const line of command.split('\n')) {
    if (terminator !== null) {
      if (line.trim() === terminator) terminator = null;
      continue;
    }
    kept.push(line);
    const heredoc = /<<-?\s*(['"]?)([\w-]+)\1/.exec(line);
    if (heredoc) terminator = heredoc[2];
  }
  return kept.join('\n');
}

/** The command split into simple commands, each as its words. */
function simpleCommands(command: string): string[][] {
  return stripMessages(command)
    .replace(/\$\(|[()`]/g, ' ')
    .split(/&&|\|\||[;|&\n]/)
    .map((part) => part.trim().split(/\s+/).filter(Boolean))
    .filter((words) => words.length);
}

/** The subcommand and its arguments when the words call git or gh. */
function call(
  words: string[],
  program: 'git' | 'gh'
): {sub: string; args: string[]} | null {
  const at = words.findIndex((w) => w === program || w.endsWith(`/${program}`));
  if (at < 0) return null;
  let i = at + 1;
  while (i < words.length && words[i].startsWith('-')) {
    if (
      ['-C', '-c', '--git-dir', '--work-tree', '-R', '--repo'].includes(
        words[i]
      )
    ) {
      i++;
    }
    i++;
  }
  return {sub: words[i] ?? '', args: words.slice(i + 1)};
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

/** The variables a simple command sets for itself, `export` and `env` included. */
function assignments(words: string[]): string[] {
  const lead = ['export', 'env'].includes(words[0]) ? words.slice(1) : words;
  const set: string[] = [];
  for (const word of lead) {
    if (!/^[A-Za-z_]\w*=/.test(word)) break;
    set.push(word);
  }
  return set;
}

/** The scripts handed to `sh -c`, `bash -c` or `eval`, which run as commands too. */
function nestedScripts(command: string): string[] {
  return Array.from(
    command.matchAll(
      /\b(?:(?:ba|da|z)?sh\s+-\w*c|eval)\s+(['"])((?:\\[\s\S]|(?!\1)[^\\])*)\1/g
    ),
    (m) => m[2]
  );
}

/** The git subcommands whose hooks `--no-verify` skips. */
const HOOKED = ['commit', 'push', 'merge', 'rebase', 'am', 'cherry-pick'];

const HOOKS_OFF = 'switches the git hooks off. Fix what they report instead.';
const PUSH_CHECK = 'OB_PRE_PUSH_CHECK=1';
const MERGE =
  "Merging is a person's step. Arm auto-merge with gh pr merge --auto when the PR is complete, or leave the merge to the reviewer.";

/** Why the command is refused, or null when it may run. */
export function refusal(command: string): string | null {
  const script = withoutHeredocs(command);
  for (const nested of nestedScripts(script)) {
    const inner = refusal(nested);
    if (inner) return inner;
  }
  if (/(^|\s)-c\s*core\.hookspath=/i.test(stripMessages(command))) {
    return `Setting core.hooksPath ${HOOKS_OFF}`;
  }
  if (
    /\bgh\s+api\s+graphql\b/.test(script) &&
    /\b(mergePullRequest|(create|update|delete)(BranchProtectionRule|RepositoryRuleset))\b/.test(
      script
    )
  ) {
    return 'Merges, rulesets and branch protection are not changed from a session.';
  }
  const commands = simpleCommands(command);
  const pushChecked = commands.some((w) => assignments(w).includes(PUSH_CHECK));
  for (const words of commands) {
    if (assignments(words).includes('HUSKY=0')) return `HUSKY=0 ${HOOKS_OFF}`;
    const git = call(words, 'git');
    if (git) {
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
        !pushChecked &&
        !options.some(
          (a) =>
            a === '--help' ||
            a === '--delete' ||
            shortFlag('d')(a) ||
            a.startsWith(':')
        )
      ) {
        return `Push with ${PUSH_CHECK} in front (${PUSH_CHECK} git push …), so the pre-push hook runs npm run check first, and give the command a timeout of 5 minutes (docs/agents/development-cycle.md § 5).`;
      }
    }
    const gh = call(words, 'gh');
    if (!gh || gh.args.some((a) => a === '--help' || a === '-h')) continue;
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
