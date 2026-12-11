import type {Meta, StoryObj} from '@storybook/web-components-vite';
import {
  ObcAutomationTank,
  TankChartMode,
  TankOrientation,
  TankPositioning,
  TankTrend,
  TankType,
} from './automation-tank.js';
import './automation-tank.js';
import '../../navigation-instruments/readout-list/readout-list.js';
import '../../navigation-instruments/readout-list-item/readout-list-item.js';
import {html, nothing} from 'lit';
import '../../icons/icon-tank.js';
import '../../icons/icon-timer.js';
import {crossDecorator} from '../../storybook-util.js';
import {AdviceType} from '../../navigation-instruments/watch/advice.js';
import type {LinearAdvice} from '../../building-blocks/instrument-linear/advice.js';
import {
  ObcAlertFrameMode,
  ObcAlertFrameStatus,
  ObcAlertFrameThickness,
  ObcAlertFrameType,
} from '../../components/alert-frame/alert-frame.js';
import {argTypesAlertFrame} from '../../components/alert-frame/alert-frame-storybook-helpers.js';
import {Priority} from '../../navigation-instruments/types.js';
import {
  AutomationButtonBadgeAlert,
  AutomationButtonBadgeCommandLocked,
  AutomationButtonBadgeControl,
  AutomationButtonBadgeInterlock,
} from '../automation-button/abstract-automation-button.js';
import {clamp} from '../../svghelpers/math.js';

type StoryArgs = ObcAutomationTank;

// Sample time-series for the graph chart modes — values on the same scale
// as the default `max` (10_000), oscillating around the current value.
const SAMPLE_DATA = [
  {label: '00', value: 5200},
  {label: '01', value: 5600},
  {label: '02', value: 6100},
  {label: '03', value: 6800},
  {label: '04', value: 7400},
  {label: '05', value: 7900},
  {label: '06', value: 8200},
  {label: '07', value: 8600},
  {label: '08', value: 8400},
  {label: '09', value: 8100},
  {label: '10', value: 8500},
  {label: '11', value: 8900},
  {label: '12', value: 9200},
  {label: '13', value: 9000},
  {label: '14', value: 8700},
  {label: '15', value: 9000},
];

// Sample advice overlays for the graph chart modes — values use the same
// scale as the tank's `max` (10_000). Defines a low-range caution band and a
// high-range advice band so consumers can see both types at once.
const SAMPLE_ADVICE: LinearAdvice[] = [
  {min: 2500, max: 4500, type: AdviceType.caution, hinted: true},
  {min: 7500, max: 9000, type: AdviceType.advice, hinted: false},
];

// Canonical rich-detail content for the tank: an `<obc-readout-list>` of
// `<obc-readout-list-item>` rows slotted into `slot="rich"`. The list owns the
// cross-row column alignment and cap-height typography, replacing the tank's
// former hand-rolled `.rich` grid.
const renderRichReadout = () => html`
  <obc-readout-list slot="rich">
    <obc-readout-list-item
      .label=${'Temperature'}
      .value=${45}
      .hasDegree=${true}
      .unit=${'C'}
    ></obc-readout-list-item>
    <obc-readout-list-item
      .label=${'Pressure'}
      .value=${45}
      .unit=${'Pa'}
    ></obc-readout-list-item>
    <obc-readout-list-item
      .label=${'Flow speed'}
      .value=${45}
      .unit=${'m/s'}
    ></obc-readout-list-item>
  </obc-readout-list>
`;

// `slotted` is the light-DOM content (the rich readout rows, an alert label);
// defaults to `nothing` so most stories slot none. Kept as a separate helper
// (not the meta `render`) because Storybook calls `render(args, context)`
// with a second argument — `renderTank` below wraps it so that extra arg
// can't leak in as slotted content.
const renderTankEl = (args: StoryArgs, slotted: unknown = nothing) => html`
  <obc-automation-tank
    .value=${args.value}
    .max=${args.max}
    .trend=${args.trend}
    .tag=${args.tag}
    .type=${args.type}
    .orientation=${args.orientation}
    .compact=${args.compact}
    .static=${args.static}
    ?activated=${args.activated}
    .clickable=${args.clickable}
    .positioning=${args.positioning}
    .chartMode=${args.chartMode}
    .chartData=${args.chartData}
    .advice=${args.advice}
    .hasAdvice=${args.hasAdvice}
    .hasGraphIcon=${args.hasGraphIcon}
    .showTrendSymbol=${args.showTrendSymbol}
    .percentFractionDigits=${args.percentFractionDigits}
    ?alert=${args.alert}
    .alertFrameType=${args.alertFrameType}
    .alertFrameThickness=${args.alertFrameThickness}
    .alertFrameStatus=${args.alertFrameStatus}
    .alertFrameMode=${args.alertFrameMode}
    .showAlertCategoryIcon=${args.showAlertCategoryIcon}
    .showAlertIcon=${args.showAlertIcon}
    .badgeControl=${args.badgeControl}
    .badgeAlert=${args.badgeAlert}
    .badgeInterlock=${args.badgeInterlock}
    .badgeCommandLocked=${args.badgeCommandLocked}
    .badgeSymbolOverride=${args.badgeSymbolOverride}
    .setpoint=${args.setpoint}
    .newSetpoint=${args.newSetpoint}
    .touching=${args.touching}
    .priority=${args.priority}
  >
    ${slotted}
  </obc-automation-tank>
`;

const renderTank = (args: StoryArgs) => renderTankEl(args);

const meta: Meta<StoryArgs> = {
  title: 'Automation/Tanks/Tank',
  tags: ['autodocs', '6.0', 'beta'],
  component: 'obc-automation-tank',
  args: {
    value: 9_000,
    max: 10_000,
    trend: TankTrend.fastFalling,
    tag: '#0000',
    type: TankType.generic,
    orientation: TankOrientation.vertical,
    compact: false,
    static: false,
    activated: false,
    clickable: true,
    positioning: TankPositioning.point,
    chartMode: TankChartMode.bar,
    chartData: SAMPLE_DATA,
    advice: [],
    hasAdvice: false,
    hasGraphIcon: false,
    showTrendSymbol: true,
    percentFractionDigits: 0,
    alert: false,
    alertFrameType: ObcAlertFrameType.SmallSideFlip,
    alertFrameThickness: ObcAlertFrameThickness.Small,
    alertFrameStatus: ObcAlertFrameStatus.Alarm,
    alertFrameMode: ObcAlertFrameMode.ackedActive,
    showAlertCategoryIcon: true,
    showAlertIcon: false,
    badgeControl: AutomationButtonBadgeControl.None,
    badgeAlert: AutomationButtonBadgeAlert.None,
    badgeInterlock: AutomationButtonBadgeInterlock.None,
    badgeCommandLocked: AutomationButtonBadgeCommandLocked.None,
    setpoint: undefined,
    newSetpoint: undefined,
    touching: false,
    priority: Priority.regular,
  },
  argTypes: {
    trend: {
      options: Object.values(TankTrend),
      control: {type: 'radio'},
    },
    type: {
      options: Object.values(TankType),
      control: {type: 'radio'},
    },
    orientation: {
      options: Object.values(TankOrientation),
      control: {type: 'radio'},
    },
    chartMode: {
      options: Object.values(TankChartMode),
      control: {type: 'radio'},
    },
    positioning: {
      options: Object.values(TankPositioning),
      control: {type: 'radio'},
      description:
        'Host positioning model. `point` (default) gives the host fixed default dimensions and a P&ID top-center anchor. `button` makes the host fill its parent container (100% × 100%) with no anchor offset — use this when embedding the tank inside a sized layout slot.',
    },
    value: {
      control: {type: 'range', min: 0, max: 10_000},
    },
    compact: {
      control: {type: 'boolean'},
    },
    static: {
      control: {type: 'boolean'},
    },
    activated: {
      control: {type: 'boolean'},
      description:
        'Enables the activated background color, used to indicate that the tank is activated/selected. Requires `clickable` — a non-clickable tank only paints the resting enabled state.',
    },
    clickable: {
      control: {type: 'boolean'},
      description:
        'Whether the tank is interactive. Default `true`. Set to `false` for a display-only tank that still shows live data: the resting appearance, chart, badges, readout, tag and alert frame are unchanged, but hover / pressed / focus states are removed and the tank leaves the tab order. Unlike `static`, the chart keeps rendering.',
    },
    hasAdvice: {
      control: {type: 'boolean'},
    },
    hasGraphIcon: {
      control: {type: 'boolean'},
      description:
        'Overlay a 32×32 decorative `<obi-tank>` centered on the chart cell. Scales with the ambient `obc-component-size-*` class (32 → 40 → 48 → 56). Works in all `chartMode` variants and both orientations.',
    },
    showTrendSymbol: {
      control: {type: 'boolean'},
      description:
        'Show the trend chevron / off icon next to the percent readout. Default `true`. Set to `false` to hide the trend indicator in both compact/static and non-compact layouts.',
    },
    percentFractionDigits: {
      control: {type: 'number', min: 0, max: 4, step: 1},
      description:
        'Number of fraction digits used to format the percent readout in the non-compact layout. Default `0` (integer percent). The compact / static layout always renders integer percent. Volume readouts (`value` / `max`) are formatted by the consumer through the `current-value` / `max-value` slots (see the `WithFractionDigits` story).',
    },
    advice: {
      control: {type: 'object'},
      description:
        'Advice overlay bands. `min`/`max` are in the same units as `max`. Toggle visibility with `hasAdvice`. Works in all three `chartMode` variants — `bar` overlays advice pills on the static bar, `graph` and `graph-and-bar` forward them to the embedded `obc-gauge-trend`.',
    },
    badgeControl: {
      options: Object.values(AutomationButtonBadgeControl),
      control: {type: 'select'},
    },
    badgeAlert: {
      options: Object.values(AutomationButtonBadgeAlert),
      control: {type: 'select'},
    },
    badgeInterlock: {
      options: Object.values(AutomationButtonBadgeInterlock),
      control: {type: 'select'},
    },
    badgeCommandLocked: {
      options: Object.values(AutomationButtonBadgeCommandLocked),
      control: {type: 'select'},
    },
    badgeSymbolOverride: {
      control: {type: 'object'},
    },
    setpoint: {
      control: {type: 'number', min: 0, max: 10_000},
      description:
        'Target setpoint on the `value` / `max` scale. Renders a setpoint marker on the bar (`bar` mode) or on the side bar of the embedded `obc-gauge-trend` (`graph-and-bar` mode). `undefined` hides the marker.',
    },
    newSetpoint: {
      control: {type: 'number', min: 0, max: 10_000},
      description:
        'Adjustment preview for the 2-step setpoint interface. When defined, the original marker dims and a focus-state preview marker is shown.',
    },
    touching: {
      control: {type: 'boolean'},
      description:
        'User is physically interacting with the setpoint control — renders the marker in focus state and suppresses at-setpoint detection.',
    },
    priority: {
      options: Object.values(Priority),
      control: {type: 'select'},
    },
    alert: {control: {type: 'boolean'}},
    ...argTypesAlertFrame,
    showAlertCategoryIcon: {control: {type: 'boolean'}},
    showAlertIcon: {control: {type: 'boolean'}},
  },
  decorators: [crossDecorator],
  render: renderTank,
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<StoryArgs>;

export const Generic: Story = {
  args: {type: TankType.generic},
};

export const AtmosphericWithBadges: Story = {
  args: {
    type: TankType.atmospheric,
    badgeControl: AutomationButtonBadgeControl.Auto,
    badgeAlert: AutomationButtonBadgeAlert.Silence,
    badgeInterlock: AutomationButtonBadgeInterlock.Interlock,
    badgeCommandLocked: AutomationButtonBadgeCommandLocked.CommandLocked,
  },
};

export const AtmosphericWithBadgeLetters: Story = {
  args: {
    type: TankType.atmospheric,
    badgeControl: AutomationButtonBadgeControl.Auto,
    badgeAlert: AutomationButtonBadgeAlert.Silence,
    badgeInterlock: AutomationButtonBadgeInterlock.Simulation,
    badgeCommandLocked: AutomationButtonBadgeCommandLocked.Simulation,
    badgeSymbolOverride: {commandLocked: {simulation: 's'}},
  },
};

export const Pressurized: Story = {
  args: {type: TankType.pressurized},
};

export const Battery: Story = {
  args: {type: TankType.battery},
};

/**
 * Activated tank — the `activated` background color is painted on the halo
 * surround to indicate the tank is activated/selected. Mirrors the
 * `activated` state of `obc-automation-button`.
 */
export const Activated: Story = {
  args: {
    type: TankType.atmospheric,
    activated: true,
  },
};

/**
 * Compact activated tank — the activated background color also applies in the
 * compact layout, where the halo wraps the badges, tank-frame, readout and
 * tag cells.
 */
export const CompactActivated: Story = {
  args: {
    compact: true,
    type: TankType.atmospheric,
    activated: true,
  },
};

/**
 * Display-only tank — `.clickable=${false}`. `clickable` is property-only
 * (`attribute: false`), so it has to be set as a property; a
 * `clickable="false"` attribute in plain HTML is not observed. The root
 * renders as a `<div>`
 * instead of a `<button>`, so there is no hover, pressed or focus-visible
 * state and the tank is out of the tab order. Everything else is untouched:
 * the resting surface keeps the same colors and the same 1px border box (the
 * flat mixin's `noClick` variant paints the enabled state only), and the
 * chart, badges, readout and tag all render exactly as on a clickable tank.
 *
 * Use this for a tank that aggregates the ones beside it — a row total that
 * still shows live data but has nothing to open. Contrast with `static`,
 * which represents "device present, current state unknown": that one also
 * hides the chart, swaps the percent for capacity, and shrinks to the compact
 * footprint.
 */
export const NotClickable: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
    tag: 'TOTAL',
    clickable: false,
  },
};

export const CompactAtmospheric: Story = {
  args: {compact: true, type: TankType.atmospheric},
};

export const HorizontalCompactAtmospheric: Story = {
  args: {
    compact: true,
    orientation: TankOrientation.horizontal,
    type: TankType.atmospheric,
  },
};

export const StaticAtmosphericWithBadges: Story = {
  args: {
    static: true,
    type: TankType.atmospheric,
    badgeControl: AutomationButtonBadgeControl.Auto,
    badgeAlert: AutomationButtonBadgeAlert.Silence,
    badgeInterlock: AutomationButtonBadgeInterlock.Interlock,
    badgeCommandLocked: AutomationButtonBadgeCommandLocked.CommandLocked,
  },
};

export const StaticBattery: Story = {
  args: {static: true, type: TankType.battery},
};

export const HorizontalStaticAtmospheric: Story = {
  args: {
    static: true,
    orientation: TankOrientation.horizontal,
    type: TankType.atmospheric,
  },
};

export const HorizontalAtmospheric: Story = {
  args: {
    orientation: TankOrientation.horizontal,
    type: TankType.atmospheric,
  },
};

export const Graph: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graph,
  },
};

export const GraphAndBar: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
  },
};

export const HorizontalGraphAndBar: Story = {
  args: {
    orientation: TankOrientation.horizontal,
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
  },
};

export const GraphWithAdvice: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graph,
    hasAdvice: true,
    advice: SAMPLE_ADVICE,
  },
};

export const BarWithAdvice: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.bar,
    hasAdvice: true,
    advice: SAMPLE_ADVICE,
  },
};

/**
 * The 6.1 categories on a tank: an alarm band with its area on the chart,
 * a caution band above it, and the optimal range the level sits in.
 */
/** The bar reserves the icon column beside its advice pills, so nothing overlaps the bar fill. */
export const BarWithAdviceIcons: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.bar,
    hasAdvice: true,
    advice: [
      {min: 2_500, max: 4_500, category: 'caution', showIcon: true},
      {min: 7_500, max: 9_000, category: 'optimal', showIcon: true},
    ],
  },
};

/** The gauge trend inside the tank insets its chart by the bar's reported width, icon column included. */
export const GraphAndBarWithAdviceIcons: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
    hasAdvice: true,
    advice: [
      {min: 0, max: 1_500, category: 'alarm', showArea: true, showIcon: true},
      {min: 1_500, max: 3_000, category: 'caution', showIcon: true},
      {
        min: 7_000,
        max: 9_500,
        category: 'optimal',
        state: 'active',
        showIcon: true,
      },
    ],
  },
};

export const AdviceUseCase: Story = {
  name: 'Advice Use Case (categories and area)',
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
    hasAdvice: true,
    advice: [
      {min: 0, max: 1_500, category: 'alarm', showArea: true},
      {min: 1_500, max: 3_000, category: 'caution'},
      {min: 7_000, max: 9_500, category: 'optimal', state: 'active'},
    ],
  },
};

/**
 * Setpoint marker on the compact tank bar — the marker renders on the SVG bar
 * via the shared setpoint system. Values share the tank's `value` / `max`
 * scale. Matches the Figma "Tank Generic" small variant, which includes a
 * setpoint indicator on the tank bar.
 */
export const CompactWithSetpoint: Story = {
  args: {
    compact: true,
    type: TankType.atmospheric,
    trend: TankTrend.stable,
    setpoint: 7_500,
  },
};

/**
 * Setpoint marker in `graph-and-bar` mode — forwarded to the embedded
 * `obc-gauge-trend`, which renders it on its side bar.
 */
export const GraphAndBarWithSetpoint: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
    setpoint: 7_500,
  },
};

export const BarWithGraphIcon: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.bar,
    hasGraphIcon: true,
  },
};

export const HorizontalGraphAndBarWithGraphIcon: Story = {
  args: {
    orientation: TankOrientation.horizontal,
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
    hasAdvice: true,
    advice: SAMPLE_ADVICE,
    hasGraphIcon: true,
  },
};

/**
 * Battery tank with the decorative graph icon enabled — renders an
 * `<obi-energy-battery>` instead of the default tank silhouette.
 */
export const BatteryWithGraphIcon: Story = {
  args: {
    type: TankType.battery,
    chartMode: TankChartMode.graphAndBar,
    hasGraphIcon: true,
  },
};

export const Rich: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
  },
  render: (args) => renderTankEl(args, renderRichReadout()),
};

export const HorizontalRich: Story = {
  args: {
    type: TankType.atmospheric,
    orientation: TankOrientation.horizontal,
    chartMode: TankChartMode.graphAndBar,
  },
  render: (args) => renderTankEl(args, renderRichReadout()),
};

/**
 * Demonstrates fractional precision in the non-compact readout. The percent
 * readout is controlled by the `percentFractionDigits` property (here `1`,
 * yielding e.g. `25.0%`). The absolute value / max readouts are formatted
 * by the consumer through the `current-value` and `max-value` slots — the
 * component's default rendering uses `.toFixed(0)`, so any decimals must be
 * supplied by the slotted markup. A custom `unit` slot is used too (litres
 * instead of m³).
 *
 * The compact / static layouts only show the percent (no absolute value)
 * and always render it as an integer to keep their fixed-width footprint
 * stable, so fraction-digit control only applies to the non-compact layout.
 *
 * The rich detail rows are now consumer-slotted (`slot="rich"`, canonically an
 * `<obc-readout-list>`); each `<obc-readout-list-item>` owns its own
 * `fractionDigits`, so `percentFractionDigits` no longer affects them.
 */
export const WithFractionDigits: Story = {
  args: {
    type: TankType.atmospheric,
    value: 1.25,
    max: 5,
    trend: TankTrend.rising,
    tag: 'FUEL',
    percentFractionDigits: 1,
  },
  render: (args) => html`
    <obc-automation-tank
      .value=${args.value}
      .max=${args.max}
      .trend=${args.trend}
      .tag=${args.tag}
      .type=${args.type}
      .orientation=${args.orientation}
      .compact=${args.compact}
      .static=${args.static}
      .clickable=${args.clickable}
      .positioning=${args.positioning}
      .chartMode=${args.chartMode}
      .chartData=${args.chartData}
      .advice=${args.advice}
      .hasAdvice=${args.hasAdvice}
      .hasGraphIcon=${args.hasGraphIcon}
      .showTrendSymbol=${args.showTrendSymbol}
      .priority=${args.priority}
      .percentFractionDigits=${args.percentFractionDigits}
    >
      <span slot="current-value">${args.value.toFixed(2)}</span>
      <span slot="max-value">${args.max.toFixed(2)}</span>
      <span slot="unit">L</span>
    </obc-automation-tank>
  `,
};

/**
 * Alarm-status alert frame on a vertical atmospheric tank. The ring overlays
 * the halo (bordered tank area only); the readout and tag below it remain
 * visually unaffected. The label is slotted via `alert-label`.
 */
export const WithAlertAlarm: Story = {
  args: {
    type: TankType.atmospheric,
    alert: true,
    alertFrameStatus: ObcAlertFrameStatus.Alarm,
    alertFrameType: ObcAlertFrameType.SmallSideFlip,
  },
  render: (args) =>
    renderTankEl(args, html`<span slot="alert-label">Fire alert</span>`),
};

export const WithAlertBottomFlip: Story = {
  args: {
    type: TankType.atmospheric,
    alert: true,
    alertFrameStatus: ObcAlertFrameStatus.Alarm,
    alertFrameType: ObcAlertFrameType.BottomFlip,
    showAlertIcon: true,
  },
  render: (args) => html`
    <obc-automation-tank
      .value=${args.value}
      .max=${args.max}
      .trend=${args.trend}
      .tag=${args.tag}
      .type=${args.type}
      .orientation=${args.orientation}
      .compact=${args.compact}
      .static=${args.static}
      .positioning=${args.positioning}
      .chartMode=${args.chartMode}
      .chartData=${args.chartData}
      .advice=${args.advice}
      .hasAdvice=${args.hasAdvice}
      .hasGraphIcon=${args.hasGraphIcon}
      .showTrendSymbol=${args.showTrendSymbol}
      .percentFractionDigits=${args.percentFractionDigits}
      ?alert=${args.alert}
      .alertFrameType=${args.alertFrameType}
      .alertFrameThickness=${args.alertFrameThickness}
      .alertFrameStatus=${args.alertFrameStatus}
      .showAlertCategoryIcon=${args.showAlertCategoryIcon}
      .showAlertIcon=${args.showAlertIcon}
      .priority=${args.priority}
    >
      <obi-tank slot="alert-icon"></obi-tank>
      <span slot="alert-label">Level alarm</span>
      <obi-timer slot="alert-timer"></obi-timer>
    </obc-automation-tank>
  `,
};

/**
 * A non-clickable tank still raises its alert frame — `clickable` governs the
 * interaction surface only, not what the tank is allowed to display. The chart
 * keeps rendering too, which is the difference from `static`.
 */
export const NotClickableWithAlert: Story = {
  ...WithAlertAlarm,
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
    tag: 'TOTAL',
    clickable: false,
    alert: true,
    alertFrameStatus: ObcAlertFrameStatus.Warning,
    alertFrameType: ObcAlertFrameType.SmallSideFlip,
  },
};

/**
 * Warning-status alert on a horizontal atmospheric tank — demonstrates the
 * ring tracks the tank's host orientation correctly.
 */
export const WithAlertWarningHorizontal: Story = {
  ...WithAlertAlarm,
  args: {
    orientation: TankOrientation.horizontal,
    type: TankType.atmospheric,
    alert: true,
    alertFrameStatus: ObcAlertFrameStatus.Warning,
    alertFrameType: ObcAlertFrameType.SmallSideFlip,
  },
};

/**
 * Caution-status alert on a compact tank — the ring includes the badges row
 * because `.halo` wraps both badges and the tank-frame in compact mode.
 */
export const WithAlertCautionCompact: Story = {
  ...WithAlertAlarm,
  args: {
    compact: true,
    type: TankType.atmospheric,
    badgeControl: AutomationButtonBadgeControl.Auto,
    badgeCommandLocked: AutomationButtonBadgeCommandLocked.CommandLocked,
    alert: true,
    alertFrameStatus: ObcAlertFrameStatus.Caution,
    alertFrameType: ObcAlertFrameType.BottomFlip,
  },
};

export const WithAlertLevelCritical: Story = {
  ...WithAlertAlarm,
  args: {
    type: TankType.atmospheric,
    alert: true,
    alertFrameStatus: ObcAlertFrameStatus.LevelCritical,
    alertFrameType: ObcAlertFrameType.SmallSideFlip,
    badgeAlert: AutomationButtonBadgeAlert.LevelCritical,
  },
};

export const WithAlertLevelDiagnostic: Story = {
  ...WithAlertAlarm,
  args: {
    type: TankType.atmospheric,
    alert: true,
    alertFrameStatus: ObcAlertFrameStatus.LevelDiagnostic,
    alertFrameType: ObcAlertFrameType.Regular,
    badgeAlert: AutomationButtonBadgeAlert.LevelDiagnostic,
  },
};

/**
 * Demonstrates `positioning="button"`: the tank host fills its parent
 * container (100% × 100%) with no P&ID anchor offset, so it behaves like a
 * regular button placed inside a sized layout slot. Drag the corner of the
 * dashed container to resize it — the tank fills the new footprint, and any
 * extra space flows into the chart cell (textual cells stay min-content).
 * All controls (orientation, type, compact, static, chart mode, etc.)
 * remain functional.
 *
 * Contrast with the default `positioning="point"` used by every other
 * story, which gives the host fixed default dimensions and a P&ID
 * top-center anchor for placement on a pipe-grid coordinate.
 */
/**
 * A dashboard row of tanks in a flex container — the layout family that
 * `positioning="button"` exists for, and the one that regressed in issue #1121.
 *
 * Each cell is a flex item sized with `min-height` / `max-height` rather than
 * `height`, and the tank inside it is centered on the cross axis. Both of those
 * leave an axis indefinite, so the tank cannot take its size from the parent
 * alone; it falls back to the design aspect ratio instead of sizing to its own
 * content. Sizing to content would be circular — the chart derives its pixel
 * size from the cell it was measured in — and used to surface as tanks that
 * collapsed, grew without bound, or oscillated by a few pixels forever.
 *
 * Pin both axes on the parent whenever the exact footprint matters; the
 * fallback keeps the layout stable, it does not guess the size you wanted.
 */
export const DashboardRow: Story = {
  args: {
    type: TankType.generic,
    chartMode: TankChartMode.graphAndBar,
    positioning: TankPositioning.button,
    showTrendSymbol: false,
    percentFractionDigits: 1,
  },
  decorators: [],
  render(args) {
    const tanks = [
      {tag: 'FO TOT', value: 61.4, max: 76.21},
      {tag: 'FO SERV SB', value: 0.82, max: 1.06},
      {tag: 'FO SERV PS', value: 0.41, max: 1.06},
      {tag: 'OVERFLOW', value: 2.3, max: 17.4},
      {tag: 'AFT SB FO', value: 14.9, max: 17.4},
      {tag: 'UREA', value: 3.9, max: 5.5},
    ];
    // Each tank has its own capacity, so the series has to be built on that
    // tank's scale — a shared fixture would render off-axis.
    const series = (value: number, max: number, seed: number) =>
      Array.from({length: 16}, (_, i) => ({
        label: String(i).padStart(2, '0'),
        value: clamp(value * (0.55 + 0.03 * ((i + seed) % 15)), 0, max),
      }));
    // `position: static` opts out of the shared `crossDecorator`'s
    // `position: absolute; top: 50%; left: 50%`, which would push a full-width
    // row into the bottom-right quadrant.
    return html`
      <div
        style="position: static; display: flex; align-items: stretch; gap: 8px;"
      >
        ${tanks.map(
          (tank, index) => html`
            <div
              style="
                display: flex;
                flex-direction: column;
                align-items: center;
                flex: 1 1 auto;
                min-width: 0;
                min-height: 340px;
                max-height: 340px;
                border: 1px solid var(--border-divider-color);
              "
            >
              <obc-automation-tank
                style="align-self: center; flex: 1 1 auto; min-width: 0;"
                .value=${tank.value}
                .max=${tank.max}
                .tag=${tank.tag}
                .type=${args.type}
                .positioning=${args.positioning}
                .chartMode=${args.chartMode}
                .chartData=${series(tank.value, tank.max, index)}
                .showTrendSymbol=${args.showTrendSymbol}
                .percentFractionDigits=${args.percentFractionDigits}
                .priority=${args.priority}
              ></obc-automation-tank>
            </div>
          `
        )}
      </div>
    `;
  },
};

export const Responsive: Story = {
  args: {
    type: TankType.atmospheric,
    chartMode: TankChartMode.graphAndBar,
    hasAdvice: true,
    advice: SAMPLE_ADVICE,
    badgeControl: AutomationButtonBadgeControl.Auto,
    badgeCommandLocked: AutomationButtonBadgeCommandLocked.CommandLocked,
    positioning: TankPositioning.button,
  },
  decorators: [],
  render(args) {
    return html`
      <div
        style="
          resize: both;
          overflow: hidden;
          width: 320px;
          height: 480px;
          min-width: 120px;
          min-height: 120px;
          border: 2px dashed var(--instrument-frame-tertiary-color);
          box-sizing: border-box;
        "
      >
        <obc-automation-tank
          .value=${args.value}
          .max=${args.max}
          .trend=${args.trend}
          .tag=${args.tag}
          .type=${args.type}
          .orientation=${args.orientation}
          .compact=${args.compact}
          .static=${args.static}
          .clickable=${args.clickable}
          .positioning=${args.positioning}
          .chartMode=${args.chartMode}
          .chartData=${args.chartData}
          .advice=${args.advice}
          .hasAdvice=${args.hasAdvice}
          .hasGraphIcon=${args.hasGraphIcon}
          .showTrendSymbol=${args.showTrendSymbol}
          .percentFractionDigits=${args.percentFractionDigits}
          ?alert=${args.alert}
          .alertFrameType=${args.alertFrameType}
          .alertFrameThickness=${args.alertFrameThickness}
          .alertFrameStatus=${args.alertFrameStatus}
          .alertFrameMode=${args.alertFrameMode}
          .showAlertCategoryIcon=${args.showAlertCategoryIcon}
          .showAlertIcon=${args.showAlertIcon}
          .badgeControl=${args.badgeControl}
          .badgeAlert=${args.badgeAlert}
          .badgeInterlock=${args.badgeInterlock}
          .badgeCommandLocked=${args.badgeCommandLocked}
          .priority=${args.priority}
        >
        </obc-automation-tank>
      </div>
    `;
  },
};
