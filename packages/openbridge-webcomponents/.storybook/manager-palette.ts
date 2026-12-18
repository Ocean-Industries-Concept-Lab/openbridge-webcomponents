/**
 * Manager palette
 *
 * The Storybook interface (sidebar, toolbar, addon panel) takes its colours
 * from the OpenBridge `day` palette when the OS is in light mode and `dusk`
 * when it is in dark mode. `main.ts` reads them from `variables.css` when
 * Storybook starts and hands them to the manager twice: as plain values for
 * the Storybook theme, which cannot take `var()` because Storybook runs its
 * colours through functions that only parse literals, and as custom
 * properties for the few rules in `manager-head.html` the theme cannot reach.
 *
 * The stories keep their own four-palette switch; nothing here reaches the
 * preview.
 */

/** The tokens the manager reads, by their `variables.css` names. */
export const MANAGER_TOKENS = [
  'container-global-color',
  'container-background-color',
  'border-divider-color',
  'element-active-color',
  'element-neutral-color',
  'instrument-enhanced-secondary-color',
  'flat-hover-background-color',
  'amplified-enabled-background-color',
  'amplified-hover-background-color',
  'on-amplified-active-color',
  'normal-enabled-background-color',
  'normal-enabled-border-color',
  'indent-enabled-background-color',
  'base-blue-050',
  'base-blue-100',
  'base-blue-600',
  'base-yellow-050',
  'base-yellow-100',
  'base-yellow-600',
  'base-red-050',
  'base-red-100',
  'base-red-600',
] as const;

export type ManagerToken = (typeof MANAGER_TOKENS)[number];
export type ManagerPalette = Record<ManagerToken, string>;
export type ManagerPalettes = Record<'light' | 'dark', ManagerPalette>;

/** Which OpenBridge palette each OS colour scheme takes. */
export const MANAGER_SCHEMES = {light: 'day', dark: 'dusk'} as const;

/** The name `main.ts` stores the palettes under on the manager's `window`. */
export const MANAGER_PALETTES_GLOBAL = 'OBC_MANAGER_PALETTES';

function themeBlock(css: string, theme: string): Map<string, string> {
  const selector = `:root[data-obc-theme="${theme}"] {`;
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`variables.css has no ${selector} block`);
  const end = css.indexOf('\n}', start);
  const body = css.slice(start + selector.length, end);
  const declarations = new Map<string, string>();
  for (const [, name, value] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    declarations.set(name, value.replace(/\s+/g, ' ').trim());
  }
  return declarations;
}

/**
 * `rgb(r, g, b, a)` as `rgba(r, g, b, a)` with the alpha rounded, since the
 * export writes 32-bit float alphas and Storybook's colour functions only
 * parse the `rgba` spelling of a translucent colour.
 */
function normalizeColor(name: string, value: string): string {
  const channels = /^rgba?\(([^)]*)\)$/.exec(value)?.[1].split(',');
  if (!channels || (channels.length !== 3 && channels.length !== 4)) {
    throw new Error(`--${name} resolves to ${value}, not an rgb() colour`);
  }
  const [r, g, b, a] = channels.map((channel) => Number(channel.trim()));
  if (a === undefined) return `rgb(${r}, ${g}, ${b})`;
  return `rgba(${r}, ${g}, ${b}, ${Math.round(a * 1000) / 1000})`;
}

/** Reads the manager tokens of one palette, following `var()` references. */
export function readManagerPalette(
  css: string,
  theme: (typeof MANAGER_SCHEMES)[keyof typeof MANAGER_SCHEMES]
): ManagerPalette {
  const declarations = themeBlock(css, theme);
  const resolve = (name: string, seen: string[] = []): string => {
    const value = declarations.get(name);
    if (value === undefined || seen.includes(name)) {
      throw new Error(`--${name} has no value in the ${theme} palette`);
    }
    return value.replace(/var\(--([\w-]+)\)/g, (_, ref: string) =>
      resolve(ref, [...seen, name])
    );
  };
  return Object.fromEntries(
    MANAGER_TOKENS.map((name) => [name, normalizeColor(name, resolve(name))])
  ) as ManagerPalette;
}

export function readManagerPalettes(css: string): ManagerPalettes {
  return {
    light: readManagerPalette(css, MANAGER_SCHEMES.light),
    dark: readManagerPalette(css, MANAGER_SCHEMES.dark),
  };
}

/**
 * The palettes as custom properties on the manager's root, switching with
 * the OS colour scheme, under their `variables.css` names.
 */
export function managerPaletteCss(palettes: ManagerPalettes): string {
  const declarations = (palette: ManagerPalette) =>
    MANAGER_TOKENS.map((name) => `--${name}: ${palette[name]};`).join(' ');
  return [
    `:root { color-scheme: light dark; ${declarations(palettes.light)} }`,
    `@media (prefers-color-scheme: dark) { :root { ${declarations(palettes.dark)} } }`,
  ].join('\n');
}
