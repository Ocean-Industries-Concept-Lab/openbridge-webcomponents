/**
 * Project annotations that belong to one Vitest pass only. Storybook 11
 * applies the project annotations itself and throws when a setup file calls
 * `setProjectAnnotations`, so `preview.tsx` spreads `testPassAnnotations`,
 * and the pass's Vitest config selects it by defining `__OBC_TEST_PASS__`.
 * Storybook itself and the snapshot pass leave it undefined and get none.
 */
import type {Preview} from '@storybook/web-components-vite';
import {obcA11yRules} from './a11y-rules.js';
import {allAnimations} from './animations.js';

declare const __OBC_TEST_PASS__: 'a11y' | 'hidden-mount' | undefined;

const testPass =
  typeof __OBC_TEST_PASS__ === 'undefined' ? undefined : __OBC_TEST_PASS__;

/**
 * The story canvas of the running hidden-mount test, and whether it rendered
 * hidden. `vitest.hidden-mount.setup.ts` shows it and checks it afterwards.
 */
export const hiddenMount: {canvas?: HTMLElement; hidden: boolean} = {
  hidden: false,
};

const hiddenMountAnnotations: Preview = {
  beforeEach: (context) => {
    hiddenMount.canvas = context.canvasElement;
    // A play function drives the story like a user, which needs it on screen.
    hiddenMount.hidden = !context.playFunction;
    if (hiddenMount.hidden) {
      context.canvasElement.style.display = 'none';
    }
  },
};

const a11yAnnotations: Preview = {
  // Contrast is a design decision, owned in Figma and checked there. A story
  // composes tokens in combinations the design file never draws, so the rule
  // reports those compositions rather than the palette, and the noise buries
  // the name and role findings this run exists for. The addon panel still runs
  // it per story in the browser for anyone who wants to look (#1208).
  parameters: {
    a11y: {
      config: {
        checks: obcA11yRules.checks,
        rules: [{id: 'color-contrast', enabled: false}, ...obcA11yRules.rules!],
      },
    },
  },
  afterEach: async () => {
    // Web Animations ignore the zeroed CSS durations of the setup file, and a
    // story sampled mid-cycle can hide the element axe is about to read.
    for (const animation of allAnimations()) {
      animation.currentTime = 100;
      animation.pause();
    }
    await new Promise((resolve) => requestAnimationFrame(resolve));
  },
};

export const testPassAnnotations: Preview =
  testPass === 'a11y'
    ? a11yAnnotations
    : testPass === 'hidden-mount'
      ? hiddenMountAnnotations
      : {};
