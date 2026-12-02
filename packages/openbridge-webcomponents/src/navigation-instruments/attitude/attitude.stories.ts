import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {ObcAttitude} from './attitude.js';
import './attitude.js';
import {widthDecorator} from '../../storybook-util.js';
import {Priority} from '../types.js';

const meta: Meta<typeof ObcAttitude> = {
  title: 'Instruments/Attitude',
  tags: ['autodocs', '6.1', 'experimental'],
  component: 'obc-attitude',
  args: {
    width: 512,
    pitch: 0,
    roll: 0,
    pitchTickInterval: 10,
    showLabels: true,
    priority: Priority.regular,
  },
  argTypes: {
    width: {control: {type: 'range', min: 100, max: 1000, step: 1}},
    pitch: {control: {type: 'range', min: -180, max: 180, step: 0.5}},
    roll: {control: {type: 'range', min: -180, max: 180, step: 0.5}},
    pitchTickInterval: {control: {type: 'range', min: 1, max: 90, step: 1}},
    priority: {control: 'select', options: Object.values(Priority)},
    showLabels: {control: 'boolean'},
  },
  decorators: [widthDecorator],
} satisfies Meta<ObcAttitude>;

export default meta;
type Story = StoryObj<ObcAttitude>;

/** Level, as the design draws it (Figma 20108:142406). */
export const Default: Story = {
  args: {},
};

export const Enhanced: Story = {
  args: {
    priority: Priority.enhanced,
  },
};

/**
 * Front up and right side down: the horizon drops and tilts to the left, and
 * the roll scale turns with it under the pointer.
 */
export const PitchAndRoll: Story = {
  args: {
    pitch: 12,
    roll: 25,
  },
};

/**
 * Past half a turn of pitch the ladder shows the inverted horizon, ground on
 * top. The roll scale follows the sky to the lower half, away from the pointer.
 */
export const Inverted: Story = {
  args: {
    pitch: 172,
    roll: -15,
  },
};

/** One rung is 5°, so the same pitch moves the horizon twice as far. */
export const FineLadder: Story = {
  args: {
    pitch: 12,
    pitchTickInterval: 5,
  },
};

export const WithoutLabels: Story = {
  args: {
    showLabels: false,
  },
};

/** The roll labels keep their text size, so a small face gives up room to them. */
export const Small: Story = {
  args: {
    width: 160,
    pitch: 6,
    roll: -10,
  },
};
