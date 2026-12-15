import {describe, expect, it} from 'vitest';
import {refusal, stripMessages} from './session-command-guard';

describe('stripMessages', () => {
  it('drops heredoc bodies and quoted text with spaces, keeps quoted words', () => {
    expect(
      stripMessages(
        `git commit -F - <<'EOF'\nchore: refuse --no-verify\nEOF\ngit log -1`
      )
    ).toBe('git commit -F - <<EOF\ngit log -1');
    expect(
      stripMessages(`git commit -m "fix: it's -n here" "--no-verify"`)
    ).toBe('git commit -m "" --no-verify');
  });
});

describe('refusal', () => {
  it.each([
    ['git commit --no-verify -m "wip"'],
    ['git commit -anm "wip"'],
    ['git push --no-verify'],
    ['HUSKY=0 git commit -m "wip"'],
    ['export HUSKY=0 && git push'],
    ['git -c core.hooksPath=/dev/null commit -m "wip"'],
    ['git config core.hooksPath .nohooks'],
    ['git add -f docs/superpowers/plan.md'],
    ['git add --force packages/openbridge-webcomponents-vue/index.ts'],
    ['git push --force origin fix/x'],
    ['git push -fu origin fix/x'],
    ['git push origin +fix/x'],
    ['cd /workspaces/ob && git push -f'],
    ['gh pr merge 1234 --squash'],
    ['gh pr merge 1234 --auto --admin'],
    ['gh api -X PUT repos/o/r/rulesets/1 --input r.json'],
    ['gh api repos/o/r/branches/develop/protection -f x=y'],
    ['gh api --method=DELETE repos/o/r/rulesets/1'],
    ['git config core.hookspath /dev/null'],
    ['git config --unset core.hooksPath'],
    ['(HUSKY=0 git commit -m wip)'],
    ['env HUSKY=0 git push'],
    ['bash -c "git push --force origin x"'],
    ["sh -c 'git commit --no-verify -m x'"],
    ['git commit --no-veri -m x'],
    ['git push --mirror origin'],
    ['gh api -X PUT repos/o/r/pulls/12/merge'],
    ['gh api repos/o/r/rulesets -fname=x'],
    [
      `gh api graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'`,
    ],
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
    ['git push --force-with-lease origin fix/x'],
    ['git push -u origin fix/x'],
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
  ])('lets %s run', (command) => {
    expect(refusal(command)).toBeNull();
  });
});
