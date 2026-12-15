---
name: coding-standards
description: Comment rules, CSS why-comments, the writing-style ban list, the deny-list, boolean naming and Storybook titles
globs:
  - packages/openbridge-webcomponents/src/**/*.ts
  - packages/openbridge-webcomponents/src/**/*.css
  - packages/openbridge-webcomponents/script/**/*.ts
  - packages/openbridge-webcomponents/script/**/*.mjs
  - packages/openbridge-webcomponents/.storybook/**/*.ts
  - "!packages/openbridge-webcomponents/src/icons/**"
  - "!packages/openbridge-webcomponents/src/generated/**"
  - "!packages/openbridge-webcomponents/src/manual-icon/**"
---

# Coding Standards

`AGENTS.md` § 2 carries the summary; `docs/agents/coding-standards.md` is the
source of truth for comments, CSS comments, writing style, the deny-list,
boolean naming and Storybook titles.
`npm run lint:comments` fails on what breaks these rules in `src/**/*.ts`.
Nothing lints CSS comments — those are the comment pass's job, and the
reviewer's.

## Comments

Write for a developer reading this file in a month, not for the reviewer of
this PR. If they would get it from the code, don't write it.

- **Write it for whoever picks this up after you.** A comment carries the
  point of the thing — why it exists, what it is for, what it deliberately
  leaves alone — the way you would hand the work over to a colleague. The
  mechanism is usually not the interesting part: the code is right there, and
  the long version belongs in the PR body or a spec.
- **Plain words before jargon.** Say what happens — "the browser closes the
  menu when you click outside it" — and leave the term of art, the event
  order and the spec detail out unless a reader is stuck without them. "Light
  dismiss on the UA sheet" tells someone who already knows nothing new, and
  everyone else nothing at all. Compression only the informed can decode is
  not brevity.
- **WHY, never WHAT.** A comment that restates the code is deleted.
- **Explanation belongs on the declaration.** Document a class, property or
  method in its JSDoc. A comment inside a method body is allowed only for a
  why that has no declaration to live on (a guard that looks removable, a
  coupling to another file) — three lines at most.
- **Three lines, at most.** Longer explanations are not comments:
  - behaviour → a `.spec.ts` test that pins it
  - CSS / layout / visual behaviour → a Storybook story; the snapshot is the doc
  - still needs prose → the story's `parameters.docs.description.story`
- **A title line, then a short paragraph** — in JSDoc, docs and CSS blocks.
  Two words of heading usually replace four lines of prose.
- **No history, no dates, no change narration** — no "previously did X",
  "since #994", "confirmed 2026-08-17", "added to fix Y". The why of a change
  goes in the commit message and the PR body; `git log` and `git blame` are
  first-class sources — use them before writing a comment.
- **State, then cite.** If a reference is used, the sentence stands alone and
  `(#1234)` is a trailing pointer, never the explanation. One per comment.
- `TODO(designer): …` marks an open design question. Any other TODO carries an
  issue: `TODO(#1234): …`.
- **Keep existing comments when refactoring** unless the change makes them
  obsolete.
- **Comment pass before done:** re-read the comments in your diff against
  these rules; delete what does not earn its lines. `npm run lint:comments`
  reports the rest.

### CSS

Comments are expected here — a declaration has no name, type or test to carry
its intent. One short line per non-obvious declaration, the reason not the
effect: `overflow: hidden; /* rotated <svg> box leaks arc pixels in wide
layouts */`. Usual suspects: `overflow`, a `position` that is really a
containing block, `display: block` on an `<svg>`, `min-width: 0`,
`!important`, `z-index`, `aspect-ratio`, and any value that must match
something elsewhere (an outline width, what a ResizeObserver or Chart.js
measures, a Figma spec). Name magic numbers as custom properties instead of
commenting them. A one-line `/* ---- Section ---- */` banner is fine in files
over ~150 lines. Same limits as TS: three lines, no history, no commented-out
declarations. Delete placeholder-only CSS files.

**A shared mixin's header is documentation, not a comment.** A
`src/mixins/*.css` file has no class or JSDoc to carry its intent, so the
block at the top does the job a module JSDoc does in TypeScript: what the
mixin is for, when to reach for it, and what it deliberately leaves alone.
The three-line limit does not apply to that header — the writing-style rules
do. Everything below it is an ordinary CSS comment and keeps the
one-line-per-declaration shape.

### Writing style (comments, JSDoc, docs, PR and issue text)

Write like a developer with two sentences to spare. Not allowed:

- filler openers and closers: "Note that", "It's important to", "It is worth
  noting", "In summary", "Overall", a closing line that restates the block
- inflated vocabulary: comprehensive, robust, seamless, leverage, utilize,
  streamline, delve, ensure(s) that, in order to, essentially, simply
- restating the name: "`getValue()` gets the value"
- decoration: emoji, bold on every other phrase, more than one em dash per
  sentence, a list of three where one item is the point
- hedging: "might potentially", "it should be noted that this may"
- unexplained jargon: a spec term, an abbreviation or an API name used as if
  the reader already knows it — "the UA sheet", "light dismiss", "the top
  layer", "the invoker", "a microtask beats the queued task". Describe the
  behaviour; add the term only where a reader would need it to search
- chatbot artefacts: "Great question", "Certainly", "Let me", "I've"
- people: a name or handle as the subject or the authority — "X asked for",
  "per Y's review", "address Z's feedback". Cite the role (the design team),
  the artefact (a Figma node, `#1234`) or nothing; a rule stands on its own.
  `CODEOWNERS`, `Co-authored-by` trailers and the README contact line are
  configuration, not prose.
- links a reader cannot open: a private repository, an internal page, a chat
  thread. Cite the public artefact (an issue here, a Figma node) or nothing;
  an issue in a private tracker is `downstream#N`, never a link or an
  `owner/repo#N`. Some names may not appear at all (§ Deny-list).

**PRs:** a Conventional Commits title that names what shipped, then the body
in the template's order — summary and up to three screenshots first (before /
after, the variant sweep, the story at 2×: a bird's-eye view, not a gallery),
long-form at the end if needed. The PR body is where root cause, alternatives
and verification belong — long is fine there, inline in the code it is not.

## Suppressions

A suppression is a decision the reviewer should see the reason for, never a
way past a failing check. The PR body names every file that gains one
(`pr-body.yml`). `npm run lint:suppressions` holds it to that, with
inline directives switched off so no directive can silence it:

- An `eslint-disable`, `eslint-disable-line` or `eslint-disable-next-line`
  names the rules it turns off and gives the reason after `--`:
  `// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- the read forces a reflow`.
- No inline rule configuration (`/* eslint rule: "off" */`); change
  `eslint.config.mjs` instead.
- `@ts-expect-error` with its reason; never `@ts-ignore` or `@ts-nocheck`.

A test is never skipped: `.skip`, `.only` and `.todo` on `it`, `test` or
`describe` fail `npm run lint:eslint`. A behaviour a component lacks is
written down (a11y.md § 9), not parked in a test that no longer runs.

## Deny-list

Some names must not appear anywhere in this repository: not in code, an
identifier, a comment, a doc, the changelog, a commit message, or PR and
issue text. `script/check-deny-list.ts` keeps them as SHA-256 digests, so the
list does not spell out what it guards, and fails on any of them:

| Where                                          | Checked by                                   |
| ---------------------------------------------- | -------------------------------------------- |
| every tracked file, its path and its text      | `npm run lint:deny-list`, `build.yml`'s lint |
| the staged content and the branch name         | `.husky/pre-commit`                          |
| a commit message                               | `.husky/commit-msg`                          |
| the PR title, body, branch and commit messages | `check-pr-body.ts`, in `pr-body.yml`         |
| the squash message auto-merge is armed with    | the same, on `auto_merge_enabled`            |
| issue and comment text, a merge-button message | nothing: run `--message <file>` by hand      |

Run that text through `node script/check-deny-list.ts --message <file>`
before posting it or pressing the merge button.

It splits a text into words, with and without the camelCase split, and joins
up to three neighbouring words lower-case without separators, so neither
case, a hyphen, a space nor a line break gets a name past it. A hit is
reworded, whatever the word means in that line: there is no allow-list and no
suppression. The check prints where a name is, never the text, and shows the
part of a path that carries one as `…`, because a CI log is public.

`node script/check-deny-list.ts --digest '<name>'` prints the entry for a new
name. The name itself goes nowhere in the repository, the PR that adds the
entry included.

`CHANGELOG.md` takes one hand edit: when a merged commit message brought a
listed name in, a PR rewrites those lines, and `pr-body.yml` accepts a
CHANGELOG hunk whose removed lines each carry one. The GitHub release of the
same version is edited to match.

## Text from properties

A label, a unit, a name or a colour that arrives through a property is the
consumer's data, and often their users' data. It reaches the page as text: a
Lit template binding, `textContent`, or one value on `element.style`. An HTML
string would parse it as markup, and a label carrying an `onerror` attribute
would run as script in the consumer's page.

`npm run lint:eslint` rejects an assignment to `innerHTML` or `outerHTML`, a
call to `insertAdjacentHTML`, and an import of Lit's `unsafeHTML`, `unsafeSVG`
or `unsafeStatic`, in source and in stories. Specs are exempt: a fixture is
markup the test wrote itself. The few places that keep one take markup or a
tag name from their own constants or from the generated icon list, and each
carries its suppression with that reason. Reading `innerHTML` is not a write
and passes. `charthelpers/legend.spec.ts` pins the chart legends,
`script/eslint-rules.test.ts` the rule.

## Boolean property naming

Always name boolean properties and parameters using **positive** (affirmative) phrasing — `true` means the feature is on — whatever the default is. Most positive booleans default to `false` (opt-in); the ones below default to `true`, which is why they also need the `attribute: false` rule further down.

| Bad (negative)                  | Good (positive)         |
| ------------------------------- | ----------------------- |
| `disableAutoAtSetpoint = false` | `autoAtSetpoint = true` |
| `hideLabels = false`            | `showLabels = true`     |
| `hideBar = false`               | `hasBar = true`         |
| `noTooltip = false`             | `showTooltip = true`    |

**Why:** Negative booleans create double-negation confusion (`if (!disableFoo)`) and violate the Lit convention that HTML boolean attributes are absent-means-false. A positive name makes template bindings and story controls read naturally:

```html
<!-- Clear intent -->
<obc-gauge showLabels></obc-gauge>

<!-- Confusing double negative -->
<obc-gauge .hideLabels="${false}"></obc-gauge>
```

**`attribute: false` for `true`-default booleans:** Because the positive name defaults to `true`, it cannot work as an HTML boolean attribute (presence = true, absence = false — the opposite of what you want). Declare these properties with `attribute: false` so they are only settable via JavaScript:

```ts
@property({type: Boolean, attribute: false}) autoAtSetpoint = true;
```

Framework wrappers (React, Vue, Angular, Svelte) always set values via properties, so removing the attribute has no effect on wrapper consumers. For plain HTML usage, the property must be set via JavaScript (`el.autoAtSetpoint = false`).

When refactoring an existing negative boolean, also rename it in the interface, mixin/bundle, stories, and all consumer components to keep the public API consistent.

`npm run lint:eslint` rejects a `Boolean` `@property` named `hide…`,
`disable…` or `no…`. The one left, `obc-integration-bar`'s `hideHomeButton`,
is public API and carries its suppression with that reason.

## Property names

No `@property` name or attribute starts with `on`. Svelte binds any
`on…={…}` markup attribute as an event listener, and Vue binds `on` followed by
anything but a lowercase letter (`onHold`, `on-hold`) the same way, so such a
property cannot be set from a template: `turnedOn`, not `on` (#1090).
`npm run lint:eslint` rejects one. The deprecated `on` alias on the two
automation button bases is the one left and carries its suppression.

## Storybook title conventions

Story `title` and `name` fields must use **Title Case** — enforced by ESLint rule `openbridge/storybook-title-case` (auto-fixable).
See [IMPLEMENTATION_GUIDELINES.md § Storybook stories](../../IMPLEMENTATION_GUIDELINES.md#-storybook-stories) for the full convention.

The lifecycle entry in `meta.tags` (`beta` / `experimental` / `deprecated`) is
**derived from the component's class JSDoc** and must never be hand-written —
see [`jsdoc.md` § Component lifecycle tags](jsdoc.md).
