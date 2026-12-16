import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {
  ObcAlertButtonColor,
  ObcAlertButtonExperimental,
  ObcAlertButtonType,
} from './alert-button-experimental.js';
import {FlashingSpeed} from '../../types.js';
import './alert-button-experimental.js';
import {widthDecorator} from '../../storybook-util.js';

const meta: Meta<typeof ObcAlertButtonExperimental> = {
  title: 'Application Components/Alerts/Alert Button Experimental',
  tags: ['autodocs', '6.0', 'experimental'],
  component: 'obc-alert-button-experimental',
  args: {
    counter: true,
    width: 72,
  },
  argTypes: {
    nAlerts: {control: {type: 'number', min: 0, max: 99}},
    color: {
      options: Object.values(ObcAlertButtonColor),
      control: {type: 'select'},
    },
    flashingSpeed: {
      options: [
        FlashingSpeed.Fast,
        FlashingSpeed.Slow,
        FlashingSpeed.VerySlow,
        FlashingSpeed.Fixed,
      ],
      control: {type: 'select'},
    },
    type: {
      options: Object.values(ObcAlertButtonType),
      control: {type: 'select'},
    },
    width: {control: {type: 'range', min: 64, max: 1028, step: 1}},
  },
  decorators: [widthDecorator],
} satisfies Meta<ObcAlertButtonExperimental>;

export default meta;
type Story = StoryObj<ObcAlertButtonExperimental>;

export const Idle: Story = {
  args: {
    type: ObcAlertButtonType.Normal,
    nAlerts: 0,
  },
};

export const FlatAlarm: Story = {
  args: {
    color: ObcAlertButtonColor.Alarm,
    type: ObcAlertButtonType.Flat,
    counter: false,
    nAlerts: 3,
  },
};

export const NormalAlarm: Story = {
  args: {
    color: ObcAlertButtonColor.Alarm,
    type: ObcAlertButtonType.Normal,
    nAlerts: 3,
  },
};

export const NormalAlarmFlashingFast: Story = {
  args: {
    color: ObcAlertButtonColor.Alarm,
    type: ObcAlertButtonType.Normal,
    flashingSpeed: FlashingSpeed.Fast,
    nAlerts: 3,
  },
};

export const EnhancedAlarm: Story = {
  args: {
    color: ObcAlertButtonColor.Alarm,
    type: ObcAlertButtonType.Enhanced,
    nAlerts: 3,
  },
};

export const EnhancedWarning: Story = {
  args: {
    color: ObcAlertButtonColor.Warning,
    type: ObcAlertButtonType.Enhanced,
    nAlerts: 3,
  },
};

export const EnhancedCaution: Story = {
  args: {
    color: ObcAlertButtonColor.Caution,
    type: ObcAlertButtonType.Enhanced,
    nAlerts: 3,
  },
};

export const EnhancedCritical: Story = {
  args: {
    color: ObcAlertButtonColor.Critical,
    type: ObcAlertButtonType.Enhanced,
    nAlerts: 3,
  },
};

export const EnhancedDiagnostic: Story = {
  args: {
    color: ObcAlertButtonColor.Diagnostic,
    type: ObcAlertButtonType.Enhanced,
    nAlerts: 3,
  },
};

export const NormalWarningSilence: Story = {
  args: {
    color: ObcAlertButtonColor.Warning,
    type: ObcAlertButtonType.Normal,
    flashingSpeed: FlashingSpeed.Slow,
    nAlerts: 3,
    showSilenceButton: true,
    width: 128,
  },
};

export const NormalAlarmSilenceLarge: Story = {
  args: {
    color: ObcAlertButtonColor.Alarm,
    type: ObcAlertButtonType.Normal,
    nAlerts: 3,
    showSilenceButton: true,
    large: true,
    width: 128,
  },
};

export const DynamicSizingToFlat: Story = {
  args: {
    color: ObcAlertButtonColor.Alarm,
    type: ObcAlertButtonType.Normal,
    flashingSpeed: FlashingSpeed.Fast,
    nAlerts: 3,
    flatMaxBreakpointPx: 600,
    silenceButtonMinBreakpointPx: 600,
    showSilenceButton: true,
    width: 112,
  },
  tags: ['skip-test'],
};
