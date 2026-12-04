import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {html} from 'lit';
import {CheckboxStatus} from '../checkbox/checkbox.js';
import {
  ObcCheckboxItem,
  ObcCheckboxItemHoverStyle,
  ObcCheckboxItemState,
} from './checkbox-item.js';
import './checkbox-item.js';
import type {AlertBadgeCounts} from '../../types.js';

const statusVariants = [
  CheckboxStatus.unchecked,
  CheckboxStatus.checked,
  CheckboxStatus.mixed,
] as const;

type RowOptions = {
  hoverStyle: ObcCheckboxItemHoverStyle;
  label: string;
  description: string;
  counter: string;
  alerts?: AlertBadgeCounts;
  level: number;
  expandable: boolean;
  expanded: boolean;
};

const renderStatusGroup = (
  opts: RowOptions & {state: ObcCheckboxItemState; disabled: boolean}
) => html`
  <div style="display:flex; justify-content:flex-start; width:100%;">
    <div style="display:flex; align-items:center; gap:24px; min-height:96px;">
      ${statusVariants.map(
        (status) =>
          html`<obc-checkbox-item
            .status=${status}
            .state=${opts.state}
            .hoverStyle=${opts.hoverStyle}
            .disabled=${opts.disabled}
            .label=${opts.label}
            .description=${opts.description}
            .counter=${opts.counter}
            .alerts=${opts.alerts}
            .level=${opts.level}
            .expandable=${opts.expandable}
            .expanded=${opts.expanded}
          ></obc-checkbox-item>`
      )}
    </div>
  </div>
`;

const renderStateRow = (
  title: string,
  opts: RowOptions & {state: ObcCheckboxItemState}
) => html`
  <div style="display:flex; flex-direction:column; gap:8px; width:100%;">
    <div style="font-weight:600;">${title}</div>
    ${renderStatusGroup({
      ...opts,
      disabled: false,
    })}
  </div>
`;

const renderVariantRows = (opts: RowOptions) => html`
  <div style="display:flex; flex-direction:column; gap:20px; width:100%;">
    ${renderStateRow('Enabled', {
      ...opts,
      state: ObcCheckboxItemState.enabled,
    })}
    ${renderStateRow('Disabled', {
      ...opts,
      state: ObcCheckboxItemState.disabled,
    })}
  </div>
`;

const meta = {
  title: 'UI Components/Selection Controls and Switches/Checkbox Item',
  tags: ['6.0'],
  component: 'obc-checkbox-item',
  parameters: {
    layout: 'centered',
    actions: {
      handles: ['change', 'expand-toggle'],
    },
  },
  render: (args, context) => {
    const checkboxItem = html`<obc-checkbox-item
      .status=${args.status}
      .state=${args.state}
      .disabled=${args.disabled}
      .hoverStyle=${args.hoverStyle}
      .label=${args.label}
      .description=${args.description}
      .counter=${args.counter}
      .alerts=${args.alerts}
      .level=${args.level}
      .expandable=${args.expandable}
      .expanded=${args.expanded}
    ></obc-checkbox-item>`;

    if (context.viewMode === 'docs') {
      return html`<div
        style="display:flex; justify-content:flex-start; width:100%;"
      >
        ${checkboxItem}
      </div>`;
    }

    return html`<div
      style="display:flex; align-items:center; justify-content:center; width:100%; min-height:100vh;"
    >
      <obc-checkbox-item
        style="width:fit-content;"
        .status=${args.status}
        .state=${args.state}
        .disabled=${args.disabled}
        .hoverStyle=${args.hoverStyle}
        .label=${args.label}
        .description=${args.description}
        .counter=${args.counter}
        .alerts=${args.alerts}
        .level=${args.level}
        .expandable=${args.expandable}
        .expanded=${args.expanded}
      ></obc-checkbox-item>
    </div>`;
  },
  argTypes: {
    status: {
      name: 'Status',
      options: [
        CheckboxStatus.unchecked,
        CheckboxStatus.checked,
        CheckboxStatus.mixed,
      ],
      control: {type: 'select'},
    },
    state: {
      name: 'State',
      options: Object.values(ObcCheckboxItemState),
      control: {type: 'select'},
    },
    hoverStyle: {
      name: 'Hover style',
      options: Object.values(ObcCheckboxItemHoverStyle),
      control: {type: 'select'},
    },
    label: {
      name: 'Label',
      control: {type: 'text'},
    },
    description: {
      name: 'Description',
      control: {type: 'text'},
    },
    counter: {
      name: 'Counter',
      control: {type: 'text'},
    },
    alerts: {
      name: 'Alerts',
      control: {type: 'object'},
    },
    level: {
      name: 'Level',
      control: {type: 'number', min: 0, max: 4, step: 1},
    },
    expandable: {
      name: 'Expandable',
      control: {type: 'boolean'},
    },
    expanded: {
      name: 'Expanded',
      control: {type: 'boolean'},
      if: {arg: 'expandable', truthy: true},
    },
  },
} satisfies Meta<ObcCheckboxItem>;

export default meta;
type Story = StoryObj<ObcCheckboxItem>;

const defaultArgs = {
  status: CheckboxStatus.unchecked,
  state: ObcCheckboxItemState.enabled,
  hoverStyle: ObcCheckboxItemHoverStyle.touchTarget,
  label: 'Label',
  description: '',
  counter: '',
  alerts: undefined,
  disabled: false,
  level: 0,
  expandable: false,
  expanded: false,
};

export const Playground: Story = {
  args: defaultArgs,
};

export const Nested: Story = {
  args: {...defaultArgs, level: 1},
  render: (args) => renderVariantRows(args),
};

export const Expandable: Story = {
  args: {...defaultArgs, level: 1, expandable: true},
  render: (args) => html`
    <div style="display:flex; flex-direction:column; gap:20px; width:100%;">
      ${renderStateRow('Collapsed', {
        ...args,
        state: ObcCheckboxItemState.enabled,
        expandable: true,
        expanded: false,
      })}
      ${renderStateRow('Expanded', {
        ...args,
        state: ObcCheckboxItemState.enabled,
        expandable: true,
        expanded: true,
      })}
    </div>
  `,
};

export const Level2: Story = {
  args: {...defaultArgs, level: 2},
  render: (args) => renderVariantRows(args),
};

export const WithDescription: Story = {
  args: {...defaultArgs, description: 'Description'},
  render: (args) => renderVariantRows(args),
};

/** Figma's `has Alert badge` and `has Counter` together: the badge first, then the counter. */
export const WithCounterAndAlertBadge: Story = {
  args: {...defaultArgs, counter: '123', alerts: {countAlarm: 9}},
  render: (args) => renderVariantRows(args),
};

const alertRows: {title: string; options: Partial<RowOptions>}[] = [
  {title: 'Counter only', options: {counter: '123'}},
  {
    title: 'One badge per severity, most severe first',
    options: {alerts: {countCaution: 3, countAlarm: 2, countWarning: 1}},
  },
  {
    title: 'Combined: the total, in the most severe colour',
    options: {
      alerts: {combine: true, countCaution: 3, countAlarm: 2, countWarning: 1},
    },
  },
  {
    title: 'Collapsed parent: the total of the rows beneath it',
    options: {
      level: 1,
      expandable: true,
      expanded: false,
      counter: '123',
      alerts: {combine: true, countAlarm: 2},
    },
  },
  {
    title: 'Long label: it shortens, the badges and the counter stay whole',
    options: {
      label: 'A label too long for the width of its row',
      counter: '1 234',
      alerts: {countAlarm: 12, countWarning: 3},
    },
  },
];

export const AlertBadges: Story = {
  args: defaultArgs,
  render: (args) => html`
    <div style="display:flex; flex-direction:column; gap:20px; width:100%;">
      ${alertRows.map(
        ({title, options}) => html`
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div style="font-weight:600;">${title}</div>
            <obc-checkbox-item
              style="width:320px;"
              .label=${options.label ?? args.label}
              .hoverStyle=${args.hoverStyle}
              .counter=${options.counter ?? ''}
              .alerts=${options.alerts}
              .level=${options.level ?? 0}
              .expandable=${options.expandable ?? false}
              .expanded=${options.expanded ?? false}
            ></obc-checkbox-item>
          </div>
        `
      )}
    </div>
  `,
};
