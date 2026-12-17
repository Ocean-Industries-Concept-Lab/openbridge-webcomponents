/**
 * @module PrBodyCheck
 * @description
 * Fails a pull request whose body skips what the review needs from it.
 *
 * A snapshot baseline, a demo screenshot or an axe baseline entry turns a
 * failing check green when the same PR regenerates it, so CI cannot tell an
 * intended change from a regression; the reviewer can, but only if the body
 * says which moved and why. This check makes the body carry it:
 *
 * - every heading of `.github/pull_request_template.md`;
 * - every box under Docs ticked;
 * - every added, changed or removed visual baseline, by `component/story`
 *   (`vue-demo/<route>` for the demo);
 * - every story an entry was added for in `__a11y__/baseline.json`;
 * - every stories file that gains a `skip-test`, `skip-a11y` or `!snapshot`
 *   tag;
 * - every check the PR edits (`CHECK_FILES`, and a check script in a
 *   `package.json`), since CI runs the PR's own copy of it;
 * - every spec the PR deletes, or that loses test cases or `expect()` calls;
 * - every file that gains an `eslint-disable` or `@ts-expect-error`;
 * - no name on the deny-list (`check-deny-list.ts`) in the title, the body,
 *   the branch name, the commit messages or the squash message auto-merge is
 *   armed with, which the squash commit, the changelog and the release notes
 *   are made of;
 * - and no hand edit to `CHANGELOG.md`, which the release writes, other than
 *   one that rewrites lines carrying a name on the deny-list.
 *
 * It needs no dependencies, so the workflow runs it with plain Node:
 *
 * ```bash
 * node packages/openbridge-webcomponents/script/check-pr-body.ts \
 *   --body-file body.md --title 'fix: …' --base origin/develop
 * ```
 *
 * In CI it reads the title, the body, the branch, the base branch and the
 * armed squash message from the pull_request event, and skips bots.
 * `--head <ref>` checks commits that are not checked out: `pr-body-base.yml`
 * runs the default branch's copy of this file against the PR's head that way.
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DENY_LIST, denyListHits, type DenyList} from './check-deny-list.ts';

/** Every `## ` heading of the PR template, without its parenthetical. */
export function templateHeadings(template: string): string[] {
  return Array.from(template.matchAll(/^##\s+(.+?)\s*$/gm), (m) =>
    normalizeHeading(m[1])
  );
}

function normalizeHeading(heading: string): string {
  return heading
    .replace(/\(.*?\)/g, '')
    .replace(/[:.]+$/, '')
    .trim()
    .toLowerCase();
}

/** Template headings the body does not have. */
export function missingHeadings(body: string, headings: string[]): string[] {
  const present = new Set(templateHeadings(body));
  return headings.filter((heading) => !present.has(heading));
}

/** The unticked boxes of the body's Docs section. */
export function untickedDocsBoxes(body: string): string[] {
  const section = /^##\s+Docs\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/m.exec(body);
  if (!section) return [];
  return Array.from(section[1].matchAll(/^\s*[-*]\s+\[ \]\s*(.*)$/gm), (m) =>
    m[1].trim()
  );
}

/**
 * The name a body uses for a visual baseline: `component/story` for a
 * Storybook baseline, `vue-demo/<route>` for a demo screenshot, or null for
 * any other file.
 */
export function baselineId(file: string): string | null {
  const demo =
    /^packages\/vue-demo\/e2e\/visual\/__screenshots__\/linux\/(.+)\.png$/.exec(
      file
    );
  if (demo) return `vue-demo/${demo[1]}`;
  const storybook =
    /^packages\/[\w-]+\/__vis__\/linux\/__baselines__\/(?:.*\/)?([\w.-]+)\.stories\.tsx?\/(.+?)(?:-auto)?\.png$/.exec(
      file
    );
  return storybook ? `${storybook[1]}/${storybook[2]}` : null;
}

/** Story ids that gained a rule in the axe baseline. */
export function addedA11yStories(
  base: Record<string, string[]>,
  head: Record<string, string[]>
): string[] {
  return Object.entries(head)
    .filter(([story, rules]) => rules.some((r) => !base[story]?.includes(r)))
    .map(([story]) => story);
}

/**
 * A path as git prints it, unquoted: git quotes a path with a quote, a
 * backslash or a control character in it, and escapes those as in C.
 */
export function gitPath(field: string): string {
  if (!field.startsWith('"') || !field.endsWith('"')) return field;
  const quoted = field.slice(1, -1);
  const bytes: number[] = [];
  const escapes: Record<string, number> = {
    a: 7,
    b: 8,
    t: 9,
    n: 10,
    v: 11,
    f: 12,
    r: 13,
  };
  for (let i = 0; i < quoted.length; i++) {
    const octal = /^\\([0-7]{3})/.exec(quoted.slice(i));
    if (octal) {
      bytes.push(parseInt(octal[1], 8));
      i += 3;
    } else if (quoted[i] === '\\') {
      const c = quoted[++i] ?? '';
      bytes.push(escapes[c] ?? c.charCodeAt(0));
    } else {
      const char = String.fromCodePoint(quoted.codePointAt(i) ?? 0);
      bytes.push(...Buffer.from(char));
      i += char.length - 1;
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

/** The file a unified diff's `+++` line names, or '' for a deleted file. */
function diffTarget(line: string): string | undefined {
  if (!line.startsWith('+++ ')) return undefined;
  const target = gitPath(line.slice(4));
  return target.startsWith('b/') ? target.slice(2) : '';
}

/** Stories files whose added lines carry an opt-out tag, from a unified diff. */
export function filesAddingOptOuts(diff: string): string[] {
  const files = new Set<string>();
  let file = '';
  for (const line of diff.split('\n')) {
    const target = diffTarget(line);
    if (target !== undefined) {
      file = target;
      continue;
    }
    if (
      file.endsWith('.stories.ts') &&
      line.startsWith('+') &&
      /['"](skip-test|skip-a11y|!snapshot)['"]/.test(line)
    ) {
      files.add(path.basename(file));
    }
  }
  return [...files];
}

/**
 * The files that decide whether a change passes: lint configs and rules, the
 * check scripts, test thresholds, workflows, hooks and review settings.
 */
export const CHECK_FILES: RegExp[] = [
  /^packages\/[\w-]+\/eslint[\w.-]*\.config\.[cm]?[jt]s$/,
  /^packages\/[\w-]+\/(vitest|playwright)[\w.-]*\.config\.[cm]?ts$/,
  /^packages\/[\w-]+\/tsconfig[\w.-]*\.json$/,
  /^(packages\/[\w-]+\/)?\.prettier(rc[\w.]*|ignore)$/,
  /^packages\/openbridge-webcomponents\/script\/(check-|eslint-)[\w.-]+\.(ts|mjs)$/,
  /^packages\/openbridge-webcomponents\/script\/(ci-coverage\.test|session-command-guard|sync-agent-docs|strip-palette-export|a11y-reporter)\.ts$/,
  /^packages\/openbridge-webcomponents\/fix-imports\.mjs$/,
  /^packages\/openbridge-webcomponents\/\.storybook\/(a11y-rules|test-pass-annotations|vitest[\w.-]*\.setup)\.ts$/,
  /^\.github\/workflows\//,
  /^\.github\/(CODEOWNERS|pull_request_template\.md)$/,
  /^\.husky\/[^_]/,
  /^\.claude\/(settings\.json$|agents\/)/,
  /^\.github\/(hooks|agents)\//,
  /^\.cursor\/(hooks\.json$|agents\/)/,
  /^\.codex\//,
  /^docs\/agents\/roles\//,
  /^\.coderabbit\.ya?ml$/,
];

/** The changed files that are checks. */
export function changedChecks(changedFiles: string[]): string[] {
  return changedFiles.filter((file) => CHECK_FILES.some((re) => re.test(file)));
}

/** The `scripts` of a package.json; none when it is absent or does not parse. */
function scriptsOf(source?: string): Record<string, unknown> {
  try {
    const scripts = source === undefined ? {} : JSON.parse(source).scripts;
    return scripts && typeof scripts === 'object' ? scripts : {};
  } catch {
    return {};
  }
}

/**
 * The package.json files whose lint, check, test, typecheck or format scripts
 * the PR adds, removes or edits. A dependency named like one does not count.
 */
export function filesEditingCheckScripts(changes: FileChange[]): string[] {
  const isCheck = (name: string) =>
    /^(lint|check|test|typecheck|format|fix-imports)[\w:.-]*$/.test(name);
  return changes
    .filter(({base, head}) => {
      const before = scriptsOf(base);
      const after = scriptsOf(head);
      return [...new Set([...Object.keys(before), ...Object.keys(after)])]
        .filter(isCheck)
        .some((name) => before[name] !== after[name]);
    })
    .map(({file}) => file);
}

/** Whether `c` opens a string, template or regex literal after the code character `last`. */
function opensLiteral(c: string, last: string): boolean {
  return (
    c === '"' ||
    c === "'" ||
    c === '`' ||
    (c === '/' && /^$|[(,=:[!&|?{};+\-*%<>~^]$/.test(last))
  );
}

/** Where the literal opened at `start` closes, or the line or source ends. */
function literalEnd(source: string, start: number): number {
  const c = source[start];
  let inClass = false;
  let j = start + 1;
  for (; j < source.length; j++) {
    const d = source[j];
    if (d === '\\') {
      j++;
    } else if (d === '\n' && c !== '`') {
      break;
    } else if (c === '/' && (d === '[' || d === ']')) {
      inClass = d === '[';
    } else if (d === c && !inClass) {
      break;
    }
  }
  return j;
}

/**
 * The source with its comments removed and the text of its string, template
 * and regex literals left out, so a commented-out test, or test code inside a
 * fixture string, is not counted.
 */
export function codeOnly(source: string): string {
  let out = '';
  let last = '';
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    const next = source[i + 1];
    if (c === '/' && next === '/') {
      const end = source.indexOf('\n', i);
      i = (end < 0 ? source.length : end) - 1;
      continue;
    }
    if (c === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      i = end < 0 ? source.length : end + 1;
      out += ' ';
      continue;
    }
    if (opensLiteral(c, last)) {
      out += c + c;
      last = c;
      i = literalEnd(source, i);
      continue;
    }
    out += c;
    if (!/\s/.test(c)) last = c;
  }
  return out;
}

/** The test cases and `expect()` calls a spec runs. */
export function testCounts(source: string): {cases: number; expects: number} {
  const code = codeOnly(source);
  const count = (re: RegExp) => code.match(re)?.length ?? 0;
  return {
    cases: count(/(?<![\w$.])(?:it|test)(?:\.\w+)*\s*\(/g),
    expects: count(/(?<![\w$.])expect(?:\.\w+)*\s*\(/g),
  };
}

/** A file the PR changes, read at the merge base and at the head. */
export interface FileChange {
  file: string;
  /** The source at the merge base; absent for a spec the PR adds. */
  base?: string;
  /** The source at the head; absent for a spec the PR deletes. */
  head?: string;
}

/** Specs deleted, or left with fewer test cases or `expect()` calls. */
export function weakenedSpecs(changes: FileChange[]): string[] {
  return changes
    .filter(({base, head}) => {
      if (base === undefined) return false;
      if (head === undefined) return true;
      const before = testCounts(base);
      const after = testCounts(head);
      return after.cases < before.cases || after.expects < before.expects;
    })
    .map(({file}) => file);
}

/**
 * A line of code with the text of its string, template and regex literals
 * blanked and its comments kept, at the same length.
 */
function blankLiterals(line: string): string {
  let out = '';
  let last = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    const close = line.startsWith('//', i)
      ? '\n'
      : line.startsWith('/*', i)
        ? '*/'
        : line.startsWith('<!--', i)
          ? '-->'
          : '';
    if (close) {
      const at = line.indexOf(close, i + 2);
      const stop = at < 0 ? line.length : at + close.length;
      out += line.slice(i, stop);
      i = stop - 1;
      continue;
    }
    if (opensLiteral(c, last)) {
      const stop = Math.min(literalEnd(line, i) + 1, line.length);
      out += c + ' '.repeat(stop - i - 1);
      last = c;
      i = stop - 1;
      continue;
    }
    out += c;
    if (!/\s/.test(c)) last = c;
  }
  return out;
}

const DIRECTIVE =
  /(\/\/|\/\*|<!--)\s*(eslint-disable(-next-line|-line)?|eslint-enable|@ts-(expect-error|ignore|nocheck))(?![\w-])/;
const HTML_DIRECTIVE =
  /(<!--)\s*(eslint-disable(-next-line|-line)?|eslint-enable|@ts-(expect-error|ignore|nocheck))(?![\w-])/;

/** A suppression as the checks see it: the directive and the rules it turns off, without its reason. */
interface Suppression {
  directive: string;
  /** Sorted; none means every rule. */
  rules: string[];
}

/**
 * The suppression on a line of code: a directive that opens a comment, not
 * one inside a string. An HTML comment counts anywhere, since a Vue template
 * line is not code the literal scan can read.
 */
function suppressionOn(text: string): Suppression | undefined {
  const directive =
    DIRECTIVE.exec(blankLiterals(text)) ?? HTML_DIRECTIVE.exec(text);
  if (!directive) return undefined;
  if (directive[2].startsWith('@ts-')) {
    return {directive: directive[2], rules: []};
  }
  const rest = text.slice(directive.index + directive[0].length);
  const rules = rest
    .split(/--|\*\/|-->/)[0]
    .split(/[\s,]+/)
    .filter(Boolean);
  return {directive: directive[2], rules: [...new Set(rules)].sort()};
}

/** Whether `removed` turned off at least what `added` does. */
const covers = (removed: Suppression, added: Suppression) =>
  removed.directive === added.directive &&
  (removed.rules.length === 0 ||
    (added.rules.length > 0 &&
      added.rules.every((rule) => removed.rules.includes(rule))));

/**
 * Whether a credit, a removed suppression or an added `eslint-enable`, pays
 * a debt: an added suppression, or a removed `eslint-enable` that let a
 * block run on. Removing the block's opener pays for its closer.
 */
const pays = (credit: Suppression, debt: Suppression) =>
  (debt.directive === 'eslint-enable' &&
    credit.directive === 'eslint-disable') ||
  covers(credit, debt);

/** The debts left unpaid when each credit pays at most one, matched so that most are paid. */
function unpaid(debts: Suppression[], credits: Suppression[]): Suppression[] {
  const payer: (number | undefined)[] = credits.map(() => undefined);
  const pay = (debt: number, tried: Set<number>): boolean =>
    credits.some((credit, at) => {
      if (tried.has(at) || !pays(credit, debts[debt])) return false;
      tried.add(at);
      const held = payer[at];
      if (held !== undefined && !pay(held, tried)) return false;
      payer[at] = debt;
      return true;
    });
  return debts.filter((_, debt) => !pay(debt, new Set()));
}

/**
 * Files that gain a lint or type-check suppression, from a unified diff: an
 * added directive, or a removed `eslint-enable`, that nothing removed pays for.
 */
export function filesAddingSuppressions(diff: string): string[] {
  const debts = new Map<string, Suppression[]>();
  const credits = new Map<string, Suppression[]>();
  let file = '';
  let header = false;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git')) {
      header = true;
      file = '';
      continue;
    }
    if (header) {
      const target = diffTarget(line);
      if (target !== undefined) file = target;
      if (line.startsWith('@@')) header = false;
      continue;
    }
    if (!file || !/^[+-]/.test(line)) continue;
    const suppression = suppressionOn(line.slice(1));
    if (!suppression) continue;
    const enable = suppression.directive === 'eslint-enable';
    const side = line.startsWith('+') !== enable ? debts : credits;
    side.set(file, [...(side.get(file) ?? []), suppression]);
  }
  return [...debts]
    .filter(([name, owed]) => unpaid(owed, credits.get(name) ?? []).length > 0)
    .map(([name]) => name);
}

/** A record of `git diff --name-status -z`: the status, then the path, or both paths of a rename. */
export interface StatusRecord {
  status: string;
  paths: string[];
}

export function statusRecords(output: string): StatusRecord[] {
  const fields = output.split('\0');
  const records: StatusRecord[] = [];
  for (let i = 0; fields[i];) {
    const status = fields[i++];
    const count = /^[RC]/.test(status) ? 2 : 1;
    records.push({status, paths: fields.slice(i, i + count)});
    i += count;
  }
  return records;
}

/**
 * The spec files among the status records, read at both ends by `show`. A
 * spec renamed to a name no test run collects counts as deleted.
 */
export function specChangesFrom(
  records: StatusRecord[],
  show: (side: 'base' | 'head', file: string) => string | undefined
): FileChange[] {
  const isSpec = (file?: string) =>
    !!file && /\.(spec|test)\.[cm]?[jt]sx?$/.test(file);
  return records
    .filter(({paths: [from, to]}) => isSpec(from) || isSpec(to))
    .map(({status, paths: [from, to]}) => {
      const now = to ?? from;
      const gone = status.startsWith('D') || (isSpec(from) && !isSpec(now));
      return {
        file: isSpec(now) ? now : from,
        base: status.startsWith('A') ? undefined : show('base', from),
        head: gone ? undefined : show('head', now),
      };
    });
}

/** Names the body does not mention. */
export function unmentioned(body: string, names: string[]): string[] {
  return names.filter((name) => !body.includes(name));
}

/**
 * The files the body does not name, each by the shortest name it takes: the
 * path, or a tail of it down to the file name that no other listed file shares.
 * A name counts whole: `data.spec.ts` does not name `a.spec.ts`.
 */
export function unnamedFiles(body: string, files: string[]): string[] {
  const listed = [...new Set(files)];
  const shared = (file: string, tail: string) =>
    listed.some(
      (other) =>
        other !== file && (other === tail || other.endsWith(`/${tail}`))
    );
  const named = (name: string) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\w.-])${escaped}(?![\\w-]|\\.\\w)`).test(body);
  };
  return listed.flatMap((file) => {
    const parts = file.split('/');
    const names = parts
      .map((_, at) => parts.slice(at).join('/'))
      .filter((tail, at) => at === 0 || !shared(file, tail));
    return names.some(named) ? [] : [names[names.length - 1]];
  });
}

/** The parts of the PR text that carry a name on the deny-list. */
export function denyListedParts(
  parts: Record<string, string>,
  list: DenyList = DENY_LIST
): string[] {
  return Object.entries(parts)
    .filter(([, text]) => denyListHits(text, list).length)
    .map(([part]) => part);
}

/**
 * Whether a CHANGELOG diff only rewrites lines that carry a name on the
 * deny-list: each line it removes carries one, and no hunk adds more lines
 * than it removes.
 */
export function onlyRewritesDenyListed(
  diff: string,
  list: DenyList = DENY_LIST
): boolean {
  let header = false;
  let removed = 0;
  let added = 0;
  let any = false;
  let rewrites = true;
  const endHunk = () => {
    if (added > removed) rewrites = false;
    removed = added = 0;
  };
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git') || line.startsWith('@@')) {
      endHunk();
      header = line.startsWith('diff --git');
    } else if (!header && line.startsWith('-')) {
      removed++;
      any = true;
      if (!denyListHits(line.slice(1), list).length) rewrites = false;
    } else if (!header && line.startsWith('+')) {
      added++;
    }
  }
  endHunk();
  return any && rewrites;
}

export interface PrFacts {
  title: string;
  body: string;
  branch: string;
  commitMessages: string;
  squashMessage: string;
  template: string;
  changedFiles: string[];
  /** The former paths of the files the PR renames. */
  renamedFrom: string[];
  changelogDiff: string;
  a11yBase: Record<string, string[]>;
  a11yHead: Record<string, string[]>;
  storiesDiff: string;
  specChanges: FileChange[];
  codeDiff: string;
  packageChanges: FileChange[];
}

export function checkPrBody(
  facts: PrFacts,
  list: DenyList = DENY_LIST
): string[] {
  const problems: string[] = [];
  const named = denyListedParts(
    {
      title: facts.title,
      body: facts.body,
      'branch name': facts.branch,
      'commit messages': facts.commitMessages,
      'squash message': facts.squashMessage,
    },
    list
  );
  if (named.length) {
    problems.push(
      `A name on the deny-list, in the ${named.join(', ')}: reword it; the squash commit, the changelog and the release notes are made from this text (docs/agents/coding-standards.md § Deny-list).`
    );
  }
  const headings = missingHeadings(
    facts.body,
    templateHeadings(facts.template)
  );
  if (headings.length) {
    problems.push(
      `Missing template sections: ${headings.join(', ')}. The body follows .github/pull_request_template.md; write "None" under a section that has nothing.`
    );
  }
  const boxes = untickedDocsBoxes(facts.body);
  if (boxes.length) {
    problems.push(
      `Unticked Docs boxes: ${boxes.join(' | ')}. Tick each one, with the reason when the answer is "not needed".`
    );
  }
  const baselines = unmentioned(
    facts.body,
    facts.changedFiles.map(baselineId).filter((id): id is string => !!id)
  );
  if (baselines.length) {
    problems.push(
      `Baselines this PR adds, moves or removes, not named in the body: ${baselines.join(', ')}. Name each one in Verification with why it moved.`
    );
  }
  const a11y = unmentioned(
    facts.body,
    addedA11yStories(facts.a11yBase, facts.a11yHead)
  );
  if (a11y.length) {
    problems.push(
      `Stories added to __a11y__/baseline.json, not named in the body: ${a11y.join(', ')}. Name each one with the reason its violation stays.`
    );
  }
  const optOuts = unmentioned(
    facts.body,
    filesAddingOptOuts(facts.storiesDiff)
  );
  if (optOuts.length) {
    problems.push(
      `Stories files that gain a skip-test, skip-a11y or !snapshot tag, not named in the body: ${optOuts.join(', ')}. Name each one with the reason.`
    );
  }
  const checks = unnamedFiles(facts.body, [
    ...new Set([
      ...changedChecks([...facts.changedFiles, ...facts.renamedFrom]),
      ...filesEditingCheckScripts(facts.packageChanges),
    ]),
  ]);
  if (checks.length) {
    problems.push(
      `Checks this PR changes, not named in the body: ${checks.join(', ')}. Name each one with what it lets through now that it did not before, or "nothing"; CI runs the PR's own copy of a check.`
    );
  }
  const specs = unnamedFiles(facts.body, weakenedSpecs(facts.specChanges));
  if (specs.length) {
    problems.push(
      `Specs this PR deletes, or that lose test cases or expect() calls, not named in the body: ${specs.join(', ')}. Name each one with where the assertions went or why they are no longer needed.`
    );
  }
  const suppressions = unnamedFiles(
    facts.body,
    filesAddingSuppressions(facts.codeDiff)
  );
  if (suppressions.length) {
    problems.push(
      `Files that gain an eslint-disable or @ts-expect-error, not named in the body: ${suppressions.join(', ')}. Name each one with the reason.`
    );
  }
  if (
    facts.changedFiles.some((f) => /(^|\/)CHANGELOG\.md$/.test(f)) &&
    !onlyRewritesDenyListed(facts.changelogDiff, list)
  ) {
    problems.push(
      'CHANGELOG.md is written by the release (docs/agents/ci-and-release.md); drop the edit. The one hand edit it takes rewrites lines that carry a name on the deny-list.'
    );
  }
  return problems;
}

function git(root: string, ...args: string[]): string {
  return execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
}

function readJson(text: string): Record<string, string[]> {
  return text.trim() ? JSON.parse(text) : {};
}

function main() {
  const root = git(process.cwd(), 'rev-parse', '--show-toplevel').trim();
  const arg = (name: string) => {
    const at = process.argv.indexOf(name);
    return at > 0 ? process.argv[at + 1] : undefined;
  };
  let body = '';
  let title = arg('--title') ?? '';
  let branch = '';
  let squashMessage = '';
  let base = arg('--base');
  const bodyFile = arg('--body-file');
  if (bodyFile) {
    body = fs.readFileSync(bodyFile, 'utf8');
  } else if (process.env.GITHUB_EVENT_PATH) {
    const event = JSON.parse(
      fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')
    );
    if (event.pull_request?.user?.type === 'Bot') {
      console.log('check-pr-body: a bot opened this PR; skipped.');
      return;
    }
    body = event.pull_request?.body ?? '';
    title = event.pull_request?.title ?? '';
    branch = event.pull_request?.head?.ref ?? '';
    const autoMerge = event.pull_request?.auto_merge;
    squashMessage = [autoMerge?.commit_title, autoMerge?.commit_message]
      .filter(Boolean)
      .join('\n');
    base ??= `origin/${event.pull_request?.base?.ref}`;
  } else {
    console.error(
      'check-pr-body: pass --body-file, or run in a pull_request workflow.'
    );
    process.exit(2);
  }
  base ??= 'origin/develop';
  if (!branch) {
    try {
      branch = git(root, 'symbolic-ref', '--short', '-q', 'HEAD').trim();
    } catch {
      branch = '';
    }
  }
  const head = arg('--head') ?? 'HEAD';
  const range = `${base}...${head}`;
  const mergeBase = git(root, 'merge-base', base, head).trim();
  const showFile = (ref: string, file: string) => {
    try {
      return git(root, 'show', `${ref}:${file}`);
    } catch {
      return undefined;
    }
  };
  const a11yPath = 'packages/openbridge-webcomponents/__a11y__/baseline.json';
  const show = (ref: string) => showFile(ref, a11yPath) ?? '';
  const records = statusRecords(
    git(root, 'diff', '--name-status', '-z', '-M', range)
  );
  const specChanges = specChangesFrom(records, (side, file) =>
    showFile(side === 'base' ? mergeBase : head, file)
  );
  const changedFiles = records.map(({paths}) => paths[paths.length - 1]);
  const diff = (...paths: string[]) =>
    git(root, 'diff', '--unified=0', range, '--', ...paths);
  const problems = checkPrBody({
    title,
    body,
    branch,
    commitMessages: git(root, 'log', '--format=%B', `${base}..${head}`),
    squashMessage,
    template: fs.readFileSync(
      path.join(root, '.github/pull_request_template.md'),
      'utf8'
    ),
    changedFiles,
    renamedFrom: records
      .filter(({paths}) => paths.length === 2)
      .map(({paths}) => paths[0]),
    changelogDiff: diff('*CHANGELOG.md'),
    a11yBase: readJson(show(mergeBase)),
    a11yHead: readJson(show(head)),
    storiesDiff: diff('*.stories.ts'),
    specChanges,
    codeDiff: diff('*.ts', '*.tsx', '*.mts', '*.mjs', '*.js', '*.cjs', '*.vue'),
    packageChanges: changedFiles
      .filter((file) => /(^|\/)package\.json$/.test(file))
      .map((file) => ({
        file,
        base: showFile(mergeBase, file),
        head: showFile(head, file),
      })),
  });
  for (const problem of problems) console.error(`- ${problem}`);
  if (problems.length) {
    console.error(
      `\n${problems.length} problem(s) with the PR body; edit it and this check runs again (docs/agents/development-cycle.md § 10).`
    );
    process.exit(1);
  }
  console.log(
    'check-pr-body: the body carries the template and names every baseline, check and spec the PR moves.'
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
