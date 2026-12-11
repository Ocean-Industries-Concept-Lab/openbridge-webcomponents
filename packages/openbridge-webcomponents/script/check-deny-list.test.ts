import {describe, expect, it} from 'vitest';
import {
  batchTexts,
  commitMessageText,
  DENY_LIST,
  denyList,
  denyListHits,
  digestEntry,
  indexBlobs,
  redactPath,
  words,
} from './check-deny-list';

// Stand-ins: a test that spelled out a listed name would put it in the
// repository the check guards.
const list = denyList([
  digestEntry('forbidden'),
  digestEntry('closed product'),
]);

describe('words', () => {
  it('splits camelCase, and drops case and separators', () => {
    expect(words('closedProduct, CLOSED-product_2')).toEqual([
      'closed',
      'product',
      'closed',
      'product',
      '2',
    ]);
  });
});

describe('denyListHits', () => {
  it('finds a name in any case or spelling, in a link too', () => {
    const text = [
      'a line with nothing',
      'a Forbidden word',
      'the closed-product module',
      'ClosedProduct',
      'closed_product',
      'https://github.com/owner/closedproduct/issues/1',
    ].join('\n');
    expect(denyListHits(text, list)).toEqual([2, 3, 4, 5, 6]);
  });

  it('finds a name wrapped onto the next line, on the line it starts', () => {
    expect(denyListHits('one closed\nproduct', list)).toEqual([1]);
  });

  it('finds a name in mixed case, which splits into many words', () => {
    expect(denyListHits('cLoSeDpRoDuCt and fOrBiDdEn', list)).toEqual([1]);
  });

  it('leaves a longer word that contains a name alone', () => {
    expect(denyListHits('unforbidden closedproducts', list)).toEqual([]);
  });
});

describe('DENY_LIST', () => {
  it('holds digests, never the names', () => {
    expect(DENY_LIST.digests.size).toBeGreaterThan(0);
    for (const digest of DENY_LIST.digests) {
      expect(digest).toMatch(/^[0-9a-f]{64}$/);
    }
  });
});

describe('commitMessageText', () => {
  it('drops the diff git commit -v adds below the scissors line', () => {
    const file = [
      'docs: reword two entries',
      '',
      '# ------------------------ >8 ------------------------',
      '-a forbidden line the commit removes',
    ].join('\n');
    expect(denyListHits(commitMessageText(file), list)).toEqual([]);
    expect(denyListHits(commitMessageText('fix: forbidden'), list)).toEqual([
      1,
    ]);
  });
});

describe('redactPath', () => {
  it('hides the segment that carries a name', () => {
    expect(redactPath('docs/forbidden-notes/a.md', list)).toBe('docs/…/a.md');
    expect(redactPath('src/a.ts', list)).toBe('src/a.ts');
  });

  it('hides the whole path when a name runs across segments', () => {
    expect(redactPath('src/closed/product.ts', list)).toBe('…');
  });
});

describe('batchTexts', () => {
  it('reads each blob by the path it was asked for', () => {
    const out = Buffer.from(
      'a1 blob 9\nforbidden\n:gone.txt missing\nb2 blob 3\nb\0c\nc3 blob 2\nok\n'
    );
    expect([
      ...batchTexts(out, ['a.md', 'gone.txt', 'bin.dat', 'c.md']),
    ]).toEqual([
      ['a.md', 'forbidden'],
      ['c.md', 'ok'],
    ]);
  });
});

describe('indexBlobs', () => {
  it('keys stage-0 blobs by the exact path, newlines and colons included', () => {
    const lsFiles = [
      '100644 a1 0\t0:notes.md',
      '100644 b2 0\ttwo\nlines.md',
      '100644 c3 2\tconflicted.md',
      '160000 d4 0\tsubmodule',
      '',
    ].join('\0');
    expect([...indexBlobs(lsFiles)]).toEqual([
      ['0:notes.md', 'a1'],
      ['two\nlines.md', 'b2'],
    ]);
  });
});
