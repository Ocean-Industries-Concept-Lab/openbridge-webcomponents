import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {AttitudeType, ObcAttitude} from './attitude.js';
import './attitude.js';
import {widthDecorator} from '../../storybook-util.js';
import {Priority} from '../types.js';

const meta: Meta<typeof ObcAttitude> = {
  title: 'Instruments/Attitude',
  tags: ['autodocs', '6.1', 'experimental'],
  component: 'obc-attitude',
  args: {
    width: 512,
    type: AttitudeType.regular,
    pitch: 0,
    roll: 0,
    pitchTickInterval: 10,
    showDirectionLines: false,
    showLabels: true,
    priority: Priority.regular,
  },
  argTypes: {
    width: {control: {type: 'range', min: 100, max: 1000, step: 1}},
    type: {control: 'select', options: Object.values(AttitudeType)},
    pitch: {control: {type: 'range', min: -180, max: 180, step: 0.5}},
    roll: {control: {type: 'range', min: -180, max: 180, step: 0.5}},
    flightPathAngle: {control: {type: 'range', min: -90, max: 90, step: 0.5}},
    driftAngle: {control: {type: 'range', min: -45, max: 45, step: 0.5}},
    pitchTickInterval: {control: {type: 'range', min: 1, max: 90, step: 1}},
    priority: {control: 'select', options: Object.values(Priority)},
    showDirectionLines: {control: 'boolean'},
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

/**
 * The front points 8° up while the vehicle travels level and drifts 6° to the
 * left: the marker sits on the horizon line, left of the centre.
 */
export const FlightPathVector: Story = {
  args: {
    pitch: 8,
    roll: -12,
    flightPathAngle: 0,
    driftAngle: -6,
  },
};

export const FlightPathVectorEnhanced: Story = {
  args: {
    ...FlightPathVector.args,
    priority: Priority.enhanced,
  },
};

export const DirectionLines: Story = {
  args: {
    showDirectionLines: true,
    pitch: -8,
    roll: 10,
  },
};

export const WithoutLabels: Story = {
  args: {
    showLabels: false,
  },
};

/** Both bars at half of their upper range (Figma 20108:142405). */
export const SpeedDepth: Story = {
  args: {
    type: AttitudeType.speedDepth,
    speed: 50,
    depth: 50,
  },
};

export const SpeedDepthEnhanced: Story = {
  args: {
    ...SpeedDepth.args,
    priority: Priority.enhanced,
  },
};

/** Each bar on its own scale: speed either side of zero, depth from zero up. */
export const SpeedDepthRanges: Story = {
  args: {
    type: AttitudeType.speedDepth,
    pitch: -14,
    roll: 20,
    speed: -4,
    minSpeed: -10,
    maxSpeed: 30,
    depth: 140,
    minDepth: 0,
    maxDepth: 200,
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
