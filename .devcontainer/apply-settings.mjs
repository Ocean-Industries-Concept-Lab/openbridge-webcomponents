/**
 * Shared editor settings for the dev container.
 *
 * Dev Containers writes `customizations.vscode.settings` into the Remote
 * settings file only when that file does not exist yet. The home directory is
 * a persisted volume, so after a volume's first container the list never
 * reaches it again. This merges the list into the file on every create, keeps
 * every other key, and drops the keys an earlier run wrote that the list no
 * longer has. `onCreateCommand` runs it; README.md here explains the layers.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const machineDir = path.join(os.homedir(), '.vscode-server', 'data', 'Machine');
const target = path.join(machineDir, 'settings.json');
const ledger = path.join(machineDir, '.devcontainer-shared-settings.json');

/** JSON with comments and trailing commas, the dialect of both files. */
function parseJsonc(text) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      const start = i;
      for (i++; i < text.length && text[i] !== '"'; i++) if (text[i] === '\\') i++;
      out += text.slice(start, i + 1);
    } else if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      out += '\n';
    } else if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end < 0) throw new SyntaxError('unterminated block comment');
      i = end + 1;
      // A space, so `1/**/4` stays two tokens and fails to parse.
      out += ' ';
    } else if (c === '}' || c === ']') {
      // Only a comma after a value is a trailing comma: `{,}` must still fail.
      out = out.replace(/([^\s{[,])\s*,\s*$/, '$1') + c;
    } else {
      out += c;
    }
  }
  return JSON.parse(out);
}

function read(file, fallback) {
  try {
    return parseJsonc(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw new Error(`${file}: ${error.message}`);
  }
}

/** Renamed into place, so a failed write leaves the previous file whole. */
function write(file, text) {
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, text);
  fs.renameSync(temporary, file);
}

try {
  const config = read(new URL('./devcontainer.json', import.meta.url), {});
  const shared = config.customizations?.vscode?.settings ?? {};
  const settings = read(target, {});
  for (const key of read(ledger, [])) if (!(key in shared)) delete settings[key];
  Object.assign(settings, shared);

  fs.mkdirSync(machineDir, {recursive: true});
  write(target, JSON.stringify(settings, null, '\t') + '\n');
  write(ledger, JSON.stringify(Object.keys(shared)) + '\n');
  console.log(`Shared editor settings applied to ${target}: ${Object.keys(shared).join(', ')}`);
} catch (error) {
  // A broken settings file must not stop the container from starting.
  console.warn(`Shared editor settings not applied: ${error.message}`);
}
