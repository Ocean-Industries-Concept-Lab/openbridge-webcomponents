---
applyTo: "packages/openbridge-webcomponents/src/**,!packages/openbridge-webcomponents/src/icons/**,!packages/openbridge-webcomponents/src/generated/**,!packages/openbridge-webcomponents/src/manual-icon/**,packages/vue-demo/src/**,packages/vue-demo/e2e/**"
---

<!-- GENERATED FILE — DO NOT EDIT.
     Source: docs/agents/development-cycle.md
     Regenerate: npm run agents:sync -w packages/openbridge-webcomponents -->

# Development Cycle

[`working-method.md`](../../docs/agents/working-method.md) says how to think before the first
edit. This doc is the order of the commands from a fresh clone to a merged
pull request, for a change verified in Storybook and in the vue demo. Blocks
run from `packages/openbridge-webcomponents`; one that starts elsewhere says
so on its first line. The other docs carry the reasons, this one carries the
sequence.

## 1. A fresh clone, or a rebuilt container

```bash
npm install --no-save                          # repo root: links the workspaces, installs husky, writes CLAUDE.md and the adapters
cd packages/openbridge-webcomponents
npm run build                                  # translations, then vite → dist/
npm run analyze                                # custom-elements.json is gitignored: every checkout regenerates it
npx playwright install --with-deps chromium    # the browser the specs and the snapshots run in
```

The devcontainer's `postCreateCommand` runs all of this; a clone outside it
runs the four by hand. `--no-save` keeps the committed lockfile: it lists the
generated wrapper packages, and a plain `npm install` in a tree without them
rewrites it. Without the manifest a story's args never reach the
element, so a snapshot run without `analyze` captures the defaults
([`testing-visual.md`](../../docs/agents/testing-visual.md)). The shared editor settings live in
`devcontainer.json`, the personal ones in the gitignored
`.vscode/settings.json` ([`.devcontainer/README.md`](../../.devcontainer/README.md)).

## 2. Before the first edit

```bash
git switch -c feat/<issue>-<slug> origin/develop
gh issue view <n> --comments                                 # the decision and the cross-links
gh pr list --state all --search "<component>" --limit 40
```

Read the tracker and the family doc first
([`working-method.md` § History](../../docs/agents/working-method.md)). A new component starts
from `npm run new:component` and its nearest sibling; the creation checklist
is `AGENTS.md` § 5.

## 3. The inner loop

```bash
npm run analyze                                              # after adding or renaming a @customElement, @property, @slot or @fires
npm run storybook                                            # :6006 when you need to look; runs analyze first
npx vitest run --config=vitest.browser.config.ts <name>      # the component's specs: keyboard, behaviour
npx vitest run --project storybook <name>                    # its stories against the committed baselines
```

`<name>` is a substring of the file path; several names are several filters,
never a regex. `npm run test:browser` and `npm run test-storybook` are the
same runs without `run`, which is watch mode outside CI.

## 4. Snapshots

Only the baselines your change is meant to move get regenerated; every other
diff is a regression to explain, not to overwrite.

```bash
npx vitest run --project storybook <name> --update           # the filter comes BEFORE the flag
npx vitest run --project storybook <name>                    # re-run without it: the new baselines must be stable
git status                                                   # only __vis__/linux/__baselines__/<family>/<name>… may have moved
```

- A new story fails every run until `--update` writes its first baseline.
  `--update` also deletes the baselines in the folders it ran that no story
  produces any more; a renamed or deleted stories file leaves its whole folder
  behind, so `git rm` that one.
- A failed spec run leaves a screenshot of the page under
  `.vitest/attachments/failure-screenshots/` (ignored).
- Compare the cropped baseline with every Figma variant value
  ([`testing-visual.md` § Checking a baseline](../../docs/agents/testing-visual.md)).
- The a11y baseline is the same ratchet: `npm run test-a11y`, and
  `npm run test-a11y:update` only for violations you fixed or, with the
  reason in the PR body, added.
- Linux only. On macOS take the Docker route in `testing-visual.md`, and check
  #1179 first — that image is unverified.

## 5. The gates, before every push

One command at the repository root runs what `build.yml` runs on every push,
in its order, and `script/ci-coverage.test.ts` fails when the two drift
apart. The pre-commit hook runs the staged-file lints, the deny-list over the
staged files and the branch name, and the three whole-package source checks
(`lint:slots`, `lint:events`, `lint:apg`); the commit-msg hook holds the
message to the deny-list. Neither hook is the gate.

With `OB_PRE_PUSH_CHECK=1` the pre-push hook runs `npm run check`. It checks
the working tree, so it refuses uncommitted or untracked files, and a push of
any commit but the checked-out one. A coding agent always pushes that way,
`OB_PRE_PUSH_CHECK=1 git push …` (`$env:OB_PRE_PUSH_CHECK=1; git push …` in
PowerShell), with a timeout of five minutes; people opt in.

`script/session-command-guard.ts` runs before every shell command an agent
runs. It refuses a push without that variable, and the commands that skip a
hook or loosen a lock: `--no-verify`, `HUSKY=0`, `git add -f`, a force push,
a merge without `--auto`, and a write to the rulesets. Claude Code, Copilot
and Cursor call it from `.claude/settings.json`, and Copilot and Cursor from
their own `.github/hooks/` and `.cursor/hooks.json` as well; the Copilot cloud
agent reads only `.github/hooks/`. Codex calls it from `.codex/hooks.json` once
`/hooks` has trusted that file. A tool without hooks gets no guard. Both are
speed bumps; the rulesets and the required checks are the lock.

```bash
(cd ../.. && npm run check)      # translations, analyze, typecheck (+ tooling), the lint chain, format,
                                 # imports, test:rules, every browser spec; then react-demo, vue-demo
                                 # and connector-diagram's own checks. No warnings allowed.
```

The pieces, for a quick loop on one of them:

```bash
npm run typecheck
npm run lint                     # deny-list, mixins, variables, palette, icons, slots, events, apg, agents, lit-analyzer, eslint, suppressions, comments
npm run format:check             # npm run format to fix; covers the root and docs/agents Markdown too
npm run fix-imports:check
npx vitest run --config=vitest.browser.config.ts             # every spec
npm run test:rules               # the custom ESLint rules, the checkers and the CI coverage guard
npm run test-a11y                # PRs to develop: axe over every story, then the baseline check
```

`npm run lint` in `vue-demo` is `eslint . --fix` and rewrites files;
`lint:check` is the check, and the demo's `check` runs it with
`format:check`. Its `type-check` needs the built wrappers, so it runs inside
`build:demo` (§ 6), as in CI. The demo's Playwright suite is a gate as well;
§ 6 builds the demo and runs it. A doc change ends with `npm run agents:sync` and
`npm run lint:agents`, so the adapters and the routing table in `AGENTS.md`
are committed with it; `lint:agents` also fails when `AGENTS.md` passes
32 KiB, the point past which Codex stops reading it.

## 6. The wrappers and the demos

The wrapper packages are generated from the source JSDoc and gitignored, so a
fresh checkout has none; the vue demo imports the generated Vue wrappers, and
their build writes the declarations the demo's type-check needs. The order
below is what the `build_demo` job runs; `npm run build:demo` at the repo root
runs it in one go.

```bash
cd ../..                                                     # repository root
npm run build:full -w packages/openbridge-webcomponents      # translations, typecheck, bundle, vite, analyze, inject:dts, wrappers
npm install                                                  # link the wrapper packages the previous step wrote
npm run build -w packages/openbridge-webcomponents-vue       # declarations, then vite
npm run dev -w packages/vue-demo                             # http://localhost:5173
```

- After an API change (a property, `@fires`, `@slot`) the wrappers are stale
  until `npm run wrappers` or `build:full` ran; the demo binds the old shape
  until then. `wrappers` alone regenerates the four packages and needs
  `custom-elements.json` for its Svelte docs pass.
- Which views a component change reaches:
  `grep -rl "Obc<Name>\|obc-<name>" packages/vue-demo/src`.
- The demo's visual suite runs from `packages/vue-demo` and starts the dev
  server itself, or reuses one already on 5173:

```bash
(cd ../vue-demo && npm run test:visual -- -g <name>)         # <name> as in visual.spec.ts, e.g. conning-psv — not the URL
(cd ../vue-demo && npm run test:visual:update -- -g <name>)  # then test:visual again
(cd ../vue-demo && npm run test:e2e)                         # both projects, the functional spec too, as CI runs them
```

CI runs the whole suite (`visual-testing.yml`, the `vue-demo` job), so a demo
route your change moves fails there until its baseline is refreshed:
regenerate those routes and say in the PR body which moved and why.

## 7. Merging develop, and conflicts

- Rebase a branch only you have pushed to. Once someone else has pushed to
  it, or the PR carries review threads, merge instead
  (`git merge origin/develop`) and never force-push.
- A conflict in a generated file is never hand-merged: take either side, then
  regenerate — `npm run agents:sync` for the adapters and the routing table,
  `npm run analyze`, `npm run wrappers`.
- A conflict in a baseline is decided, not merged: keep the side whose change
  explains the pixels — yours when the PR is meant to move that story,
  otherwise develop's — then re-run that filter on the merged tree and
  regenerate only if the remaining diff is yours. The merged tree is the
  truth, never the branch alone.
- After every merge, re-run the touched components' specs and snapshots
  before pushing: develop may have moved the same baseline for another
  reason, and the diff has to be explainable by your change.
- A rebase replays commits, not a hand-resolved merge. After rebasing a
  branch that had merged develop, make a throwaway merge of the old head with
  develop and diff the two trees; they must be identical.

## 8. Reviews

CodeRabbit and Copilot review every PR at once; people review after. Each
thread gets the same treatment whoever opened it:

- Decide whether the point holds against the code and the tracker. A
  suggestion that contradicts a verified finding is answered with the
  evidence, not adopted ([`working-method.md` § Missing](../../docs/agents/working-method.md)).
- Fix what holds, push, then reply on the thread: `Done` with the commit, or
  `Not changed` and the reason. Resolve a bot's thread after replying; a
  person's thread is theirs to resolve.
- Enable auto-merge only when the PR is complete. The squash message is
  captured at that moment, so a PR that grew afterwards is re-armed with the
  new message. `pr-body.yml` runs again on arming and fails on a name on the
  deny-list in that message
  ([`coding-standards.md` § Deny-list](../../docs/agents/coding-standards.md#deny-list)).

## 9. CI, and the preview links

| Workflow                               | Runs                                             | Gates                                                                                                                                                                                                   |
| -------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build.yml`                            | every push                                       | typecheck, analyze, the `lint:*` suite, format, imports, the demos' ESLint, the browser specs, `test:rules`, every package build                                                                        |
| `visual-testing.yml`                   | PRs to `develop` and `stable`                    | the snapshot suite against `__vis__/linux/__baselines__`, then axe against `__a11y__/baseline.json`; the vue demo's Playwright suite                                                                    |
| `build_demo`, then the deploy workflow | every PR push                                    | builds Storybook and the vue demo, publishes both to a per-PR preview channel and edits its two comments on the PR                                                                                      |
| `pr-body.yml`                          | every PR edit and push, and on arming auto-merge | the PR body: template sections, Docs boxes, named baselines, axe entries and opt-out tags, no `CHANGELOG.md` edit; no name on the deny-list in the title, body, branch, commits or armed squash message |

```bash
gh pr checks <n> --watch                       # green before asking for review
gh run view <run-id> --log-failed              # empty output: gh api repos/<owner>/<repo>/actions/jobs/<job-id>/logs
```

The preview is a build behind: it deploys after the whole `build_demo` run
has finished, and the channel serves `max-age=3600`, so a link can show the
previous push for up to an hour. The channel is `pr-<number>`, so one link
serves every later push to that pull request, and retitling, draft and ready
change nothing. It is not permanent: the workflow sets no `expires`, so a
channel with no deploy for seven days expires and an idle pull request's link
stops working until the next push revives it. Each site also has a channel
quota; when it fills, the deploy fails with a 429 on an otherwise green build,
and stale channels have to be deleted before previews come back at all.

## 10. Done

The PR body follows the template (`AGENTS.md` § 8 rule 20); its Verification
section names the filters that ran and the baselines that moved; the docs
changed in the same PR carry their synced adapters; the comment pass is done.

`pr-body.yml` checks the body on every edit: the template's sections, the Docs
boxes ticked, every moved baseline, new axe-baseline story and new opt-out tag
named, every changed check file, weakened spec and file gaining a suppression
named, no hand edit to `CHANGELOG.md`, and no name on the deny-list in the
title, the body, the branch, a commit message or the armed squash message
([`coding-standards.md` § Deny-list](../../docs/agents/coding-standards.md#deny-list)). Run it on
the draft before opening the PR:

```bash
node script/check-pr-body.ts --body-file <draft.md> --title '<title>' --base origin/develop
```

The squash commit takes the PR title: `fix:` and `feat:` ship a release,
`docs:` and `chore:` do not ([`ci-and-release.md`](../../docs/agents/ci-and-release.md)).
