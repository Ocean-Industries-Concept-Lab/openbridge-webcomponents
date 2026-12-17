import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {html} from 'lit';
import {
  AlertPaletteColor,
  ObcAlertCounterGlyph,
  ObcAlertGlobalCounterExperimental,
  type ObcAlertCounterEntry,
} from './alert-global-counter-experimental.js';
import './alert-global-counter-experimental.js';
import '../../icons/icon-timer-2.js';
import {
  IEC_62923_ALARM_GLYPHS,
  IEC_62923_WARNING_GLYPHS,
} from '../../alert-system/iec-62923-alert-glyphs.js';

const meta: Meta<typeof ObcAlertGlobalCounterExperimental> = {
  title: 'Application Components/Alerts/Alert Global Counter Experimental',
  tags: ['autodocs', '6.1', 'experimental'],
  component: 'obc-alert-global-counter-experimental',
  args: {
    nAlerts: 12,
    showSilenceButton: false,
  },
  argTypes: {
    nAlerts: {control: {type: 'number', min: 0, max: 99}},
    entries: {control: {type: 'object'}},
  },
  render: (args) =>
    html`<div style="width: max-content">
      <obc-alert-global-counter-experimental
        .entries=${args.entries}
        .nAlerts=${args.nAlerts}
        ?large=${args.large}
        ?showSilenceButton=${args.showSilenceButton}
        ?silenceButtonDisabled=${args.silenceButtonDisabled}
        .silenceButtonMinBreakpointPx=${args.silenceButtonMinBreakpointPx ?? 0}
      ></obc-alert-global-counter-experimental>
    </div>`,
} satisfies Meta<ObcAlertGlobalCounterExperimental>;

export default meta;
type Story = StoryObj<ObcAlertGlobalCounterExperimental>;

const badgeEntries: ObcAlertCounterEntry[] = [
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
];

const shapeEntries: ObcAlertCounterEntry[] = [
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
  {count: 5, label: 'Shelved', glyph: html`<obi-timer-2></obi-timer-2>`},
];

const unacknowledgedEntries: ObcAlertCounterEntry[] = [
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
  {count: 5, label: 'Shelved', glyph: html`<obi-timer-2></obi-timer-2>`},
];

export const Badges: Story = {
  args: {entries: badgeEntries},
};

export const BadgesSilence: Story = {
  args: {entries: badgeEntries, showSilenceButton: true},
};

export const Shapes: Story = {
  args: {entries: shapeEntries},
};

export const ShapesSilence: Story = {
  args: {entries: shapeEntries, showSilenceButton: true},
};

export const StandardGlyphs: Story = {
  args: {entries: unacknowledgedEntries},
};

export const StandardGlyphsSilence: Story = {
  args: {entries: unacknowledgedEntries, showSilenceButton: true},
};

export const BadgesSilenceLarge: Story = {
  args: {
    entries: badgeEntries,
    showSilenceButton: true,
    large: true,
  },
};

export const NoAlerts: Story = {
  args: {
    entries: badgeEntries.map((entry) => ({...entry, count: 0})),
    nAlerts: 0,
  },
};
