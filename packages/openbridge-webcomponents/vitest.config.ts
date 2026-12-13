import {defineConfig} from 'vitest/config';
import {playwright} from '@vitest/browser-playwright';

import {storybookTest} from '@storybook/addon-vitest/vitest-plugin';
import {storybookVis} from 'storybook-addon-vis/vitest-plugin';

import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          storybookTest({
            // The location of your Storybook config, main.js|ts
            configDir: path.join(dirname, '.storybook'),
            // This should match your package.json script to run Storybook
            // The --no-open flag will skip the automatic opening of a browser
            storybookScript: 'npm run storybook --no-open',
            tags: {
              exclude: ['skip-test'],
            },
          }),
          storybookVis({
            // On a mismatch, write baseline, result and diff of the whole frame into
            // one <name>.review.png next to the diff.
            reviewImage: 'full',
            comparisonMethod: 'pixel',
            failureThreshold: 4,
            failureThresholdType: 'pixel',
            snapshotRootDir: (config) =>
              path.join(dirname, '__vis__', config.platform),
          }),
        ],
        test: {
          name: 'storybook',
          setupFiles: ['./.storybook/vitest.setup.ts'],
          // Retry flaky visual snapshots. A retry re-renders the story and takes
          // a fresh screenshot, which is what lets render-time flakiness (e.g.
          // sub-pixel anti-aliasing of <canvas> charts) settle. See the matching
          // beforeEach in .storybook/vitest.setup.ts, which keeps the retry from
          // masking genuine snapshot regressions.
          retry: 3,
          // Enable browser mode
          // Vitest 5 refuses file writes from the browser unless allowed, and
          // storybook-addon-vis writes the result, diff and review images from there.
          api: {allowWrite: true},
          browser: {
            enabled: true,
            // Make sure to install Playwright
            provider: playwright({}),
            headless: true,
            instances: [{browser: 'chromium'}],
          },
        },
      },
      {
        // Node-side unit tests for the repo's own tooling (the custom ESLint
        // rules). Kept out of the `storybook` project so it stays browser-only.
        extends: true,
        test: {
          name: 'rules',
          environment: 'node',
          include: ['script/**/*.test.ts'],
        },
      },
    ],
  },
});
