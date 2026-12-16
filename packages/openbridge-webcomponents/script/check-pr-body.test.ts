import {describe, expect, it} from 'vitest';
import {denyList, digestEntry} from './check-deny-list';
import {
  addedA11yStories,
  baselineId,
  changedChecks,
  checkPrBody,
  denyListedParts,
  filesAddingOptOuts,
  filesAddingSuppressions,
  filesEditingCheckScripts,
  missingHeadings,
  onlyRewritesDenyListed,
  specChangesFrom,
  statusRecords,
  gitPath,
  templateHeadings,
  testCounts,
  unnamedFiles,
  untickedDocsBoxes,
  weakenedSpecs,
} from './check-pr-body';

// A stand-in for the real list, whose names no test may spell out.
const list = denyList([digestEntry('forbidden')]);

const changelogDiff = (removed: string, added: string) =>
  [
    'diff --git a/packages/x/CHANGELOG.md b/packages/x/CHANGELOG.md',
    'index 1..2 100644',
    '--- a/packages/x/CHANGELOG.md',
    '+++ b/packages/x/CHANGELOG.md',
    '@@ -5 +5 @@',
    `-${removed}`,
    `+${added}`,
  ].join('\n');

const template =
  '## Summary\n\n## Why\n\n## Alternatives considered (and why not)\n\n## Verification\n\n## Docs\n\n- [ ] docs/agents updated\n';

const body = (extra = '') =>
  `## Summary\nx\n\n## Why\ny\n\n## Alternatives considered (and why not)\nNone\n\n## Verification\n${extra}\n\n## Docs\n\n- [x] docs/agents updated\n`;

describe('templateHeadings / missingHeadings', () => {
  it('reads the headings without their parenthetical', () => {
    expect(templateHeadings(template)).toEqual([
      'summary',
      'why',
      'alternatives considered',
      'verification',
      'docs',
    ]);
  });

  it('names the sections a body leaves out', () => {
    expect(
      missingHeadings('## Summary\n## Docs\n', templateHeadings(template))
    ).toEqual(['why', 'alternatives considered', 'verification']);
  });
});

describe('untickedDocsBoxes', () => {
  it('reads only the Docs section', () => {
    expect(
      untickedDocsBoxes(
        '## Docs\n- [x] one\n- [ ] two\n\n## Follow-ups\n- [ ] not docs\n'
      )
    ).toEqual(['two']);
  });
});

describe('baselineId', () => {
  it('names Storybook baselines by component and story, demo ones by route', () => {
    expect(
      baselineId(
        'packages/openbridge-webcomponents/__vis__/linux/__baselines__/components/tab-row/tab-row.stories.ts/with-panels-auto.png'
      )
    ).toBe('tab-row/with-panels');
    expect(
      baselineId(
        'packages/vue-demo/e2e/visual/__screenshots__/linux/overlay-alert-menu.png'
      )
    ).toBe('vue-demo/overlay-alert-menu');
    expect(baselineId('packages/openbridge-webcomponents/src/x.ts')).toBe(null);
  });
});

describe('addedA11yStories', () => {
  it('lists stories that gained a rule, not those that lost one', () => {
    expect(
      addedA11yStories(
        {a: ['x'], b: ['x', 'y']},
        {a: ['x', 'z'], b: ['x'], c: ['x']}
      )
    ).toEqual(['a', 'c']);
  });
});

describe('filesAddingOptOuts', () => {
  it('lists stories files whose added lines carry an opt-out tag', () => {
    const diff = [
      '+++ b/src/a/a.stories.ts',
      "+  tags: ['skip-test'],",
      '+++ b/src/b/b.stories.ts',
      "-  tags: ['skip-test'],",
      '+++ b/src/c/c.ts',
      "+  tags: ['skip-test'],",
    ].join('\n');
    expect(filesAddingOptOuts(diff)).toEqual(['a.stories.ts']);
  });
});

describe('changedChecks / filesEditingCheckScripts', () => {
  it('names lint configs, check scripts, thresholds, workflows and hooks', () => {
    expect(
      changedChecks([
        'packages/openbridge-webcomponents/eslint.suppressions.config.mjs',
        'packages/openbridge-webcomponents/script/check-typography-ramp.ts',
        'packages/openbridge-webcomponents/script/eslint-comment-rules.mjs',
        'packages/openbridge-webcomponents/vitest.config.ts',
        'packages/vue-demo/playwright.config.ts',
        '.github/workflows/build.yml',
        '.husky/pre-push',
        '.claude/settings.json',
        '.claude/agents/reviewer.md',
        'packages/openbridge-webcomponents/tsconfig.tooling.json',
        '.prettierrc.json',
        'packages/openbridge-webcomponents/.storybook/test-pass-annotations.ts',
        'packages/openbridge-webcomponents/script/sync-agent-docs.ts',
        'packages/openbridge-webcomponents/script/convert-icons.ts',
        'packages/openbridge-webcomponents/src/a/a.ts',
        '.github/hooks/session-command-guard.json',
        '.github/agents/reviewer.agent.md',
        '.cursor/hooks.json',
        '.codex/hooks.json',
        'docs/agents/roles/reviewer.md',
        '.husky/_/pre-push',
        '.claude/rules/jsdoc.md',
        '.cursor/rules/jsdoc.mdc',
        'docs/agents/jsdoc.md',
      ])
    ).toEqual([
      'packages/openbridge-webcomponents/eslint.suppressions.config.mjs',
      'packages/openbridge-webcomponents/script/check-typography-ramp.ts',
      'packages/openbridge-webcomponents/script/eslint-comment-rules.mjs',
      'packages/openbridge-webcomponents/vitest.config.ts',
      'packages/vue-demo/playwright.config.ts',
      '.github/workflows/build.yml',
      '.husky/pre-push',
      '.claude/settings.json',
      '.claude/agents/reviewer.md',
      'packages/openbridge-webcomponents/tsconfig.tooling.json',
      '.prettierrc.json',
      'packages/openbridge-webcomponents/.storybook/test-pass-annotations.ts',
      'packages/openbridge-webcomponents/script/sync-agent-docs.ts',
      '.github/hooks/session-command-guard.json',
      '.github/agents/reviewer.agent.md',
      '.cursor/hooks.json',
      '.codex/hooks.json',
      'docs/agents/roles/reviewer.md',
    ]);
  });

  it('names package.json when a check script changes, not a dependency', () => {
    const pkg = (
      scripts: Record<string, string>,
      devDependencies: Record<string, string> = {}
    ) => JSON.stringify({scripts, devDependencies});
    const edit = (base?: string, head?: string) => [
      {file: 'package.json', base, head},
    ];
    expect(
      filesEditingCheckScripts(
        edit(
          pkg({'lint:comments': 'eslint x'}),
          pkg({'lint:comments': 'eslint x || true'})
        )
      )
    ).toEqual(['package.json']);
    expect(
      filesEditingCheckScripts(edit(pkg({check: 'a && b'}), pkg({check: 'a'})))
    ).toEqual(['package.json']);
    expect(
      filesEditingCheckScripts(edit(undefined, pkg({test: 'vitest'})))
    ).toEqual(['package.json']);
    expect(
      filesEditingCheckScripts(
        edit(
          pkg({build: 'vite'}, {lit: '^3.2.0'}),
          pkg({build: 'vite build'}, {lit: '^3.3.0', 'test-exclude': '^7.0.0'})
        )
      )
    ).toEqual([]);
  });
});

describe('testCounts / weakenedSpecs', () => {
  const spec = `describe('x', () => {
  it('a', () => { expect(f()).toBe(1); expect.soft(g()).toBe(2); });
  test.each([1, 2])('b %i', (n) => { expect(n).toBeTruthy(); });
  const ok = /x/.test(s);
});`;

  it('counts test cases and expect calls, not regex .test()', () => {
    expect(testCounts(spec)).toEqual({cases: 2, expects: 3});
  });

  it('leaves out comments and the text of strings, templates and regexes', () => {
    const source = [
      "// it('gone', () => { expect(1).toBe(1); });",
      '/* expect(2) */',
      'const fixture = "it(\'x\', () => expect(3))";',
      'const tpl = `expect(4)`;',
      'const re = /[\'"]/;',
      "it('http://x', () => expect(re).toBeTruthy());",
      "const pick = (xs) => xs.filter((x) => /\\'/.test(x));",
    ].join('\n');
    expect(testCounts(source)).toEqual({cases: 1, expects: 1});
  });

  it('lists specs deleted or left with fewer cases or expect calls', () => {
    const fewer = spec.replace('expect.soft(g()).toBe(2); ', '');
    expect(
      weakenedSpecs([
        {file: 'src/a/same.spec.ts', base: spec, head: spec},
        {file: 'src/a/fewer.spec.ts', base: spec, head: fewer},
        {file: 'src/a/gone.spec.ts', base: spec},
        {file: 'src/a/new.spec.ts', head: spec},
        {file: 'src/a/more.spec.ts', base: fewer, head: spec},
      ])
    ).toEqual(['src/a/fewer.spec.ts', 'src/a/gone.spec.ts']);
  });

  it('counts a commented-out test as gone', () => {
    const commented = spec.replace("  it('a'", "  // it('a'");
    expect(
      weakenedSpecs([{file: 'src/a/c.spec.ts', base: spec, head: commented}])
    ).toEqual(['src/a/c.spec.ts']);
  });
});

const suppressionDiff = [
  'diff --git a/src/a/a.ts b/src/a/a.ts',
  '--- a/src/a/a.ts',
  '+++ b/src/a/a.ts',
  '@@ -1,0 +2 @@',
  '+  // eslint-disable-next-line no-console -- debug output',
  'diff --git a/src/b/b.ts b/src/b/b.ts',
  '--- a/src/b/b.ts',
  '+++ b/src/b/b.ts',
  '@@ -3 +0,0 @@',
  '-  // @ts-expect-error -- moved below',
  '@@ -0,0 +9,2 @@',
  '+  // @ts-expect-error -- moved below',
  "+  const doc = 'a file that gains an eslint-disable is named';",
  'diff --git a/src/c/c.ts b/src/c/c.ts',
  'deleted file mode 100644',
  '--- a/src/c/c.ts',
  '+++ /dev/null',
  '@@ -1 +0,0 @@',
  '-  // eslint-disable-next-line no-console -- gone with the file',
].join('\n');

describe('filesAddingSuppressions', () => {
  it('lists files that gain a suppression, not one that moves or goes', () => {
    expect(filesAddingSuppressions(suppressionDiff)).toEqual(['src/a/a.ts']);
  });

  it('lists a line suppression widened to a block one, and Vue template ones', () => {
    const diff = [
      'diff --git a/src/d/d.ts b/src/d/d.ts',
      '+++ b/src/d/d.ts',
      '@@ -4 +4 @@',
      '-  // eslint-disable-next-line no-console -- debug',
      '+  /* eslint-disable no-console -- debug */',
      'diff --git a/src/e/e.vue b/src/e/e.vue',
      '+++ b/src/e/e.vue',
      '@@ -0,0 +1 @@',
      '+<!-- eslint-disable vue/no-v-html -->',
    ].join('\n');
    expect(filesAddingSuppressions(diff)).toEqual([
      'src/d/d.ts',
      'src/e/e.vue',
    ]);
  });

  it('reads a directive in a comment, not one inside a string', () => {
    const diff = [
      'diff --git a/src/h/h.ts b/src/h/h.ts',
      '+++ b/src/h/h.ts',
      '@@ -0,0 +1,3 @@',
      "+const directive = '// eslint-disable-next-line no-console';",
      '+const re = /\\/\\/ @ts-ignore/;',
      '+const url = `http://x.test/*`; // a comment',
      'diff --git a/src/i/i.ts b/src/i/i.ts',
      '+++ b/src/i/i.ts',
      '@@ -0,0 +1 @@',
      "+const a = 'x'; // eslint-disable-line no-console -- debug",
    ].join('\n');
    expect(filesAddingSuppressions(diff)).toEqual(['src/i/i.ts']);
  });

  it('does not list a moved or reworded block or file-wide suppression', () => {
    const diff = [
      'diff --git a/src/j/j.ts b/src/j/j.ts',
      '+++ b/src/j/j.ts',
      '@@ -1 +1 @@ @@ -9 +9 @@',
      '-/* eslint-disable no-console -- old reason */',
      '+/* eslint-disable no-console -- new reason */',
      '-/* eslint-disable */',
      '+  /* eslint-disable */',
    ].join('\n');
    expect(filesAddingSuppressions(diff)).toEqual([]);
  });

  it('does not list a suppression that turns off fewer rules', () => {
    const diff = [
      'diff --git a/src/k/k.ts b/src/k/k.ts',
      '+++ b/src/k/k.ts',
      '@@ -4 +4 @@',
      '-  // eslint-disable-next-line a, b -- reason',
      '+  // eslint-disable-next-line a -- reason',
      '-  // eslint-disable-line',
      '+  // eslint-disable-line c -- reason',
      'diff --git a/src/l/l.ts b/src/l/l.ts',
      '+++ b/src/l/l.ts',
      '@@ -4 +4 @@',
      '-  // eslint-disable-next-line a -- reason',
      '+  // eslint-disable-next-line -- reason',
    ].join('\n');
    expect(filesAddingSuppressions(diff)).toEqual(['src/l/l.ts']);
  });

  it('pays for narrowed suppressions whatever order the diff lists them in', () => {
    const diff = (removed: string[]) =>
      [
        'diff --git a/src/m/m.ts b/src/m/m.ts',
        '+++ b/src/m/m.ts',
        '@@ -1,2 +1,2 @@',
        ...removed.map((rules) => `-  // eslint-disable-next-line ${rules}`),
        '+  // eslint-disable-next-line a',
        '+  // eslint-disable-next-line c',
      ].join('\n');
    expect(filesAddingSuppressions(diff(['a, b, c', 'a, b']))).toEqual([]);
    expect(filesAddingSuppressions(diff(['a, b', 'a, b, c']))).toEqual([]);
  });

  it('lists a removed eslint-enable that lets a block run on, not one moved or removed with its block', () => {
    const diff = [
      'diff --git a/src/n/n.ts b/src/n/n.ts',
      '+++ b/src/n/n.ts',
      '@@ -9 +8,0 @@',
      '-/* eslint-enable no-console */',
      'diff --git a/src/o/o.ts b/src/o/o.ts',
      '+++ b/src/o/o.ts',
      '@@ -9 +9 @@',
      '-/* eslint-enable no-console -- old */',
      '+/* eslint-enable no-console -- new */',
      'diff --git a/src/p/p.ts b/src/p/p.ts',
      '+++ b/src/p/p.ts',
      '@@ -1,3 +0,0 @@',
      '-/* eslint-disable no-console */',
      '-console.log(1);',
      '-/* eslint-enable */',
    ].join('\n');
    expect(filesAddingSuppressions(diff)).toEqual(['src/n/n.ts']);
  });

  it('reads a path git quotes', () => {
    const diff = [
      'diff --git "a/src/q/\\"q\\".ts" "b/src/q/\\"q\\".ts"',
      '+++ "b/src/q/\\"q\\".ts"',
      '@@ -0,0 +1 @@',
      '+// @ts-expect-error -- reason',
    ].join('\n');
    expect(filesAddingSuppressions(diff)).toEqual(['src/q/"q".ts']);
  });

  it('lists a suppression that turns off more rules, not one reordered or reworded', () => {
    const diff = [
      'diff --git a/src/f/f.ts b/src/f/f.ts',
      '+++ b/src/f/f.ts',
      '@@ -4 +4 @@',
      '-  // eslint-disable-next-line no-console -- debug',
      '+  // eslint-disable-next-line no-console, @typescript-eslint/no-explicit-any -- debug',
      'diff --git a/src/g/g.ts b/src/g/g.ts',
      '+++ b/src/g/g.ts',
      '@@ -4 +4 @@',
      '-  // eslint-disable-next-line b, a -- old reason',
      '+  // eslint-disable-next-line a, b -- new reason',
      '-  // @ts-expect-error -- old reason',
      '+  // @ts-expect-error -- new reason',
    ].join('\n');
    expect(filesAddingSuppressions(diff)).toEqual(['src/f/f.ts']);
  });
});

describe('unnamedFiles', () => {
  it('needs the whole file name, alone or at the end of a path', () => {
    expect(
      unnamedFiles(
        '`data.spec.ts`, src/b/b.spec.ts, c.spec.ts.snap and pre-push-ci',
        ['a.spec.ts', 'b.spec.ts', 'c.spec.ts', 'pre-push', 'data.spec.ts']
      )
    ).toEqual(['a.spec.ts', 'c.spec.ts', 'pre-push']);
  });

  it('needs a path where two listed files share a name', () => {
    const files = [
      '.cursor/hooks.json',
      '.codex/hooks.json',
      '.husky/pre-push',
    ];
    expect(unnamedFiles('`.cursor/hooks.json` and pre-push', files)).toEqual([
      '.codex/hooks.json',
    ]);
    expect(unnamedFiles('hooks.json', files)).toEqual([
      '.cursor/hooks.json',
      '.codex/hooks.json',
      'pre-push',
    ]);
  });
});

describe('gitPath / statusRecords', () => {
  it('unquotes a C-quoted path and leaves a plain one alone', () => {
    expect(gitPath('"src/caf\\303\\251 \\"x\\".spec.ts"')).toBe(
      'src/café "x".spec.ts'
    );
    expect(gitPath('src/café.spec.ts')).toBe('src/café.spec.ts');
  });

  it('reads NUL-separated records, with both paths of a rename', () => {
    expect(
      statusRecords('M\0src/café.spec.ts\0R100\0a.yml\0docs/a.yml\0')
    ).toEqual([
      {status: 'M', paths: ['src/café.spec.ts']},
      {status: 'R100', paths: ['a.yml', 'docs/a.yml']},
    ]);
  });
});

describe('specChangesFrom', () => {
  it('reads both ends of a spec, and counts a rename out of the pattern as a deletion', () => {
    const show = (side: 'base' | 'head', file: string) => `${side}:${file}`;
    expect(
      specChangesFrom(
        statusRecords(
          [
            'M\0src/b.spec.ts',
            'A\0src/d.spec.ts',
            'D\0src/c.spec.ts',
            'R100\0src/a.spec.ts\0src/a.ts',
            'R090\0src/f.spec.ts\0src/g/f.spec.ts',
            'M\0src/e.ts\0',
          ].join('\0')
        ),
        show
      )
    ).toEqual([
      {
        file: 'src/b.spec.ts',
        base: 'base:src/b.spec.ts',
        head: 'head:src/b.spec.ts',
      },
      {file: 'src/d.spec.ts', base: undefined, head: 'head:src/d.spec.ts'},
      {file: 'src/c.spec.ts', base: 'base:src/c.spec.ts', head: undefined},
      {file: 'src/a.spec.ts', base: 'base:src/a.spec.ts', head: undefined},
      {
        file: 'src/g/f.spec.ts',
        base: 'base:src/f.spec.ts',
        head: 'head:src/g/f.spec.ts',
      },
    ]);
  });
});

describe('denyListedParts', () => {
  it('names the parts of the PR text that carry a listed name', () => {
    expect(
      denyListedParts(
        {title: 'fix: x', body: 'see Forbidden', 'commit messages': 'y'},
        list
      )
    ).toEqual(['body']);
  });
});

describe('onlyRewritesDenyListed', () => {
  it('accepts a hunk that rewrites a line carrying a listed name', () => {
    expect(
      onlyRewritesDenyListed(
        changelogDiff('- the forbidden tags (#1)', '- the tags (#1)'),
        list
      )
    ).toBe(true);
  });

  it('rejects any other edit', () => {
    expect(
      onlyRewritesDenyListed(
        changelogDiff('- a fix (#1)', '- the fix (#1)'),
        list
      )
    ).toBe(false);
    expect(
      onlyRewritesDenyListed(
        `${changelogDiff('- the forbidden tags', '- the tags')}\n+- a new entry`,
        list
      )
    ).toBe(false);
    expect(onlyRewritesDenyListed('', list)).toBe(false);
  });
});

describe('checkPrBody', () => {
  const facts = {
    title: 'fix: x',
    branch: 'fix/x',
    commitMessages: 'fix: x',
    squashMessage: '',
    changelogDiff: '',
    template,
    changedFiles: [
      'packages/vue-demo/e2e/visual/__screenshots__/linux/icons.png',
    ],
    renamedFrom: [],
    a11yBase: {},
    a11yHead: {'ui-table--sorted': ['grid-rule']},
    storiesDiff: '',
    specChanges: [],
    codeDiff: '',
    packageChanges: [],
  };

  it('passes a body that carries the template and names what moved', () => {
    expect(
      checkPrBody({
        ...facts,
        body: body(
          'vue-demo/icons moved with develop; ui-table--sorted stays.'
        ),
      })
    ).toEqual([]);
  });

  it('reports each gap', () => {
    const problems = checkPrBody(
      {
        ...facts,
        body: '## Summary\n\n## Docs\n- [ ] docs/agents updated\n',
        changedFiles: [...facts.changedFiles, 'packages/x/CHANGELOG.md'],
        commitMessages: 'fix: drop the forbidden tags',
      },
      list
    );
    expect(problems.map((p) => p.split(':')[0])).toEqual([
      'A name on the deny-list, in the commit messages',
      'Missing template sections',
      'Unticked Docs boxes',
      'Baselines this PR adds, moves or removes, not named in the body',
      'Stories added to __a11y__/baseline.json, not named in the body',
      'CHANGELOG.md is written by the release (docs/agents/ci-and-release.md); drop the edit. The one hand edit it takes rewrites lines that carry a name on the deny-list.',
    ]);
  });

  it('checks the squash message auto-merge is armed with', () => {
    expect(
      checkPrBody(
        {
          ...facts,
          body: body(
            'vue-demo/icons moved with develop; ui-table--sorted stays.'
          ),
          squashMessage: 'chore: drop the forbidden tags (#1)',
        },
        list
      ).map((p) => p.split(':')[0])
    ).toEqual(['A name on the deny-list, in the squash message']);
  });

  it('reports a changed check, a weakened spec and a new suppression until the body names them', () => {
    const weakened = {
      ...facts,
      changedFiles: [
        ...facts.changedFiles,
        'packages/openbridge-webcomponents/vitest.config.ts',
      ],
      specChanges: [{file: 'src/a/a.spec.ts', base: 'expect(1);'}],
      codeDiff: suppressionDiff,
    };
    const named = 'vue-demo/icons moved with develop; ui-table--sorted stays.';
    expect(
      checkPrBody({...weakened, body: body(named)}).map((p) => p.split(':')[0])
    ).toEqual([
      'Checks this PR changes, not named in the body',
      'Specs this PR deletes, or that lose test cases or expect() calls, not named in the body',
      'Files that gain an eslint-disable or @ts-expect-error, not named in the body',
    ]);
    expect(
      checkPrBody({
        ...weakened,
        body: body(`${named} vitest.config.ts, a.spec.ts, a.ts`),
      })
    ).toEqual([]);
  });

  it('names a check renamed out of the check paths by its former path', () => {
    const moved = {
      ...facts,
      changedFiles: [...facts.changedFiles, 'docs/build.yml'],
      renamedFrom: ['.github/workflows/build.yml'],
    };
    const named = 'vue-demo/icons moved with develop; ui-table--sorted stays.';
    expect(
      checkPrBody({...moved, body: body(named)}).map((p) => p.split(':')[0])
    ).toEqual(['Checks this PR changes, not named in the body']);
    expect(checkPrBody({...moved, body: body(`${named} build.yml`)})).toEqual(
      []
    );
  });

  it('takes a CHANGELOG edit that only rewrites lines carrying a listed name', () => {
    expect(
      checkPrBody(
        {
          ...facts,
          body: body(
            'vue-demo/icons moved with develop; ui-table--sorted stays.'
          ),
          changedFiles: [...facts.changedFiles, 'packages/x/CHANGELOG.md'],
          changelogDiff: changelogDiff('- the forbidden tags', '- the tags'),
        },
        list
      )
    ).toEqual([]);
  });
});
