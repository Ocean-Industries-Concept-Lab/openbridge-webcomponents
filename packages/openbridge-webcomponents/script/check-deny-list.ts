/**
 * @module DenyListCheck
 * @description
 * Fails on a name that must not appear in this repository.
 *
 * The list keeps each name as a SHA-256 digest, so the check does not spell
 * out what it guards. A text is split into words, camelCase included, and up
 * to three neighbouring words are joined lower-case without separators before
 * they are compared: `Some-Name`, `someName`, `sOmEnAmE` and `some name` all
 * match the entry for `somename`. A hit is reworded, never exempted: there is
 * no allow-list.
 *
 * ```bash
 * node script/check-deny-list.ts                    # every tracked file, path and text
 * node script/check-deny-list.ts --staged           # the staged content and the branch name
 * node script/check-deny-list.ts --message <file>   # a commit message
 * node script/check-deny-list.ts --digest '<name>'  # the entry for a new name
 * ```
 *
 * It needs no dependencies, so the commit hooks and `check-pr-body.ts` run it
 * with plain Node. It prints where a name is, never the text around it, and
 * hides the part of a path that carries one: a CI log is as public as the
 * repository.
 */
import {execFileSync} from 'node:child_process';
import {hash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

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

/** The words of a text, lower-case; `camelCase` also splits `someName` in two. */
export function words(text: string, camelCase = true): string[] {
  const spaced = camelCase ? text.replace(/([a-z0-9])([A-Z])/g, '$1 $2') : text;
  return spaced.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

/** The list entry for a name. */
export function digestEntry(name: string): [number, string] {
  const joined = words(name).join('');
  return [joined.length, hash('sha256', joined)];
}

/**
 * The 1-based lines a listed name starts on. Words are joined across line
 * breaks, so a name wrapped onto the next line still matches. The text is
 * read with and without the camelCase split: mixed case such as `sOmEnAmE`
 * splits into more words than a join spans.
 */
export function denyListHits(
  text: string,
  list: DenyList = DENY_LIST
): number[] {
  const hits = new Set<number>();
  for (const camelCase of [true, false]) {
    const tokens: {word: string; line: number}[] = [];
    text.split('\n').forEach((line, index) => {
      for (const word of words(line, camelCase)) {
        tokens.push({word, line: index + 1});
      }
    });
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
  }
  return [...hits].sort((a, b) => a - b);
}

/**
 * A path as the check prints it: a segment that carries a listed name becomes
 * `…`, and so does the whole path when a name runs across segments.
 */
export function redactPath(file: string, list: DenyList = DENY_LIST): string {
  const shown = file
    .split('/')
    .map((segment) => (denyListHits(segment, list).length ? '…' : segment))
    .join('/');
  return denyListHits(shown, list).length ? '…' : shown;
}

/** A commit message without the diff `git commit -v` adds below it. */
export function commitMessageText(file: string): string {
  return file.split(/^# -+ >8 -+$/m)[0];
}

/**
 * The blob id of each path in the index, from `git ls-files --stage -z`.
 * Asking `cat-file` by id keeps a path out of its revision syntax, where a
 * newline or a leading `0:` would read as something else.
 */
export function indexBlobs(lsFiles: string): Map<string, string> {
  const blobs = new Map<string, string>();
  for (const entry of lsFiles.split('\0')) {
    const tab = entry.indexOf('\t');
    if (tab < 0) continue;
    const [mode, id, stage] = entry.slice(0, tab).split(' ');
    if (stage === '0' && mode !== '160000') blobs.set(entry.slice(tab + 1), id);
  }
  return blobs;
}

/**
 * The texts in `git cat-file --batch` output, by the path each was asked
 * for. A missing object or a blob with a NUL byte is left out.
 */
export function batchTexts(out: Buffer, files: string[]): Map<string, string> {
  const texts = new Map<string, string>();
  let at = 0;
  for (const file of files) {
    const end = out.indexOf(0x0a, at);
    if (end < 0) break;
    const header = out.toString('utf8', at, end);
    at = end + 1;
    if (/ (missing|ambiguous)$/.test(header)) continue;
    const [, type, size] = header.split(' ');
    const blob = out.subarray(at, at + Number(size));
    at += Number(size) + 1;
    if (type === 'blob' && !blob.includes(0)) {
      texts.set(file, blob.toString('utf8'));
    }
  }
  return texts;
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

/** `path (in the path)` for a name in a path, `path:line` for one in a text. */
function scanFiles(
  files: string[],
  read: (file: string) => string | undefined
): string[] {
  const found: string[] = [];
  for (const file of files) {
    const shown = redactPath(file);
    if (shown !== file) found.push(`${shown} (in the path)`);
    if (BINARY.test(file)) continue;
    const text = read(file);
    if (text === undefined || text.includes('\0')) continue;
    for (const line of denyListHits(text)) found.push(`${shown}:${line}`);
  }
  return found;
}

function workingTreeText(root: string): (file: string) => string | undefined {
  return (file) => {
    try {
      return fs.readFileSync(path.join(root, file), 'utf8');
    } catch {
      // deleted in the working tree but still tracked, or a directory
      return undefined;
    }
  };
}

/** The staged content of each file: what the commit records, not the disk. */
function stagedText(
  root: string,
  files: string[]
): (file: string) => string | undefined {
  const blobs = indexBlobs(git(root, 'ls-files', '--stage', '-z'));
  const asked = files.filter((file) => blobs.has(file));
  const texts = asked.length
    ? batchTexts(
        execFileSync('git', ['cat-file', '--batch'], {
          cwd: root,
          input: asked.map((file) => `${blobs.get(file)}\n`).join(''),
          maxBuffer: 1024 * 1024 * 1024,
        }),
        asked
      )
    : new Map<string, string>();
  return (file) => texts.get(file);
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
      found = scanFiles(
        staged,
        stagedText(
          root,
          staged.filter((file) => !BINARY.test(file))
        )
      );
      if (denyListHits(currentBranch(root)).length) {
        found.unshift('the branch name');
      }
    } else {
      found = scanFiles(
        git(root, 'ls-files', '-z').split('\0').filter(Boolean),
        workingTreeText(root)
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
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
