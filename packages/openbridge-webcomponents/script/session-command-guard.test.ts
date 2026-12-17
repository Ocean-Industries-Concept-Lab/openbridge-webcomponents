import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';
import {commandFrom, refusal, simpleCommands} from './session-command-guard';

describe('simpleCommands', () => {
  it('drops heredoc bodies and reads quoted text with spaces as a message', () => {
    expect(
      simpleCommands(
        `git commit -F - <<'EOF'\nchore: refuse --no-verify\nEOF\ngit log -1`
      )
    ).toEqual([
      ['git', 'commit', '-F', '-', '<<EOF'],
      ['git', 'log', '-1'],
    ]);
    expect(
      simpleCommands(`git commit -m "fix: it's -n here" "--no-verify"`)
    ).toEqual([['git', 'commit', '-m', '""', '--no-verify']]);
  });

  it('reads a quoted command substitution as text of its word', () => {
    expect(simpleCommands('echo "x $(git push) y"')).toEqual([['echo', '""']]);
  });

  it('splits on separators outside quotes only', () => {
    expect(simpleCommands('cd a && (git push; echo "x; y") | cat')).toEqual([
      ['cd', 'a'],
      ['git', 'push'],
      ['echo', '""'],
      ['cat'],
    ]);
  });
});

describe('refusal', () => {
  it.each([
    ['git commit --no-verify -m "wip"'],
    ['git commit -anm "wip"'],
    ['OB_PRE_PUSH_CHECK=1 git push --no-verify'],
    ['HUSKY=0 git commit -m "wip"'],
    ['export HUSKY=0 OB_PRE_PUSH_CHECK=1 && git push'],
    ['git -c core.hooksPath=/dev/null commit -m "wip"'],
    ['git config core.hooksPath .nohooks'],
    ['git add -f docs/superpowers/plan.md'],
    ['git add --force packages/openbridge-webcomponents-vue/index.ts'],
    ['OB_PRE_PUSH_CHECK=1 git push --force origin fix/x'],
    ['OB_PRE_PUSH_CHECK=1 git push -fu origin fix/x'],
    ['OB_PRE_PUSH_CHECK=1 git push origin +fix/x'],
    ['cd /workspaces/ob && OB_PRE_PUSH_CHECK=1 git push -f'],
    ['gh pr merge 1234 --squash'],
    ['gh pr merge 1234 --auto --admin'],
    ['gh api -X PUT repos/o/r/rulesets/1 --input r.json'],
    ['gh api repos/o/r/branches/develop/protection -f x=y'],
    ['gh api --method=DELETE repos/o/r/rulesets/1'],
    ['git config core.hookspath /dev/null'],
    ['git config --unset core.hooksPath'],
    ['(HUSKY=0 git commit -m wip)'],
    ['env HUSKY=0 OB_PRE_PUSH_CHECK=1 git push'],
    ['bash -c "OB_PRE_PUSH_CHECK=1 git push --force origin x"'],
    ["sh -c 'git commit --no-verify -m x'"],
    ['git commit --no-veri -m x'],
    ['OB_PRE_PUSH_CHECK=1 git push --mirror origin'],
    ['gh api -X PUT repos/o/r/pulls/12/merge'],
    ['gh api repos/o/r/rulesets -fname=x'],
    ['git push -u origin fix/x'],
    ['OB_PRE_PUSH_CHECK=0 git push'],
    ['git -C /workspaces/ob push origin fix/x'],
    ["sh -c 'git push origin fix/x'"],
    ['OB_PRE_PUSH_CHECK=1 true && git push origin fix/x'],
    ['OB_PRE_PUSH_CHECK=1; git push origin fix/x'],
    ['git push origin HEAD:fix/x :fix/old'],
    ['git push origin :'],
    ['$env:HUSKY=0; git commit -m wip'],
    [
      `gh api graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'`,
    ],
    [
      `gh api -H 'Accept: application/json' graphql -f query='mutation { updateRepositoryRuleset(input: {}) { clientMutationId } }'`,
    ],
    [`git -c "core.hooksPath=/tmp/no hooks" commit -m wip`],
    [`git "-ccore.hooksPath=/tmp/no hooks" commit -m wip`],
    ['echo "$(git push origin fix/x)"'],
    ['echo "done: `git commit --no-verify -m x`"'],
    ['echo "$(echo "$(git push origin fix/x)")"'],
    [`bash <<'EOF'\ngit push origin fix/x\nEOF`],
    [`cat <<'EOF' | sh\ngit commit --no-verify -m x\nEOF`],
    [`git commit -F - <<EOF\nchore: x $(git push origin fix/x)\nEOF`],
    ['bash <<< "git push origin fix/x"'],
    ['cat <<< x\ngit commit --no-verify -m x'],
    ['echo "<<X"\ngit push --no-verify origin fix/x'],
    ['echo $((1<<2))\ngit commit --no-verify -m x\n2'],
    ['cat <<EOF\nno terminator\ngit commit --no-verify -m x'],
    ["# don't skip hooks\ngit commit --no-verify -m x"],
    ['if true; then git commit --no-verify -m x; fi'],
    ['for f in a; do git push --no-verify; done'],
    ['if true; then HUSKY=0 git commit -m x; fi'],
    ['! git commit --no-verify -m x'],
    ['{ git commit --no-verify -m x; }'],
    ['timeout 60 git push origin fix/x'],
    ['nice -n 10 git commit --no-verify -m x'],
    ['echo x | xargs -I {} git commit --no-verify -m {}'],
    ['stdbuf -o L git push origin fix/x'],
    ['sudo -u root git push origin fix/x'],
    ['OB_PRE_PUSH_CHECK=1 git push origin -- +fix/x'],
    ['git push origin :fix/old -- HEAD:fix/x'],
  ])('refuses %s', (command) => {
    expect(refusal(command)).not.toBeNull();
  });

  it.each([
    [`git commit -F - <<'EOF'\nchore: refuse --no-verify and HUSKY=0\nEOF`],
    [
      `git commit -F - <<'EOF'\nchore: check bash -c "git push --force" too\nEOF`,
    ],
    ['git commit -m "docs: say why git add -f is refused"'],
    ['git commit --amend --no-edit'],
    ['git add -A'],
    ['OB_PRE_PUSH_CHECK=1 git push --force-with-lease origin fix/x'],
    ['OB_PRE_PUSH_CHECK=1 git push -u origin fix/x'],
    ['export OB_PRE_PUSH_CHECK=1 && git push'],
    ['git push origin --delete fix/old'],
    ['git push origin :fix/old'],
    ['git push --help'],
    ['git log --format=%B -n 3'],
    ['gh pr merge 1234 --auto --squash'],
    ['gh pr merge 1234 --disable-auto'],
    ['gh api repos/o/r/rulesets/1'],
    ['gh api repos/o/r/pulls/1/comments -f body=x'],
    ['npm run check'],
    ['git config --get core.hooksPath'],
    ['git config core.hooksPath'],
    ['grep -rn HUSKY=0 docs'],
    ['git grep -n -- --no-verify'],
    ['git log --no-verify-signatures'],
    ['gh pr merge --help'],
    ['gh api repos/o/r/pulls/12/merge'],
    ['echo git push'],
    ['printf "%s\\n" git push'],
    ['echo gh pr merge 12'],
    [`git commit -m 'docs: block bash -c "git push --force"'`],
    [`git commit -m "docs: explain sh -c 'git push origin fix/x'"`],
    [
      'git commit -m "chore: say why gh api graphql mergePullRequest is refused"',
    ],
    ['$env:OB_PRE_PUSH_CHECK=1; git push origin fix/x'],
    ['$env:OB_PRE_PUSH_CHECK = "1"; git push origin fix/x'],
    ["OB_PRE_PUSH_CHECK=1 sh -c 'git push origin fix/x'"],
    ['env OB_PRE_PUSH_CHECK=1 git push origin fix/x'],
    ['git push origin :fix/old :fix/older'],
    ['git status # git push'],
    ['echo "a # b" && git status'],
    ['echo $# && git status'],
    ['OB_PRE_PUSH_CHECK=1 timeout 300 git push origin fix/x'],
    ['git push origin -- :fix/old'],
    [`git commit -F - <<'EOF'\nfix: x\nEOF\n# done`],
    ['echo "$(git log -1 --format=%B)"'],
    ["echo '$(git push origin fix/x)'"],
    ['echo "\\$(git push origin fix/x)"'],
    [`git commit -F - <<'EOF'\nchore: say why $(git push) is refused\nEOF`],
    [`git commit -F - <<EOF\nchore: one line $(echo x)\nEOF`],
    ['git commit -m "fix: drop -c core.hooksPath=x from the docs"'],
    [
      `gh api -H 'Accept: application/json' graphql -f query='query { viewer { login } }'`,
    ],
  ])('lets %s run', (command) => {
    expect(refusal(command)).toBeNull();
  });
});

describe('commandFrom', () => {
  it.each([
    ['Claude-format hooks', {tool_name: 'Bash', tool_input: {command: 'ls'}}],
    ['Cursor', {hook_event_name: 'beforeShellExecution', command: 'ls'}],
    ['Copilot', {toolName: 'bash', toolArgs: '{"command":"ls"}'}],
  ])('reads the command %s send', (_, input) => {
    expect(commandFrom(input)).toBe('ls');
  });

  it('finds no command in another tool call or a malformed one', () => {
    expect(commandFrom({toolName: 'edit', toolArgs: '{"path":"a.ts"}'})).toBe(
      null
    );
    expect(commandFrom({toolArgs: 'not json'})).toBe(null);
    expect(commandFrom(null)).toBe(null);
  });
});

describe('the hook', () => {
  const script = fileURLToPath(
    new URL('./session-command-guard.ts', import.meta.url)
  );
  const run = (input: unknown) =>
    spawnSync(process.execPath, [script], {
      input: JSON.stringify(input),
      encoding: 'utf8',
    });

  it('blocks with exit code 2, the reason on stderr and a deny on stdout', () => {
    const result = run({tool_input: {command: 'git commit --no-verify'}});
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('--no-verify');
    expect(JSON.parse(result.stdout)).toMatchObject({
      permission: 'deny',
      permissionDecision: 'deny',
    });
  });

  it('lets a command through with exit code 0 and no output', () => {
    const result = run({
      toolName: 'bash',
      toolArgs: '{"command":"git status"}',
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
  });
});
