import {create, type ThemeVars} from 'storybook/theming/create';
import {
  STORYBOOK_STABLE_URL,
  STORYBOOK_DEVELOP_URL,
  isStable,
} from './channels.js';
import {
  MANAGER_PALETTES_GLOBAL,
  type ManagerPalette,
  type ManagerPalettes,
} from './manager-palette.js';

declare global {
  interface Window {
    [MANAGER_PALETTES_GLOBAL]?: ManagerPalettes;
  }
}

const typography = {
  fontBase: '"Noto Sans", sans-serif',
  fontCode: 'monospace',
};

// `brandTitle` accepts raw HTML so we can stack the wordmark and a small
// secondary link to the other release channel. Inline styles use
// `currentColor` so the link inherits each theme's `barTextColor`.
const brand = {
  brandTitle: `
    <span style="display: inline-flex; flex-direction: column; align-items: flex-start; line-height: 1.2;">
      <span style="font-weight: 700;">OpenBridge</span>
      <a
        href="${isStable ? STORYBOOK_DEVELOP_URL : STORYBOOK_STABLE_URL}"
        target="_blank"
        rel="noopener noreferrer"
        style="font-size: 11px; opacity: 0.75; color: currentColor; text-decoration: underline; margin-top: 2px;"
      >View ${isStable ? 'Develop' : 'Stable'} Build →</a>
    </span>
  `,
  brandUrl: 'https://www.openbridge.no/',
};

/**
 * Storybook theme from an OpenBridge palette
 *
 * The sidebar reads as an OpenBridge navigation menu: rows hover with the
 * flat hover colour, and the selected row takes the amplified style that
 * `obc-navigation-item` uses when checked. Storybook draws that row in its
 * accent colour, so `manager-head.html` repaints it. The toolbar and panel
 * tabs mark the selected tab in the accent blue `obc-tab-item` gives its
 * icon, inputs and buttons take the normal style of the input fields, and
 * the surfaces follow the container tokens.
 */
function openbridgeTheme(
  base: 'light' | 'dark',
  palette: ManagerPalette
): ThemeVars {
  const accent = palette['instrument-enhanced-secondary-color'];
  return create({
    base,
    ...typography,
    ...brand,

    colorPrimary: accent,
    colorSecondary: accent,

    appBg: palette['container-background-color'],
    appContentBg: palette['container-global-color'],
    appHoverBg: palette['flat-hover-background-color'],
    appPreviewBg: palette['container-background-color'],
    appBorderColor: palette['border-divider-color'],
    appBorderRadius: 4,

    textColor: palette['element-active-color'],
    textInverseColor: palette['container-global-color'],
    textMutedColor: palette['element-neutral-color'],

    barTextColor: palette['element-neutral-color'],
    barHoverColor: palette['element-active-color'],
    barSelectedColor: accent,
    barBg: palette['container-global-color'],

    inputBg: palette['normal-enabled-background-color'],
    inputBorder: palette['normal-enabled-border-color'],
    inputTextColor: palette['element-active-color'],
    inputBorderRadius: 4,

    buttonBg: palette['normal-enabled-background-color'],
    buttonBorder: palette['normal-enabled-border-color'],

    booleanBg: palette['indent-enabled-background-color'],
    booleanSelectedBg: palette['normal-enabled-background-color'],
  });
}

/**
 * The theme for one OS colour scheme. Without the palettes `main.ts`
 * injects, the manager falls back to Storybook's own theme of that scheme
 * rather than failing to render.
 */
export function managerTheme(scheme: 'light' | 'dark'): ThemeVars {
  const palettes = window[MANAGER_PALETTES_GLOBAL];
  return palettes
    ? openbridgeTheme(scheme, palettes[scheme])
    : create({base: scheme, ...typography, ...brand});
}
