import {addons} from 'storybook/manager-api';
import {managerTheme} from './openbridgeTheme.js';

const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');
const schemeOf = (dark: boolean) => (dark ? 'dark' : 'light');

/**
 * Lifecycle badge colours: the blue, yellow and red of `obc-tag`, as custom
 * properties so they follow the OS colour scheme with the rest of the
 * manager. The alert colours stay out of it; in OpenBridge they mean alarms.
 */
const tagStyle = (ramp: 'blue' | 'yellow' | 'red') => ({
  backgroundColor: `var(--base-${ramp}-050)`,
  borderColor: `var(--base-${ramp}-100)`,
  color: `var(--base-${ramp}-600)`,
});

addons.setConfig({
  theme: managerTheme(schemeOf(darkScheme.matches)),

  // Put controls panel on the right side
  panelPosition: 'right',
  selectedPanel: 'addon-controls',
  initialActive: 'canvas',

  // Sidebar configuration
  sidebar: {
    showRoots: true,
    collapsedRoots: ['other'],
  },

  // Lifecycle badges. These mirror the class-level JSDoc tag on the component
  // (@beta / @experimental / @deprecated) and are maintained by the
  // `openbridge/story-lifecycle-tags` ESLint rule — see AGENTS.md § 3.
  // `@stable` deliberately has no badge, so a badge always means "caveat here".
  tagBadges: [
    {
      tags: 'beta',
      badge: {
        text: 'Beta',
        style: tagStyle('blue'),
        tooltip: 'Feature-complete, but the API may still change.',
      },
      display: {
        sidebar: ['component'],
        toolbar: true,
      },
    },
    {
      tags: 'experimental',
      badge: {
        text: 'Experimental',
        style: tagStyle('yellow'),
        tooltip: 'Early stage — the API is likely to change.',
      },
      display: {
        sidebar: ['component'],
        toolbar: true,
      },
    },
    {
      tags: 'deprecated',
      badge: {
        text: 'Deprecated',
        style: tagStyle('red'),
        tooltip: 'Slated for removal. Do not use in new work.',
      },
      display: {
        sidebar: ['component'],
        toolbar: true,
      },
    },
  ],
});

// The theme is chosen once at load; this swaps it when the OS changes.
addons.register('openbridge/color-scheme', (api) => {
  darkScheme.addEventListener('change', (event) => {
    api.setOptions({theme: managerTheme(schemeOf(event.matches))});
  });
});
