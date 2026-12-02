import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {ObcPitch, ObcPitchType} from './pitch.js';
import './pitch.js';
import {Priority} from '../types.js';
import {widthDecorator} from '../../storybook-util.js';
import {VesselImage} from '../watch/vessel.js';
import {
  customVesselSidePngSrc,
  sideVessels,
} from '../watch/vessels/storybook-helper.js';

const meta: Meta<typeof ObcPitch> = {
  title: 'Instruments/Pitch',
  tags: ['autodocs', '6.0'],
  component: 'obc-pitch',
  args: {
    hasReadout: false,
    width: 400,
    pitch: 3,
    minAvgPitch: -6,
    maxAvgPitch: 6,
    maxPitchAdvice: 5,
    triggerPitchAdvice: true,
  },
  argTypes: {
    width: {control: {type: 'range', min: 100, max: 1000, step: 1}},
    pitch: {control: {type: 'range', min: -10, max: 10, step: 0.1}},
    vesselImageSide: {
      control: 'select',
      options: sideVessels,
    },
    type: {control: 'select', options: Object.values(ObcPitchType)},
    priority: {control: 'select', options: Object.values(Priority)},
    hasReadout: {control: 'boolean'},
    label: {control: 'text'},
    unit: {control: 'text'},
    fractionDigits: {control: 'number'},
    zoomToFitArc: {control: 'boolean'},
    arcAngle: {control: {type: 'range', min: 5, max: 45, step: 1}},
  },
  decorators: [widthDecorator],
} satisfies Meta<ObcPitch>;

export default meta;
type Story = StoryObj<ObcPitch>;

export const Primary: Story = {
  args: {},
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
    pitch: 6,
    minAvgPitch: -4,
    maxAvgPitch: 8,
    maxPitchAdvice: 10,
  },
};

export const WithReadout: Story = {
  args: {
    hasReadout: true,
  },
};

export const DualScale: Story = {
  args: {
    type: ObcPitchType.dualScale,
    hasReadout: true,
  },
};

export const Enhanced: Story = {
  args: {
    priority: Priority.enhanced,
  },
};

export const WithCustomVesselImage: Story = {
  args: {
    vesselImageSideSrc: customVesselSidePngSrc,
  },
};

export const WithCustomVesselImageZoomedIn: Story = {
  args: {
    vesselImageSideSrc: customVesselSidePngSrc,
    zoomToFitArc: true,
  },
};

/**
 * The fish cage seen from the side, the way Figma 47546:222683 shows it on the
 * pitch instrument.
 */
export const FishCage: Story = {
  args: {
    vesselImageSide: VesselImage.fishCageSide,
    type: ObcPitchType.dualScale,
    priority: Priority.enhanced,
  },
};
