import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {ObcRoll, ObcRollType} from './roll.js';
import './roll.js';
import {Priority} from '../types.js';
import {widthDecorator} from '../../storybook-util.js';
import {VesselImage} from '../watch/vessel.js';
import {foreVessels} from '../watch/vessels/storybook-helper.js';

const meta: Meta<typeof ObcRoll> = {
  title: 'Instruments/Roll',
  tags: ['autodocs', '6.0'],
  component: 'obc-roll',
  args: {
    hasReadout: false,
    width: 400,
    roll: -10,
    minAvgRoll: -10,
    maxAvgRoll: 10,
    maxRollAdvice: 15,
    triggerRollAdvice: false,
    scaleForeImage: 1,
  },
  argTypes: {
    width: {control: {type: 'range', min: 100, max: 1000, step: 1}},
    roll: {control: {type: 'range', min: -10, max: 10, step: 0.1}},
    scaleForeImage: {control: {type: 'range', min: 0, max: 2, step: 0.01}},
    vesselImageFore: {
      control: 'select',
      options: [...foreVessels, VesselImage.fishCageTop],
    },
    type: {control: 'select', options: Object.values(ObcRollType)},
    priority: {control: 'select', options: Object.values(Priority)},
    hasReadout: {control: 'boolean'},
    label: {control: 'text'},
    unit: {control: 'text'},
    fractionDigits: {control: 'number'},
    zoomToFitArc: {control: 'boolean'},
    arcAngle: {control: {type: 'range', min: 5, max: 45, step: 1}},
  },
  decorators: [widthDecorator],
} satisfies Meta<ObcRoll>;

export default meta;
type Story = StoryObj<ObcRoll>;

export const Primary: Story = {
  args: {},
};

export const Rov: Story = {
  args: {
    vesselImageFore: VesselImage.rovFront,
  },
};

export const ZoomedIn: Story = {
  args: {
    zoomToFitArc: true,
  },
};

export const ZoomedInNarrow: Story = {
  args: {
    zoomToFitArc: true,
    arcAngle: 15,
    roll: 6,
    minAvgRoll: -4,
    maxAvgRoll: 8,
    maxRollAdvice: 10,
  },
};

export const WithReadout: Story = {
  args: {
    hasReadout: true,
  },
};

export const DualScale: Story = {
  args: {
    type: ObcRollType.dualScale,
    hasReadout: true,
  },
};

export const Enhanced: Story = {
  args: {
    priority: Priority.enhanced,
  },
};

/**
 * The fish cage seen from above, the way Figma 47546:222683 shows it on the
 * roll instrument.
 */
export const FishCage: Story = {
  args: {
    vesselImageFore: VesselImage.fishCageTop,
    type: ObcRollType.dualScale,
    priority: Priority.enhanced,
  },
};
