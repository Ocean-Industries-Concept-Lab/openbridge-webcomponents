import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {html} from 'lit';
import {ObcCheckboxList} from './checkbox-list.js';
import './checkbox-list.js';
import '../checkbox-item/checkbox-item.js';
import {
  ObcCheckboxItemHoverStyle,
  type ObcCheckboxItem,
  type ObcCheckboxItemExpandToggleEvent,
} from '../checkbox-item/checkbox-item.js';
import {CheckboxStatus} from '../checkbox/checkbox.js';
import type {AlertBadgeCounts} from '../../types.js';

const meta = {
  title: 'UI Components/Selection Controls and Switches/Checkbox List',
  tags: ['autodocs', '6.1', 'beta'],
  component: 'obc-checkbox-list',
  parameters: {
    layout: 'centered',
    actions: {
      handles: ['change', 'expand-toggle'],
    },
  },
  argTypes: {
    hoverStyle: {
      name: 'Hover style',
      options: Object.values(ObcCheckboxItemHoverStyle),
      control: {type: 'select'},
    },
  },
  args: {
    hoverStyle: ObcCheckboxItemHoverStyle.touchTarget,
  },
} satisfies Meta<ObcCheckboxList>;

export default meta;
type Story = StoryObj<ObcCheckboxList>;

const regularRows = html`
  <obc-checkbox-item label="Label"></obc-checkbox-item>
  <obc-checkbox-item
    label="Label"
    status=${CheckboxStatus.checked}
  ></obc-checkbox-item>
  <obc-checkbox-item
    label="Label"
    status=${CheckboxStatus.checked}
  ></obc-checkbox-item>
  <obc-checkbox-item label="Label"></obc-checkbox-item>
`;

const nestedRows = html`
  <obc-checkbox-item
    level="1"
    expandable
    expanded
    label="Label"
    status=${CheckboxStatus.mixed}
  ></obc-checkbox-item>
  <obc-checkbox-item
    level="2"
    label="Label"
    status=${CheckboxStatus.checked}
  ></obc-checkbox-item>
  <obc-checkbox-item level="2" label="Label"></obc-checkbox-item>
  <obc-checkbox-item level="1" expandable label="Label"></obc-checkbox-item>
  <obc-checkbox-item
    level="2"
    label="Hidden until expanded"
  ></obc-checkbox-item>
`;

/** The Figma frame widths: 240px for a regular list, 320px for a nested one. */
const renderRegular: Story['render'] = (args) =>
  html`<obc-checkbox-list style="width:240px" .hoverStyle=${args.hoverStyle}>
    ${regularRows}
  </obc-checkbox-list>`;

const renderNested: Story['render'] = (args) =>
  html`<obc-checkbox-list style="width:320px" .hoverStyle=${args.hoverStyle}>
    ${nestedRows}
  </obc-checkbox-list>`;

export const Regular: Story = {
  render: renderRegular,
};

export const Nested: Story = {
  render: renderNested,
};

export const RegularVisualTarget: Story = {
  args: {hoverStyle: ObcCheckboxItemHoverStyle.visualTarget},
  render: renderRegular,
};

export const NestedVisualTarget: Story = {
  args: {hoverStyle: ObcCheckboxItemHoverStyle.visualTarget},
  render: renderNested,
};

export const WithDescriptions: Story = {
  render: (args) =>
    html`<obc-checkbox-list style="width:320px" .hoverStyle=${args.hoverStyle}>
      <obc-checkbox-item
        level="1"
        expandable
        expanded
        label="Reports"
        description="All report types"
        status=${CheckboxStatus.mixed}
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="2"
        label="Monthly"
        description="Sent on the 1st"
        status=${CheckboxStatus.checked}
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="2"
        label="Quarterly"
        description="Sent every third month"
      ></obc-checkbox-item>
    </obc-checkbox-list>`,
};

/**
 * Each row carries its own `counter` and `alerts`; a parent row is given the
 * totals of the rows beneath it, with `combine`, and hides its badges while expanded.
 */
const parentTotals: Record<string, AlertBadgeCounts> = {
  Sensors: {combine: true, countAlarm: 2, countWarning: 1, countCaution: 3},
  Actuators: {combine: true, countWarning: 2, countCaution: 1},
};

const swapParentAlerts = (event: ObcCheckboxItemExpandToggleEvent) => {
  const row = event.target as ObcCheckboxItem;
  row.alerts = event.detail ? undefined : parentTotals[row.label];
};

/**
 * An alert filter. The list totals nothing, so the story does the consumer's
 * part: a collapsed parent shows the total of its rows, an expanded one none.
 */
export const WithCountersAndAlertBadges: Story = {
  render: (args) =>
    html`<obc-checkbox-list
      style="width:320px"
      .hoverStyle=${args.hoverStyle}
      @expand-toggle=${swapParentAlerts}
    >
      <obc-checkbox-item
        level="1"
        expandable
        expanded
        label="Sensors"
        counter="24"
        status=${CheckboxStatus.mixed}
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="2"
        label="Temperature"
        counter="12"
        .alerts=${{countAlarm: 2, countWarning: 1}}
        status=${CheckboxStatus.checked}
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="2"
        label="Pressure"
        counter="8"
        .alerts=${{countCaution: 3}}
      ></obc-checkbox-item>
      <obc-checkbox-item level="2" label="Flow" counter="4"></obc-checkbox-item>
      <obc-checkbox-item
        level="1"
        expandable
        label="Actuators"
        counter="16"
        .alerts=${parentTotals.Actuators}
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="2"
        label="Valves"
        counter="10"
        .alerts=${{countWarning: 2}}
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="2"
        label="Motors"
        counter="6"
        .alerts=${{countCaution: 1}}
      ></obc-checkbox-item>
    </obc-checkbox-list>`,
};

/** `level` is not capped at 2: each level above 1 adds one more spacer. */
export const DeepNesting: Story = {
  render: (args) =>
    html`<obc-checkbox-list style="width:320px" .hoverStyle=${args.hoverStyle}>
      <obc-checkbox-item
        level="1"
        expandable
        expanded
        label="Documents"
        status=${CheckboxStatus.mixed}
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="2"
        expandable
        expanded
        label="Reports"
        status=${CheckboxStatus.mixed}
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="3"
        label="Monthly"
        status=${CheckboxStatus.checked}
      ></obc-checkbox-item>
      <obc-checkbox-item level="3" label="Quarterly"></obc-checkbox-item>
      <obc-checkbox-item
        level="2"
        expandable
        label="Presentations"
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="3"
        label="Hidden until expanded"
      ></obc-checkbox-item>
      <obc-checkbox-item
        level="1"
        expandable
        label="Images"
      ></obc-checkbox-item>
    </obc-checkbox-list>`,
};
