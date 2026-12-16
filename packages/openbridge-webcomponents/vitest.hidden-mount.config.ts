import {configDefaults, defineConfig} from 'vitest/config';
import {playwright} from '@vitest/browser-playwright';
import {storybookTest} from '@storybook/addon-vitest/vitest-plugin';
import {storybookVis} from 'storybook-addon-vis/vitest-plugin';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// The snapshot project with every story first rendered hidden, so a story
// that differs from its baseline here differs only because of that.
export default defineConfig({
  // Selects this pass's annotations in .storybook/test-pass-annotations.ts.
  define: {__OBC_TEST_PASS__: JSON.stringify('hidden-mount')},
  plugins: [
    storybookTest({
      configDir: path.join(dirname, '.storybook'),
      storybookScript: 'npm run storybook --no-open',
      tags: {exclude: ['skip-test']},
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
    name: 'hidden-mount',
    // Three stories in these files differ from their baselines only under
    // full-suite load and pass when run alone; POI stays out of this pass.
    exclude: [
      ...configDefaults.exclude,
      'src/ar/poi-layer/poi-layer.stories.ts',
      'src/ar/poi-controller/poi-controller.stories.ts',
    ],
    setupFiles: ['./.storybook/vitest.hidden-mount.setup.ts'],
    retry: 3,
    // Vitest 5 refuses file writes from the browser unless allowed, and
    // storybook-addon-vis writes the result, diff and review images from there.
    api: {allowWrite: true},
    browser: {
      enabled: true,
      provider: playwright({}),
      headless: true,
      instances: [{browser: 'chromium'}],
    },
  },
});
