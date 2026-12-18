import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {
  MANAGER_TOKENS,
  managerPaletteCss,
  readManagerPalette,
  readManagerPalettes,
} from '../.storybook/manager-palette.js';

const variablesCss = readFileSync(
  new URL('../src/palettes/variables.css', import.meta.url),
  'utf8'
);

describe('manager palette', () => {
  it('finds every manager token in the day and dusk palettes', () => {
    const palettes = readManagerPalettes(variablesCss);
    for (const palette of [palettes.light, palettes.dark]) {
      for (const name of MANAGER_TOKENS) {
        expect(palette[name], name).toMatch(/^rgba?\([\d., ]+\)$/);
      }
    }
  });

  it('takes day for light and dusk for dark', () => {
    const css = `
:root[data-obc-theme="day"] {
${MANAGER_TOKENS.map((name) => `  --${name}: rgb(1, 1, 1);`).join('\n')}
}
:root[data-obc-theme="dusk"] {
${MANAGER_TOKENS.map((name) => `  --${name}: rgb(2, 2, 2);`).join('\n')}
}`;
    const palettes = readManagerPalettes(css);
    expect(palettes.light['element-active-color']).toBe('rgb(1, 1, 1)');
    expect(palettes.dark['element-active-color']).toBe('rgb(2, 2, 2)');
  });

  it('follows var() references and spells a translucent colour as rgba', () => {
    const css = `
:root[data-obc-theme="day"] {
  --primitive-black-004: rgb(0, 0, 0, 0.03999999910593033);
${MANAGER_TOKENS.map((name) => `  --${name}: var(--primitive-black-004);`).join('\n')}
}`;
    expect(readManagerPalette(css, 'day')['flat-hover-background-color']).toBe(
      'rgba(0, 0, 0, 0.04)'
    );
  });

  it('names a token the palette lacks', () => {
    const css = ':root[data-obc-theme="day"] {\n  --other: rgb(0, 0, 0);\n}';
    expect(() => readManagerPalette(css, 'day')).toThrow(
      '--container-global-color has no value in the day palette'
    );
  });

  it('writes the dark palette under the dark colour scheme', () => {
    const palettes = readManagerPalettes(variablesCss);
    const css = managerPaletteCss(palettes);
    const [light, dark] = css.split('@media (prefers-color-scheme: dark)');
    expect(light).toContain(
      `--element-active-color: ${palettes.light['element-active-color']};`
    );
    expect(dark).toContain(
      `--element-active-color: ${palettes.dark['element-active-color']};`
    );
  });
});
