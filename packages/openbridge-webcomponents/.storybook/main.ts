// This file has been automatically migrated to valid ESM format by Storybook.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'path';
import type {StorybookConfig} from '@storybook/web-components-vite';
import FullReload from 'vite-plugin-full-reload';
import {
  MANAGER_PALETTES_GLOBAL,
  managerPaletteCss,
  readManagerPalettes,
} from './manager-palette.js';

const require = createRequire(import.meta.url);

// Read once at startup: a palette refresh reaches the manager on the next start.
const managerPalettes = readManagerPalettes(
  readFileSync(
    new URL('../src/palettes/variables.css', import.meta.url),
    'utf8'
  )
);

const config: StorybookConfig = {
  stories: [
    '../src/**/*.mdx',
    '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)',
    '../docs/**/*.mdx',
    '../docs/**/*.stories.@(js|jsx|mjs|ts|tsx)',
  ],

  storySorts: [
    {
      order: [
        'Introduction',
        [
          'Introduction',
          'Getting Started',
          'Migration Guide',
          'Migration Guide 2.0 to 2.1',
          'Migration Guide 2.1 to 2.2',
          'Advice System',
        ],
        'Application Components',
        'UI Components',
        'Bars and Graphs',
        'Instruments',
        'Indicators',
        'Automation',
        'AR',
        'Integration',
        'Pages',
        '*',
        'Building Blocks',
      ],
    },
  ],

  addons: [
    getAbsolutePath('@storybook/addon-links'),
    getAbsolutePath('@storybook/addon-themes'),
    getAbsolutePath('storybook-addon-tag-badges'),
    getAbsolutePath('@storybook/addon-docs'),
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-vitest'),
    // getAbsolutePath('storybook-addon-vis'),
  ],

  framework: {
    name: getAbsolutePath('@storybook/web-components-vite'),
    options: {},
  },

  staticDirs: [{from: '../public', to: '/assets'}],

  async viteFinal(viteConfig) {
    // Vite applies a tsconfig only to the files its include matches, and ours
    // leaves stories out, so a story's Lit decorators would reach the browser
    // untransformed.
    viteConfig.tsconfig = fileURLToPath(
      new URL('../tsconfig.json', import.meta.url)
    );

    // full reload whenever a TypeScript, CSS (or HTML) file in /src changes
    viteConfig.plugins ??= [];
    viteConfig.plugins.push(FullReload(['src/**/*.{ts,css,html}']));

    // Ensure process.env.VITE_STORYBOOK_BRANCH is replaced in the preview
    viteConfig.define = {
      ...viteConfig.define,
      'process.env.VITE_STORYBOOK_BRANCH': JSON.stringify(
        process.env.VITE_STORYBOOK_BRANCH || ''
      ),
    };

    return viteConfig;
  },

  previewHead: (head, options) => `
    <dialog> ${options.configType}</dialog>
    ${head}
    <style>
    @font-face {
    font-family: Noto Sans;
    src: url(./assets/NotoSans.ttf);
    font-weight: 400 700;
    }

     @font-face {
    font-family: 'noto-sans';
    src: url(./assets/NotoSans.ttf);
    font-weight: 400 700;
    }
</style>
  `,

  managerHead: (head) => `
  ${head}
  <script>
    window.VITE_STORYBOOK_BRANCH = "${process.env.VITE_STORYBOOK_BRANCH || ''}";
    window.${MANAGER_PALETTES_GLOBAL} = ${JSON.stringify(managerPalettes)};
  </script>
  <style>
${managerPaletteCss(managerPalettes)}
  </style>
  `,

  docs: {},
};
export default config;

function getAbsolutePath(value: string): string {
  return dirname(require.resolve(join(value, 'package.json')));
}
