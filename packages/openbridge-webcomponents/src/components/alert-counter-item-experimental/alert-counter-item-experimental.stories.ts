import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {html} from 'lit';
import {
  AlertPaletteColor,
  ObcAlertCounterGlyph,
  ObcAlertCounterItemExperimental,
} from './alert-counter-item-experimental.js';
import './alert-counter-item-experimental.js';
import '../../icons/icon-timer-2.js';
import {
  IEC_62923_ALARM_GLYPHS,
  IEC_62923_WARNING_GLYPHS,
} from '../../alert-system/iec-62923-alert-glyphs.js';

const meta: Meta<typeof ObcAlertCounterItemExperimental> = {
  title: 'Application Components/Alerts/Alert Counter Item Experimental',
  tags: ['autodocs', '6.1', 'experimental'],
  component: 'obc-alert-counter-item-experimental',
  argTypes: {
    entries: {control: {type: 'object'}},
  },
  render: (args) =>
    html`<obc-alert-counter-item-experimental
      .entries=${args.entries}
    ></obc-alert-counter-item-experimental>`,
} satisfies Meta<ObcAlertCounterItemExperimental>;

export default meta;
type Story = StoryObj<ObcAlertCounterItemExperimental>;

export const Badges: Story = {
  args: {
    entries: [
      {
        count: 2,
        label: 'Alarm',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Alarm,
      },
      {
        count: 4,
        label: 'Warning',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Warning,
      },
      {
        count: 6,
        label: 'Caution',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Caution,
      },
      {
        count: 5,
        label: 'Shelved',
        glyph: html`<obi-timer-2></obi-timer-2>`,
      },
    ],
  },
};

export const Shapes: Story = {
  args: {
    entries: [
      {
        count: 2,
        label: 'Alarm',
        glyph: ObcAlertCounterGlyph.Triangle,
        color: AlertPaletteColor.Alarm,
      },
      {
        count: 4,
        label: 'Warning',
        glyph: ObcAlertCounterGlyph.Circle,
        color: AlertPaletteColor.Warning,
      },
      {
        count: 6,
        label: 'Caution',
        glyph: ObcAlertCounterGlyph.Square,
        color: AlertPaletteColor.Caution,
      },
      {
        count: 5,
        label: 'Shelved',
        glyph: html`<obi-timer-2></obi-timer-2>`,
      },
    ],
  },
};

export const StandardGlyphs: Story = {
  args: {
    entries: [
      {
        count: 3,
        label: 'Unacknowledged alarm',
        glyph: IEC_62923_ALARM_GLYPHS.unacknowledged.frame,
      },
      {
        count: 4,
        label: 'Silenced alarm',
        glyph: IEC_62923_ALARM_GLYPHS.silenced.frame,
      },
      {
        count: 5,
        label: 'Silenced warning',
        glyph: IEC_62923_WARNING_GLYPHS.silenced.frame,
      },
      {
        count: 5,
        label: 'Shelved',
        glyph: html`<obi-timer-2></obi-timer-2>`,
      },
    ],
  },
};

export const EveryColorAndShape: Story = {
  args: {
    entries: [
      {
        count: 1,
        label: 'Critical',
        glyph: ObcAlertCounterGlyph.Hexagon,
        color: AlertPaletteColor.Critical,
      },
      {
        count: 2,
        label: 'Critical',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Critical,
      },
      {
        count: 3,
        label: 'High',
        glyph: ObcAlertCounterGlyph.Triangle,
        color: AlertPaletteColor.Warning,
      },
      {
        count: 4,
        label: 'Diagnostic',
        glyph: ObcAlertCounterGlyph.Asterisk,
        color: AlertPaletteColor.Diagnostic,
      },
      {
        count: 5,
        label: 'Diagnostic',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Diagnostic,
      },
      {
        count: 6,
        label: 'Other',
        glyph: ObcAlertCounterGlyph.Square,
      },
      {
        count: 7,
        label: 'Other',
        glyph: ObcAlertCounterGlyph.Badge,
      },
    ],
  },
};

export const ZeroCounts: Story = {
  args: {
    entries: [
      {
        count: 0,
        label: 'Alarm',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Alarm,
      },
      {
        count: 0,
        label: 'Warning',
        glyph: ObcAlertCounterGlyph.Circle,
        color: AlertPaletteColor.Warning,
      },
      {
        count: 0,
        label: 'Shelved',
        glyph: html`<obi-timer-2></obi-timer-2>`,
      },
    ],
  },
};
