/**
 * @module DenyListCheck
 * @description
 * Fails on a name that must not appear in this repository.
 *
 * The list keeps each name as a SHA-256 digest, so the check does not spell
 * out what it guards. A text is split into words, camelCase included, and up
 * to three neighbouring words are joined lower-case without separators before
 * they are compared: `Some-Name`, `someName` and `some name` all match the
 * entry for `somename`. A hit is reworded, never exempted: there is no
 * allow-list.
 *
 * ```bash
 * node script/check-deny-list.ts                    # every tracked file, path and text
 * node script/check-deny-list.ts --staged           # the staged files and the branch name
 * node script/check-deny-list.ts --message <file>   # a commit message
 * node script/check-deny-list.ts --digest '<name>'  # the entry for a new name
 * ```
 *
 * It needs no dependencies, so the commit hooks and `check-pr-body.ts` run it
 * with plain Node. It prints where a name is, never the text around it: a CI
 * log is as public as the repository.
 */
import {execFileSync} from 'node:child_process';
import {hash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Each name as `[length, sha256]` of its joined lower-case words. The length
 * lets the check hash only the joins that could match.
 */
const ENTRIES: readonly (readonly [number, string])[] = [
  [8, '3fe9a8dfca0f4e96aa36bca306729179202f3854488648a3aca7bdf80bc1bb81'],
  [19, 'd7d2036a5b8de80cc947ee84851aa38f6f5dcf7add97deeebab8528435923513'],
  [21, 'c38c99f336790aa92e92318a0b34afa9040c81c3a11f19ffc6dd76d06dc1644c'],
];

/** How many neighbouring words one name may span. */
const MAX_WORDS = 3;

export interface DenyList {
  lengths: ReadonlySet<number>;
  digests: ReadonlySet<string>;
  longest: number;
}

export function denyList(
  entries: readonly (readonly [number, string])[]
): DenyList {
  return {
    lengths: new Set(entries.map(([length]) => length)),
    digests: new Set(entries.map(([, digest]) => digest)),
    longest: Math.max(0, ...entries.map(([length]) => length)),
  };
}

export const DENY_LIST = denyList(ENTRIES);

/** The words of a text, lower-case, with camelCase split. */
export function words(text: string): string[] {
  return (
    text
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? []
  );
}

/** The list entry for a name. */
export function digestEntry(name: string): [number, string] {
  const joined = words(name).join('');
  return [joined.length, hash('sha256', joined)];
}

/**
 * The 1-based lines a listed name starts on. Words are joined across line
 * breaks, so a name wrapped onto the next line still matches.
 */
export function denyListHits(
  text: string,
  list: DenyList = DENY_LIST
): number[] {
  const tokens: {word: string; line: number}[] = [];
  text.split('\n').forEach((line, index) => {
    for (const word of words(line)) tokens.push({word, line: index + 1});
  });
  const hits = new Set<number>();
  for (let i = 0; i < tokens.length; i++) {
    let joined = '';
    for (let k = i; k < Math.min(i + MAX_WORDS, tokens.length); k++) {
      joined += tokens[k].word;
      if (joined.length > list.longest) break;
      if (
        list.lengths.has(joined.length) &&
        list.digests.has(hash('sha256', joined))
      ) {
        hits.add(tokens[i].line);
      }
    }
  }
  return [...hits].sort((a, b) => a - b);
}

/** A commit message without the diff `git commit -v` adds below it. */
export function commitMessageText(file: string): string {
  return file.split(/^# -+ >8 -+$/m)[0];
}

const BINARY =
  /\.(png|jpe?g|gif|ico|webp|avif|woff2?|ttf|otf|eot|pdf|zip|gz|tgz|mp4|webm|wasm)$/i;

function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
}

/** `path` for a file named with a listed name, `path:line` for a hit inside. */
function scanFiles(root: string, files: string[]): string[] {
  const found: string[] = [];
  for (const file of files) {
    if (denyListHits(file).length) found.push(file);
    if (BINARY.test(file)) continue;
    let text: string;
    try {
      text = fs.readFileSync(path.join(root, file), 'utf8');
    } catch {
      // deleted in the working tree but still tracked, or a directory
      continue;
    }
    if (text.includes('\0')) continue;
    for (const line of denyListHits(text)) found.push(`${file}:${line}`);
  }
  return found;
}

function currentBranch(root: string): string {
  try {
    return git(root, 'symbolic-ref', '--short', '-q', 'HEAD').trim();
  } catch {
    return '';
  }
}

function main() {
  const args = process.argv.slice(2);
  const option = (name: string) => {
    const at = args.indexOf(name);
    return at >= 0 ? args[at + 1] : undefined;
  };

  const name = option('--digest');
  if (name !== undefined) {
    if (words(name).length > MAX_WORDS) {
      console.error(
        `check-deny-list: a name spans at most ${MAX_WORDS} words.`
      );
      process.exit(2);
    }
    const [length, digest] = digestEntry(name);
    console.log(`  [${length}, '${digest}'],`);
    return;
  }

  let found: string[];
  const message = option('--message');
  if (message !== undefined) {
    found = denyListHits(
      commitMessageText(fs.readFileSync(message, 'utf8'))
    ).map((line) => `the commit message, line ${line}`);
  } else {
    const root = git(process.cwd(), 'rev-parse', '--show-toplevel').trim();
    if (args.includes('--staged')) {
      const staged = git(
        root,
        'diff',
        '--cached',
        '--name-only',
        '-z',
        '--diff-filter=ACMR'
      )
        .split('\0')
        .filter(Boolean);
      found = scanFiles(root, staged);
      if (denyListHits(currentBranch(root)).length) {
        found.unshift('the branch name');
      }
    } else {
      found = scanFiles(
        root,
        git(root, 'ls-files', '-z').split('\0').filter(Boolean)
      );
    }
  }

  if (found.length) {
    console.error(
      `check-deny-list: a name on the deny-list, at:\n${found
        .map((where) => `  ${where}`)
        .join(
          '\n'
        )}\nReword each one; nothing is exempt (docs/agents/coding-standards.md § Deny-list).`
    );
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(new URL(import.meta.url).pathname)
) {
  main();
}
