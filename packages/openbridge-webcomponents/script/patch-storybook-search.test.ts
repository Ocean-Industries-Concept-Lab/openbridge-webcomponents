import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {
  patchSearch,
  rankSearchResults,
  servePatchedSearch,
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

const manager = `
  var options = {
    shouldSort: !0,
    threshold: 0.2,
    minMatchCharLength: 1,
  };
  var allMatches = fuse.search(input).filter(({ item }) => item.type !== "group");
`;

describe('patchSearch', () => {
  it('tightens the options and ranks the results with code that runs on its own', () => {
    const found = [
      {item: {type: 'group', name: 'Compass', path: []}},
      story('Compass', 'Automation', 'Tank'),
      docs('Instruments', 'Compass'),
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
      minMatchCharLength: 3,
    });
    expect(labels(allMatches)).toEqual([
      'Instruments / Compass / Docs',
      'Automation / Tank / Compass',
    ]);
  });

  it('applies to the manager of the installed Storybook', () => {
    const storybook = path.dirname(
      createRequire(import.meta.url).resolve('storybook/package.json')
    );
    const source = fs.readFileSync(
      path.join(storybook, 'dist/manager/runtime.js'),
      'utf8'
    );
    const patched = patchSearch(source);

    expect(patched).toContain('threshold: 0.1,');
    expect(patched).toContain('minMatchCharLength: 3,');
    expect(patched).not.toContain('fuse.search(input).filter(');
  });

  it('refuses a manager whose search code is not where it was', () => {
    expect(() =>
      patchSearch(manager.replace('threshold: 0.2,', 'threshold: 0.3,'))
    ).toThrow(/threshold: 0\.2,.*0 times/s);
  });

  it('refuses a manager where the text to replace is ambiguous', () => {
    expect(() => patchSearch(manager + manager)).toThrow(/2 times/);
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
    servePatchedSearch(app, manager);

    const response = {setHeader: vi.fn(), end: vi.fn()};
    app.routes.get('/sb-manager/runtime.js')?.({}, response as never);

    expect(response.setHeader).toHaveBeenCalledWith(
      'Content-Type',
      'text/javascript; charset=utf-8'
    );
    expect(response.end).toHaveBeenCalledWith(patchSearch(manager));
  });

  it('patches the installed Storybook when given no source', () => {
    const app = devServer();
    servePatchedSearch(app);

    const response = {setHeader: vi.fn(), end: vi.fn()};
    app.routes.get('/sb-manager/runtime.js')?.({}, response as never);

    expect(response.end.mock.calls[0][0]).toContain('threshold: 0.1,');
  });

  it('leaves a manager it cannot patch to Storybook and says so', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = devServer();
    servePatchedSearch(app, 'var options = {};');

    expect(app.routes.size).toBe(0);
    expect(warn.mock.calls[0][0]).toMatch(/stock search/);
    warn.mockRestore();
  });
});
