// Tunes Storybook's sidebar search, which has no setting for it.
//
// The stock search is fuzzy and scores a story's name above the name of the
// component a docs page belongs to: `button` lands on a story called "Button",
// `heading` lists every "Leading Icon" story, and the highlight colours single
// letters all over the list. This rewrites two spots of the manager chunk
// that holds the search: in `storybook-static` after a build, and on the way
// out of the dev server.
//
// Usage: node patch-storybook-search.mjs [storybook-static]
import * as fs from 'node:fs';
import {createRequire} from 'node:module';
import * as path from 'node:path';
import {fileURLToPath} from 'node:url';

/**
 * Moves the components named after the query to the top of a result list.
 *
 * A component, or the docs page of one, goes first when its name holds every
 * word of the query. Everything else keeps the order the search gave it, so a
 * query for a story's name still finds the story. Storybook runs this function
 * from its own bundle: it can use nothing declared outside its body.
 */
export function rankSearchResults(results, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const namedAfterQuery = ({item}) => {
    if (item.type !== 'component' && item.type !== 'docs') return false;
    const name =
      item.type === 'docs' ? item.path[item.path.length - 1] : item.name;
    const lowered = (name ?? '').toLowerCase();
    return words.every((word) => lowered.includes(word));
  };
  return [
    ...results.filter(namedAfterQuery),
    ...results.filter((result) => !namedAfterQuery(result)),
  ];
}

/**
 * Drops the highlighted runs too short to mean anything.
 *
 * The search marks every letter the query contains, wherever it stands, so a
 * run under three letters is noise unless the query is that short itself. A
 * match left without a run goes too: Storybook would render it as an empty
 * name. Like `rankSearchResults`, this runs from Storybook's bundle.
 */
export function trimHighlights(results, query) {
  const shortest = Math.min(3, query.trim().length);
  return results.map((result) => ({
    ...result,
    matches: result.matches
      .map((match) => ({
        ...match,
        indices: match.indices.filter(
          ([start, end]) => end - start + 1 >= shortest
        ),
      }))
      .filter((match) => match.indices.length > 0),
  }));
}

/** Each `from` is text of Storybook's search component, as its bundle spells it. */
const EDITS = [
  // 0 accepts exact matches only, 1 anything; at 0.2 "Leading" answers "heading".
  {from: 'threshold: .2,', to: 'threshold: .1,'},
  {
    from: 'fuse.search(input).filter(',
    to: `(${trimHighlights})((${rankSearchResults})(fuse.search(input), input), input).filter(`,
  },
];

/**
 * Returns the source of Storybook's manager bundle with the search edits
 * applied. Throws when a piece of text to replace is not there exactly once,
 * which is what an upgrade that touched the search code looks like.
 */
export function patchSearch(managerSource) {
  let patched = managerSource;
  for (const {from, to} of EDITS) {
    const count = managerSource.split(from).length - 1;
    if (count !== 1) {
      throw new Error(
        `patch-storybook-search: expected \`${from}\` once in the Storybook manager, found it ${count} times. ` +
          'Read the sidebar search of the installed Storybook and update this script.'
      );
    }
    patched = patched.replace(from, () => to);
  }
  return patched;
}

/** The search code in a chunk; also the second edit's `from`. */
const SEARCH_MARKER = 'fuse.search(input).filter(';

/**
 * Finds the one chunk of a manager directory that holds the search code.
 * Storybook names its chunks by content hash, so the name changes with every
 * release. Returns the path relative to `managerDir`, with forward slashes.
 */
export function findSearchChunk(managerDir) {
  const found = fs
    .readdirSync(managerDir, {recursive: true})
    .map((file) => String(file).split(path.sep).join('/'))
    .filter((file) => file.endsWith('.js'))
    .filter((file) =>
      fs
        .readFileSync(path.join(managerDir, file), 'utf-8')
        .includes(SEARCH_MARKER)
    );
  if (found.length !== 1) {
    throw new Error(
      `patch-storybook-search: expected one manager chunk with \`${SEARCH_MARKER}\` in ${managerDir}, found ${found.length}. ` +
        'Read the sidebar search of the installed Storybook and update this script.'
    );
  }
  return found[0];
}

function readInstalledManager() {
  const managerDir = path.join(
    path.dirname(
      createRequire(import.meta.url).resolve('storybook/package.json')
    ),
    'dist',
    'manager'
  );
  const file = findSearchChunk(managerDir);
  return {file, source: fs.readFileSync(path.join(managerDir, file), 'utf-8')};
}

/**
 * Makes the dev server answer with the patched search chunk, so
 * `npm run storybook` searches like the built site. The dev server serves the
 * installed `dist/manager` under `/sb-manager/`. `.storybook/middleware.mjs`
 * hands this to Storybook, which calls it before adding its own handler for
 * the same path. A manager it cannot read, or that the edits do not fit, is
 * left to Storybook: a half-done upgrade should still start.
 */
export function servePatchedSearch(app, readManager = readInstalledManager) {
  let file;
  let patched;
  try {
    const manager = readManager();
    file = manager.file;
    patched = patchSearch(manager.source);
  } catch (error) {
    console.warn(`${error.message}\nThe dev server keeps the stock search.`);
    return;
  }
  app.use(`/sb-manager/${file}`, (_request, response) => {
    response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    response.end(patched);
  });
}

function main() {
  const managerDir = path.join(
    process.argv[2] ?? 'storybook-static',
    'sb-manager'
  );
  const managerFile = path.join(managerDir, findSearchChunk(managerDir));
  const source = fs.readFileSync(managerFile, 'utf-8');
  fs.writeFileSync(managerFile, patchSearch(source));
  console.log(`patch-storybook-search: patched ${managerFile}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
