import fs from 'node:fs';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {
  findSearchChunk,
  patchSearch,
  rankSearchResults,
  servePatchedSearch,
  trimHighlights,
} from './patch-storybook-search.mjs';

type Entry = {type: string; name: string; path: string[]};

const component = (name: string, ...group: string[]) => ({
  item: {type: 'component', name, path: group},
});
const docs = (...componentPath: string[]) => ({
  item: {type: 'docs', name: 'Docs', path: componentPath},
});
const story = (name: string, ...componentPath: string[]) => ({
  item: {type: 'story', name, path: componentPath},
});
const labels = (results: {item: Entry}[]) =>
  results.map(({item}) => [...item.path, item.name].join(' / '));

describe('rankSearchResults', () => {
  it('puts a component named after the query above a story that scored better', () => {
    const results = [
      story('Compass', 'Automation', 'Tank'),
      component('Compass Flat', 'Instruments'),
    ];
    expect(labels(rankSearchResults(results, 'compass'))).toEqual([
      'Instruments / Compass Flat',
      'Automation / Tank / Compass',
    ]);
  });

  it('ranks a docs page by the component it documents', () => {
    const results = [
      story('Long Lat Arrows Compass', 'Instruments', 'Speed Directions'),
      docs('Instruments', 'Compass Sector'),
    ];
    expect(labels(rankSearchResults(results, 'compass'))).toEqual([
      'Instruments / Compass Sector / Docs',
      'Instruments / Speed Directions / Long Lat Arrows Compass',
    ]);
  });

  it('promotes a component only when its name holds every word of the query', () => {
    const results = [
      story('Heading Up Regular', 'Instruments', 'Position Deviation'),
      docs('Instruments', 'Heading'),
      docs('UI Components', 'Forms', 'Form Group'),
    ];
    expect(rankSearchResults(results, 'heading up')).toEqual(results);
  });

  it('matches the words in any order and any case', () => {
    const results = [
      story('Home Button Icon', 'Application Components', 'TopBar'),
      docs('UI Components', 'Buttons', 'Icon Button'),
    ];
    expect(labels(rankSearchResults(results, ' Button  ICON '))[0]).toBe(
      'UI Components / Buttons / Icon Button / Docs'
    );
  });

  it('keeps the incoming order inside both groups', () => {
    const results = [
      story('Tank Level', 'Pages', 'Overview'),
      docs('Automation', 'Tanks', 'Heat Pump'),
      docs('Automation', 'Tanks', 'Tank'),
      story('Small Tank', 'Pages', 'Overview'),
      component('Indicator Tank Atmospheric', 'Automation', 'Indicators'),
    ];
    expect(labels(rankSearchResults(results, 'tank'))).toEqual([
      'Automation / Tanks / Tank / Docs',
      'Automation / Indicators / Indicator Tank Atmospheric',
      'Pages / Overview / Tank Level',
      'Automation / Tanks / Heat Pump / Docs',
      'Pages / Overview / Small Tank',
    ]);
  });
});

const matched = (name: string, indices: [number, number][]) => ({
  ...story(name, 'Instruments', 'Speed Directions'),
  matches: [{key: 'name', value: name, indices}],
});

describe('trimHighlights', () => {
  it('drops the highlighted runs shorter than three letters', () => {
    const results = [
      matched('Along Athwart Arrows Compass', [
        [0, 0],
        [2, 2],
        [6, 6],
        [21, 27],
      ]),
    ];
    expect(trimHighlights(results, 'compass')[0].matches).toEqual([
      {key: 'name', value: 'Along Athwart Arrows Compass', indices: [[21, 27]]},
    ]);
  });

  it('drops a match left with nothing to highlight, which Storybook would render as an empty name', () => {
    const results = [
      matched('Long Lat Arrows', [
        [1, 1],
        [6, 6],
      ]),
    ];
    expect(trimHighlights(results, 'compass')[0].matches).toEqual([]);
  });

  it('keeps the whole match of a query shorter than three letters', () => {
    const results = [matched('Pitch', [[0, 1]])];
    expect(trimHighlights(results, 'pi')).toEqual(results);
  });
});

const manager = `
  var options = {
    shouldSort: !0,
    threshold: .2,
    minMatchCharLength: 1,
  };
  var allMatches = fuse.search(input).filter(({ item }) => item.type !== "group");
`;

describe('patchSearch', () => {
  it('tightens the threshold and tidies the results with code that runs on its own', () => {
    const found = [
      {item: {type: 'group', name: 'Compass', path: []}, matches: []},
      matched('Arrows Compass', [
        [0, 0],
        [7, 13],
      ]),
      {...docs('Instruments', 'Compass'), matches: []},
    ];
    const run = new Function(
      'fuse',
      'input',
      `${patchSearch(manager)}; return {options, allMatches};`
    );
    const {options, allMatches} = run({search: () => found}, 'compass');

    expect(options).toEqual({
      shouldSort: true,
      threshold: 0.1,
      minMatchCharLength: 1,
    });
    expect(labels(allMatches)).toEqual([
      'Instruments / Compass / Docs',
      'Instruments / Speed Directions / Arrows Compass',
    ]);
    expect(allMatches[1].matches[0].indices).toEqual([[7, 13]]);
  });

  it('applies to the manager of the installed Storybook', () => {
    const managerDir = path.join(
      path.dirname(
        createRequire(import.meta.url).resolve('storybook/package.json')
      ),
      'dist/manager'
    );
    const source = fs.readFileSync(
      path.join(managerDir, findSearchChunk(managerDir)),
      'utf8'
    );
    const patched = patchSearch(source);

    expect(patched).toContain('threshold: .1,');
    expect(patched).not.toContain('fuse.search(input).filter(');
  });

  it('refuses a manager whose search code is not where it was', () => {
    expect(() =>
      patchSearch(manager.replace('threshold: .2,', 'threshold: .3,'))
    ).toThrow(/threshold: \.2,.*0 times/s);
  });

  it('refuses a manager where the text to replace is ambiguous', () => {
    expect(() => patchSearch(manager + manager)).toThrow(/2 times/);
  });
});

describe('findSearchChunk', () => {
  function managerDir(files: Record<string, string>) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-manager-'));
    for (const [file, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), {recursive: true});
      fs.writeFileSync(path.join(dir, file), text);
    }
    return dir;
  }

  it('finds the chunk with the search code under its hashed name', () => {
    const dir = managerDir({
      'runtime.js': 'import "./sb-manager-chunks/runtime-abc.js";',
      'sb-manager-chunks/runtime-abc.js': manager,
      'sb-manager-chunks/runtime-def.js': 'var other;',
    });

    expect(findSearchChunk(dir)).toBe('sb-manager-chunks/runtime-abc.js');
  });

  it('refuses a manager with no chunk or several chunks holding the search', () => {
    expect(() => findSearchChunk(managerDir({'runtime.js': ''}))).toThrow(
      /found 0/
    );
    expect(() =>
      findSearchChunk(managerDir({'a.js': manager, 'b.js': manager}))
    ).toThrow(/found 2/);
  });
});

describe('servePatchedSearch', () => {
  function devServer() {
    const routes = new Map<
      string,
      (request: unknown, response: never) => void
    >();
    return {
      routes,
      use: (
        route: string,
        handler: (request: unknown, response: never) => void
      ) => routes.set(route, handler),
    };
  }

  it('answers the request for the manager bundle with the patched source', () => {
    const app = devServer();
    servePatchedSearch(app, () => ({
      file: 'sb-manager-chunks/runtime-abc.js',
      source: manager,
    }));

    const response = {setHeader: vi.fn(), end: vi.fn()};
    app.routes.get('/sb-manager/sb-manager-chunks/runtime-abc.js')?.(
      {},
      response as never
    );

    expect(response.setHeader).toHaveBeenCalledWith(
      'Content-Type',
      'text/javascript; charset=utf-8'
    );
    expect(response.end).toHaveBeenCalledWith(patchSearch(manager));
  });

  it('patches the installed Storybook when given no reader', () => {
    const app = devServer();
    servePatchedSearch(app);

    expect(app.routes.size).toBe(1);
    const [[route, handler]] = app.routes;
    const response = {setHeader: vi.fn(), end: vi.fn()};
    handler({}, response as never);

    expect(route).toMatch(/^\/sb-manager\/sb-manager-chunks\/.+\.js$/);
    expect(response.end.mock.calls[0][0]).toContain('threshold: .1,');
  });

  it('leaves a manager it cannot patch to Storybook and says so', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = devServer();
    servePatchedSearch(app, () => ({
      file: 'runtime.js',
      source: 'var options = {};',
    }));

    expect(app.routes.size).toBe(0);
    expect(warn.mock.calls[0][0]).toMatch(/stock search/);
    warn.mockRestore();
  });

  it('leaves a manager it cannot read to Storybook and says so', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = devServer();
    servePatchedSearch(app, () => {
      throw new Error(
        'ENOENT: no such file or directory, scandir dist/manager'
      );
    });

    expect(app.routes.size).toBe(0);
    expect(warn.mock.calls[0][0]).toMatch(/ENOENT.*stock search/s);
    warn.mockRestore();
  });
});
