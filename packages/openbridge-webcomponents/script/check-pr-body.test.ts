import {describe, expect, it} from 'vitest';
import {denyList, digestEntry} from './check-deny-list';
import {
  addedA11yStories,
  baselineId,
  checkPrBody,
  denyListedParts,
  filesAddingOptOuts,
  missingHeadings,
  onlyRewritesDenyListed,
  templateHeadings,
  untickedDocsBoxes,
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
    a11yBase: {},
    a11yHead: {'ui-table--sorted': ['grid-rule']},
    storiesDiff: '',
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
