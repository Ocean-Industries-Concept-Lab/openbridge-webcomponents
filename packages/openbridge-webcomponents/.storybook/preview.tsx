import PreviewTemplate from './PreviewTemplate.js';

import '../src/main.css';
import {
  Preview,
  setCustomElementsManifest,
} from '@storybook/web-components-vite';

import customElements from '../custom-elements.json';
import {withActions} from './action-handler.js';
import {availableWhenEnhancer} from './manifest-docs.js';
import {setAlertStandard} from '../src/alert-system/configured-alert-standard.js';
import {visAnnotations} from 'storybook-addon-vis';
import {testPassAnnotations} from './test-pass-annotations.js';

setCustomElementsManifest(customElements);

import {withThemeByDataAttribute} from '@storybook/addon-themes';
import {DecoratorFunction} from 'storybook/internal/types';
import {html} from 'lit';
import React from 'react';

export const decorators: DecoratorFunction[] = [
  withThemeByDataAttribute({
    themes: {
      night: 'night',
      dusk: 'dusk',
      day: 'day',
      bright: 'bright',
    },
    defaultTheme: 'day',
    attributeName: 'data-obc-theme',
  }),
  (story, context) => {
    const sizeClass =
      context.globals.componentSize || 'obc-component-size-regular';
    return html`<div class="${sizeClass}">${story()}</div>`;
  },
  withActions,
];

const preview: Preview = {
  beforeEach: [
    // Each alert story sets its own standard; none carries over to the next.
    () => setAlertStandard(undefined),
    // Resolves each story's auto-snapshot options; a no-op outside Vitest.
    visAnnotations.beforeEach!,
    ...[testPassAnnotations.beforeEach ?? []].flat(),
  ],
  afterEach: testPassAnnotations.afterEach,
  globalTypes: {
    componentSize: {
      name: 'Component Size',
      description: 'Global component size class',
      toolbar: {
        icon: 'expandalt',
        items: [
          {value: 'obc-component-size-regular', title: 'Regular'},
          {value: 'obc-component-size-medium', title: 'Medium'},
          {value: 'obc-component-size-large', title: 'Large'},
          {value: 'obc-component-size-xl', title: 'XL'},
        ],
      },
    },
    // Storybook types toolbar values as strings, but a global carries any
    // JSON value, and storybook-util.ts reads this one as a boolean.
    cross: {
      name: 'Cross',
      description: 'Cross',
      defaultValue: true,
      toolbar: {
        icon: 'cross',
        items: [
          {value: false, title: 'Cross: off'},
          {value: true, title: 'Cross: on'},
        ],
      },
    } as unknown as NonNullable<Preview['globalTypes']>[string],
  },
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    backgrounds: {
      grid: {
        cellSize: 8,
      },
      default: 'container-background-color',
      options: {
        'container-section-color': {
          name: 'container-section-color',
          value: 'var(--container-section-color)',
          default: true,
        },
        'container-background-color': {
          name: 'container-background-color',
          value: 'var(--container-background-color)',
        },
        'integration-container-global-color': {
          name: 'integration-container-global-color',
          value: 'var(--integration-container-global-color)',
        },
      },
    },

    docs: {
      page: () => <PreviewTemplate />,
      codePanel: true,
    },
    ...testPassAnnotations.parameters,
  },
  tags: ['autodocs', 'snapshot'],
  initialGlobals: {
    componentSize: 'obc-component-size-regular',
  },
  argTypesEnhancers: [availableWhenEnhancer],
};

export default preview;
