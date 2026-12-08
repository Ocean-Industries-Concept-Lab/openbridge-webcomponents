import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {ObcAlertIcon} from './alert-icon.js';
import './alert-icon.js';
import {html} from 'lit';
import {AlertType, FlashingSpeed} from '../../types.js';

const meta: Meta<typeof ObcAlertIcon> = {
  title: 'Application Components/Alerts/Alert Icon',
  tags: ['autodocs', '6.0'],
  component: 'obc-alert-icon',
  args: {
    type: AlertType.Alarm,
    acknowledged: false,
    active: true,
    outline: false,
    flashingSpeed: FlashingSpeed.Default,
  },
  argTypes: {
    flashingSpeed: {
      options: Object.values(FlashingSpeed),
      control: {type: 'select'},
    },
    type: {
      control: {type: 'select', options: Object.values(AlertType)},
    },
    acknowledged: {
      control: {type: 'boolean'},
    },
    active: {
      control: {type: 'boolean'},
    },
  },
  render: (args) =>
    html` <div style="width:64px;height:64px">
      <obc-alert-icon
        .type=${args.type}
        .acknowledged=${args.acknowledged}
        .active=${args.active}
        .flashingSpeed=${args.flashingSpeed}
        .outline=${args.outline}
      ></obc-alert-icon>
    </div>`,
} satisfies Meta<ObcAlertIcon>;

export default meta;
type Story = StoryObj<ObcAlertIcon>;

export const AlarmUnacknowledged: Story = {};

export const AlarmRectified: Story = {
  args: {
    type: AlertType.Alarm,
    acknowledged: true,
    active: false,
  },
};

export const AlarmAcknowledged: Story = {
  args: {
    type: AlertType.Alarm,
    acknowledged: true,
    active: true,
  },
};

export const WarningUnacknowledged: Story = {
  args: {
    type: AlertType.Warning,
    acknowledged: false,
    active: true,
  },
};

export const WarningRectified: Story = {
  args: {
    type: AlertType.Warning,
    acknowledged: true,
    active: false,
  },
};

export const WarningAcknowledged: Story = {
  args: {
    type: AlertType.Warning,
    acknowledged: true,
    active: true,
  },
};

export const Caution: Story = {
  args: {
    type: AlertType.Caution,
    acknowledged: false,
    active: true,
  },
};

export const LevelCritical: Story = {
  args: {
    type: AlertType.LevelCritical,
    acknowledged: false,
    active: true,
  },
};

export const LevelHigh: Story = {
  args: {
    type: AlertType.LevelHigh,
    acknowledged: false,
    active: true,
  },
};

export const LevelMedium: Story = {
  args: {
    type: AlertType.LevelMedium,
    acknowledged: false,
    active: true,
  },
};

export const LevelLow: Story = {
  args: {
    type: AlertType.LevelLow,
    acknowledged: false,
    active: true,
  },
};

export const LevelDiagnostic: Story = {
  args: {
    type: AlertType.LevelDiagnostic,
    acknowledged: false,
    active: true,
  },
};

export const AlarmRectifiedNoAck: Story = {
  args: {
    type: AlertType.Alarm,
    acknowledged: false,
    active: false,
  },
};

function renderMatrix(outline: boolean) {
  return html` <div
    style="display:grid;grid-template-columns: auto repeat(8,32px);gap:16px"
  >
    <div></div>
    ${Object.values(AlertType).map(
      (type) =>
        html`<div style="display:flex;flex-direction:column;align-items:center">
          ${type}
        </div>`
    )}
    ${renderRow('Active', {
      acknowledged: false,
      active: true,
      silenced: false,
      outline,
    })}
    ${renderRow('Acknowledged', {
      acknowledged: true,
      active: true,
      silenced: false,
      outline,
    })}
    ${renderRow('Silenced', {
      acknowledged: false,
      active: true,
      silenced: true,
      outline,
    })}
    ${renderRow('Rectified acknowledged', {
      acknowledged: true,
      active: false,
      silenced: false,
      outline,
    })}
    ${renderRow('Rectified unacknowledged', {
      acknowledged: false,
      active: false,
      silenced: false,
      outline,
    })}
  </div>`;
}

export const ApiMatrix: Story = {
  render: () => renderMatrix(false),
};

export const ApiMatrixOutline: Story = {
  render: () => renderMatrix(true),
};

function renderRow(
  label: string,
  options: {
    acknowledged: boolean;
    active: boolean;
    silenced: boolean;
    outline: boolean;
  }
) {
  return html`
    <div style="display:flex;flex-direction:column;align-items:center">${label}</div>
    ${Object.values(AlertType).map(
      (type) => html`
        <obc-alert-icon
          style="height:24px"
          .type=${type}
          .acknowledged=${options.acknowledged}
          .active=${options.active}
          .silenced=${options.silenced}
          .outline=${options.outline}
        ></obc-alert-icon>
      `
    )}
  </div>`;
}
