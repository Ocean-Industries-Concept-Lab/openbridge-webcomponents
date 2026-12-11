import {property} from 'lit/decorators.js';
import {customElement} from '../../decorator.js';
import {
  ObcChartLineBase,
  XAxisType,
  YAxisPosition,
  LineMode,
  TimeDisplay,
} from '../../building-blocks/chart-line/chart-line-base.js';
import {BorderRadiusPosition} from '../types.js';
import {
  FillMode,
  AdvicePosition,
  BarContainerStyle,
  ScaleType,
} from '../../building-blocks/bar-vertical/bar-vertical.js';
import type {
  AdviceInput,
  AdviceReading,
  ResolvedAdvice,
} from '../../svghelpers/advice.js';
import {SetpointMixin} from '../../svghelpers/setpoint-mixin.js';
import {syncAdviceAlias} from '../../svghelpers/advice-mixin.js';
import '../../building-blocks/bar-vertical/bar-vertical.js';
import type {ObcBarVertical} from '../../building-blocks/bar-vertical/bar-vertical.js';
import {ExternalScaleSide} from '../../building-blocks/external-scale/external-scale.js';

// Re-export FillMode and ScaleType for user convenience
export {FillMode, ScaleType};

/**
 * Gauge Trend - A navigation instrument combining a line/area chart with an integrated vertical scale.
 *
 * This is a high-level, self-contained component that combines:
 * - A line/area chart (based on `ObcChartLineBase`) with configurable fill mode
 * - An integrated vertical scale (`obc-bar-vertical`) on the right side
 *
 * The component is designed for displaying time-series or categorical trend data alongside a calibrated
 * vertical measurement scale, commonly used in maritime navigation instruments.
 *
 * ## Architecture
 *
 * Internally composed of:
 * - **Base**: `ObcChartLineBase` (line/area graph functionality)
 * - **Right scale**: `obc-bar-vertical` (external scale component)
 *
 * ## Locked Configuration (not user-configurable)
 * - Fixed aspect ratio scaling: always enabled
 * - Instrument mode: always enabled (8px border radius)
 * - X-axis type: auto-detected — 'category' for `{label, value}` data,
 *   'time' for `{x, value}` data (uneven intervals position proportionally).
 *   Assigning `xAxisType` explicitly disables auto-detection.
 * - Line mode: always 'smooth'
 * - Grid, tick marks, points, legend: always hidden
 * - Scale advice position: always 'inner'
 * - Scale state: automatically inherits from `state` property
 *
 * ## Usage Examples
 *
 * ### Basic gauge trend with default area fill
 * ```html
 * <obc-gauge-trend
 *   .data=${[
 *     {label: 'Jan', value: 3.5},
 *     {label: 'Feb', value: 4.2},
 *     {label: 'Mar', value: 5.0}
 *   ]}
 *   .minValue=${3}
 *   .maxValue=${7}
 *   .value=${5}
 *   .width=${480}
 *   .height=${480}
 * ></obc-gauge-trend>
 * ```
 *
 * ### Line-only (no fill) - default
 * ```html
 * <obc-gauge-trend
 *   .data=${chartData}
 * ></obc-gauge-trend>
 * ```
 *
 * ### With area fill
 * ```html
 * <obc-gauge-trend
 *   .chartFill=${true}
 *   .data=${chartData}
 * ></obc-gauge-trend>
 * ```
 *
 * ### With enhanced colors and setpoint
 * ```html
 * <obc-gauge-trend
 *   .enhanced=${true}
 *   .state=${'in-command'}
 *   .setpoint=${5.5}
 *   .value=${5.2}
 *   .hasBar=${true}
 *   .hasScale=${true}
 * ></obc-gauge-trend>
 * ```
 *
 * ### With advice overlays
 * ```html
 * <obc-gauge-trend
 *   .hasAdvice=${true}
 *   .advice=${[
 *     {min: 3, max: 5, type: 'caution', hinted: true},
 *     {min: 6, max: 7, type: 'advice', hinted: false}
 *   ]}
 * ></obc-gauge-trend>
 * ```
 *
 * ### Reversed scale (0 at the top, values grow downward)
 * ```html
 * <obc-gauge-trend
 *   .reverse=${true}
 *   .minValue=${0}
 *   .maxValue=${75}
 *   .value=${65.3}
 *   .chartFill=${true}
 *   .hasScale=${true}
 *   .data=${samples}
 * ></obc-gauge-trend>
 * ```
 *
 * ### Several series, a now-line and a value line
 * `datasets`, `xMarker` and `yMarker` come from the chart base: explicit
 * Chart.js styling on a dataset (`borderDash`, `fill`, `ellipseClip`…) wins
 * over the derived defaults, and the markers follow the first dataset's colour.
 * ```html
 * <obc-gauge-trend
 *   .xAxisType=${'number'}
 *   .xAxis=${{min: -200, max: 200}}
 *   .datasets=${[history, {label: 'Prediction', data, borderDash: [8, 4]}]}
 *   .xMarker=${{x: 0}}
 * ></obc-gauge-trend>
 * ```
 *
 * ### Time-based data with uneven intervals
 * ```html
 * <obc-gauge-trend
 *   .data=${[
 *     {x: '2026-07-06T10:00:00Z', value: 3.5},
 *     {x: '2026-07-06T10:03:00Z', value: 4.2},
 *     {x: '2026-07-06T10:15:00Z', value: 5.0}
 *   ]}
 * ></obc-gauge-trend>
 * ```
 *
 *
 * Setpoint properties are inherited from {@link SetpointMixin}.
 * These are forwarded to the internal `obc-bar-vertical` scale:
 * `setpoint`, `newSetpoint`, `touching`, `atSetpoint`, `autoAtSetpoint`,
 * `autoAtSetpointDeadband`, `setpointAtZeroDeadband`, `setpointOverride`.
 * See {@link SetpointMixinInterface} for full documentation.
 *
 * @base-width: 384px
 * @base-height: 256px
 *
 * @property minValue - Minimum value for the scale range.
 *   Also used as chart y-axis minimum when `chartMinValue` is undefined.
 * @property maxValue - Maximum value for the scale range.
 *   Also used as chart y-axis maximum when `chartMaxValue` is undefined.
 * @property chartMinValue - Minimum value for the chart y-axis.
 *   When undefined, defaults to `minValue` to keep chart and scale aligned.
 * @property chartMaxValue - Maximum value for the chart y-axis.
 *   When undefined, defaults to `maxValue` to keep chart and scale aligned.
 * @property reverse - Plot `minValue` at the top and grow downward, on both the chart
 *   y axis and the vertical scale. The chart fill still reaches the visual bottom.
 * @property hasScale - Show scale tick marks and labels.
 * @property showMainTickmarkLabels - Label only the main tickmarks (min / 0 / max) on the
 *   vertical scale instead of the primary ladder.
 * @availableWhen showMainTickmarkLabels hasScale==true
 * @property hasAdvice - Show advice overlays on the vertical scale.
 * @property fillMin - Fill origin value - the starting point for the bar fill.
 *   In both fill modes, the bar fills from this value toward the current value.
 *   For scales like -100..100, set this to 0 to have the bar fill up or down from zero.
 * @availableWhen fillMin hasBar==true && value!=undefined
 * @property advice - Advice/alert overlays for the vertical scale.
 * @availableWhen advice hasAdvice==true
 * @property primaryTickmarkInterval - Primary tick interval for the vertical scale (longest ticks with labels).
 * @property secondaryTickmarkInterval - Secondary tick interval for the vertical scale (medium ticks).
 * @availableWhen secondaryTickmarkInterval hasScale==true
 * @property tertiaryTickmarkInterval - Tertiary tick interval for the vertical scale (shortest ticks).
 * @availableWhen tertiaryTickmarkInterval hasScale==true
 * @property chartFill - Enable chart area fill.
 *   When true, fills the area under the line with semitransparent color.
 *   When false (default), renders as line-only chart.
 * @property highlightCurrentValue - Shows the dot at the value on the vertical scale. Left unset, the dot shows while `hasBar` is false.
 * @property hasBar - Show bar on the vertical scale.
 *   When `true`, displays a filled bar indicating the current value.
 *   When `false`, a dot indicator is automatically shown at the value position instead.
 * @property fillMax - Maximum fill value for the bar (only used in `'tint'` mode).
 *   In `'fill'` mode, this property is **ignored** — the bar always fills to `value`.
 *   In `'tint'` mode, this defines the upper bound of the highlighted range.
 *   When `undefined`, defaults to `value`.
 * @availableWhen fillMax hasBar==true && value!=undefined && fillMode==tint
 * @property scaleType - Vertical scale type: `regular` (default) uses the standard tick lengths,
 *   `condensed` the shorter ones for a compact display.
 * @availableWhen scaleType hasScale==true
 * @property value - Current value on the vertical scale, and the only property most callers
 *   set: it drives the bar fill level when `hasBar` is true, the dot
 *   indicator position when it is false, and `fillMax` when that is left
 *   unset.
 * @availableWhen value hasBar==true || hasScale==true
 * @property fillMode - Bar fill mode, both measured from `fillMin` as the origin: `fill` runs to
 *   `value` so the bar tracks the reading and `fillMax` is ignored, while
 *   `tint` runs to `fillMax` for a fixed highlighted range independent of the
 *   reading.
 * @availableWhen fillMode hasBar==true && value!=undefined
 * @stable
 */
@customElement('obc-gauge-trend')
export class ObcGaugeTrend extends SetpointMixin(ObcChartLineBase) {
  private _barVerticalElement?: ObcBarVertical;
  private _isFirstUpdate = false;
  private _explicitXAxisType = false;
  private _autoAppliedXAxisType?: XAxisType;

  constructor() {
    super();

    // Chart display options - locked for gauge-trend
    this.legend = false;
    this.showDebugOverlay = false;
    this.showGrid = false;
    this.showTickMarks = false;
    this.showPoints = false;

    // Axis configuration - locked for gauge-trend
    this.xAxisType = XAxisType.category;
    this.yAxisPosition = YAxisPosition.left;

    // Line rendering - locked for gauge-trend
    this.lineMode = LineMode.smooth;

    // Tooltip/unit - locked for gauge-trend (scale shows values)
    this.unit = '';
    this.timeDisplay = TimeDisplay.date;

    // Scaling and sizing - locked for gauge-trend
    this.fixedAspectRatioScaling = true;
    this.instrumentMode = true;
    this.borderRadius = 8;

    // Border radius positions for chart + scale composition
    this.borderRadiusPosition = BorderRadiusPosition.innerFirstChild;
    this.borderRadiusPositionExternalScales = BorderRadiusPosition.middleChild;

    // Y-axis configuration (managed internally, single axis only)
    // Note: yAxes will be properly set in willUpdate once properties are initialized
    // Using minValue/maxValue as defaults when chartMinValue/chartMaxValue are undefined
    this.yAxes = [
      {
        id: 'y',
        position: 'left',
        min: this.chartMinValue ?? this.minValue,
        max: this.chartMaxValue ?? this.maxValue,
        reverse: this.reverse,
      },
    ];
  }

  override async firstUpdated() {
    // IMPORTANT: create the external scale *before* base firstUpdated runs.
    // The base waits for external scale dimensions to integrate chart padding.
    this._createBarVerticalElement();
    this._updateBorderRadiusPosition();

    await super.firstUpdated();

    this._isFirstUpdate = false;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    // Note: We intentionally don't remove _barVerticalElement here.
    // It's a light DOM child that naturally travels with the parent when
    // the component is moved in the DOM. Removing it would cause the scale
    // to be lost on reconnect since firstUpdated() only runs once.
  }

  private _createBarVerticalElement() {
    // Create bar-vertical element in light DOM so it can be slotted
    if (!this._barVerticalElement) {
      const barVertical = document.createElement('obc-bar-vertical');
      barVertical.setAttribute('slot', 'right-scale');
      this._barVerticalElement = barVertical;
      this.appendChild(barVertical);
      this._updateBarVerticalProperties();
    }
  }

  private _updateBorderRadiusPosition() {
    // When there's no bar and no scale (labels only), round all corners
    if (!this.hasBar && !this.hasScale) {
      this.borderRadiusPosition = BorderRadiusPosition.middleRoundedChild;
    } else {
      // Otherwise, use innerFirstChild (rounds left side when scale is on right)
      this.borderRadiusPosition = BorderRadiusPosition.innerFirstChild;
    }
  }

  private _updateBarVerticalProperties() {
    if (!this._barVerticalElement) {
      return;
    }

    const barVertical = this._barVerticalElement;

    // Use getEffectiveHeight() which returns computed height in fixedAspectRatioScaling mode
    // This ensures the bar-vertical gets the correct height that matches the chart's actual size
    const effectiveHeight = this.getEffectiveHeight();

    barVertical.minValue = this.minValue;
    barVertical.maxValue = this.maxValue;
    barVertical.reverse = this.reverse;
    barVertical.height = effectiveHeight;
    barVertical.side = ExternalScaleSide.right;
    barVertical.hasScale = this.hasScale;
    barVertical.showMainTickmarkLabels = this.showMainTickmarkLabels;
    barVertical.hasBar = this.hasBar;
    // Bar thickness: 48 for scale mode, 24 for bar-only mode (internal, not user-configurable)
    barVertical.barThickness = this.hasScale ? 48 : 24;
    barVertical.scaleType = this.scaleType;
    barVertical.fillMode = this.fillMode;
    barVertical.fillMin = this.fillMin;
    // In 'fill' mode: fillMax always tracks value (bar shows current value)
    // In 'tint' mode: fillMax uses explicit value or defaults to value
    barVertical.fillMax =
      this.fillMode === FillMode.fill
        ? this.value
        : (this.fillMax ?? this.value);
    barVertical.value = this.value;
    barVertical.setpoint = this.setpoint;
    barVertical.newSetpoint = this.newSetpoint;
    barVertical.touching = this.touching;
    barVertical.atSetpoint = this.atSetpoint;
    barVertical.autoAtSetpoint = this.autoAtSetpoint;
    barVertical.autoAtSetpointDeadband = this.autoAtSetpointDeadband;
    barVertical.setpointAtZeroDeadband = this.setpointAtZeroDeadband;
    barVertical.animateSetpoint = this.animateSetpoint;
    barVertical.setpointOverride = this.setpointOverride;
    // Advice position is always 'inner' for gauge-trend
    barVertical.advicePosition = AdvicePosition.inner;
    barVertical.advices = this.hasAdvice ? this.advices : [];
    barVertical.adviceTrigger = this.adviceTrigger;
    barVertical.adviceEmphasis = this.adviceEmphasis;
    barVertical.primaryTickmarkInterval = this.primaryTickmarkInterval;
    barVertical.secondaryTickmarkInterval = this.secondaryTickmarkInterval;
    barVertical.tertiaryTickmarkInterval = this.tertiaryTickmarkInterval;
    barVertical.scaleBackground = this.hasScale;
    // When hasScale=false, use gray (secondary) background for the bar container
    barVertical.barContainerStyle = this.hasScale
      ? undefined
      : BarContainerStyle.secondary;
    // Pass fixedAspectRatio to match parent's fixedAspectRatioScaling
    barVertical.fixedAspectRatio = this.fixedAspectRatioScaling;
    // Pass scaleReferenceSize from parent (inherited from ObcChartLineBase)
    barVertical.scaleReferenceSize = this.scaleReferenceSize;
    barVertical.priority = this.priority;
    // Scale state inherits from parent 'state' property automatically
    barVertical.state = this.state;

    // Enable instrument mode: only label font size responds to .obc-component-size-* CSS classes
    // Border radius and bar thickness are controlled by explicit values, not CSS variables
    barVertical.instrumentMode = true;
    // Use fixed border radius of 8px (same as medium component size) for consistent instrument appearance
    // This matches the chart's border radius for visual consistency
    barVertical.borderRadius = 8;

    // Automatically adjust border radius position based on hasScale
    // When hasScale=false, the bar-vertical should have outerLastChild border radius
    // When hasScale=true, it should be middleChild (has scale background as neighbor)
    barVertical.borderRadiusPosition = this.hasScale
      ? BorderRadiusPosition.middleChild
      : BorderRadiusPosition.outerLastChild;

    barVertical.highlightCurrentValue =
      this.highlightCurrentValue ?? !this.hasBar;
  }

  @property({type: Boolean, attribute: false})
  highlightCurrentValue?: boolean;

  @property({type: String})
  scaleType: ScaleType = ScaleType.regular;

  @property({type: Number})
  minValue = 0;

  @property({type: Number})
  maxValue = 100;

  @property({type: Number})
  chartMinValue?: number = undefined;

  @property({type: Number})
  chartMaxValue?: number = undefined;

  @property({type: Boolean})
  reverse = false;

  @property({type: Number})
  value?: number = undefined;

  @property({type: Boolean})
  hasBar = false;

  @property({type: Boolean})
  hasScale = false;

  @property({type: Boolean})
  showMainTickmarkLabels = false;

  @property({type: Boolean})
  hasAdvice = false;

  @property({type: String})
  fillMode: FillMode = FillMode.fill;

  @property({type: Number})
  fillMin = 0;

  @property({type: Number})
  fillMax?: number = undefined;

  /** @deprecated Alias of `advices`. Ranges in scale units. */
  @property({type: Array, attribute: false}) advice?: AdviceInput[];

  @property({type: Number})
  primaryTickmarkInterval?: number = undefined;

  // Setpoint properties (setpoint, newSetpoint, touching, atSetpoint,
  // autoAtSetpoint, autoAtSetpointDeadband, setpointAtZeroDeadband,
  // setpointOverride, computeAtSetpoint()) are provided by SetpointMixin.
  // See setpoint-mixin.ts for full docs.

  @property({type: Number})
  secondaryTickmarkInterval = 0.5;

  @property({type: Number})
  tertiaryTickmarkInterval?: number = undefined;

  @property({type: Boolean})
  chartFill = false;

  /**
   * Apply fill when chartFill is true.
   */
  protected override shouldApplyFill(): boolean {
    return this.chartFill;
  }

  /**
   * Return the fill mode for area rendering.
   * Maps chartFill boolean to base class fillMode.
   */
  protected override getFillMode(): string | undefined {
    return this.chartFill ? 'semitransparent' : undefined;
  }

  /** The scale's value and setpoint also trigger the chart's advice areas. */
  protected override adviceReadings(): [AdviceReading, AdviceReading] {
    return [this.value, this.setpoint];
  }

  /** `hasAdvice` gates the chart areas as it gates the scale's bands. */
  protected override chartAdvices(): ResolvedAdvice[] {
    return this.hasAdvice ? super.chartAdvices() : [];
  }

  /**
   * Stacking is not used in gauge-trend (always false).
   */
  protected override shouldStack(): boolean {
    return false;
  }

  /**
   * The right scale is this component's own bar, ranged by `minValue` /
   * `maxValue`. `chartMinValue` / `chartMaxValue` exist so the plotted range
   * can differ from it, so the chart's axis range must not overwrite it.
   */
  protected override ownsSlottedScaleRange(
    side: 'left' | 'right' | 'top' | 'bottom'
  ): boolean {
    return side !== 'right';
  }

  override willUpdate(changed: Map<PropertyKey, unknown>) {
    syncAdviceAlias(this, this.advice);
    // Auto axis detection: {x, value} data switches to time spacing, {label,
    // value} stays category. An explicit xAxisType assignment (anything we
    // did not auto-apply) permanently disables auto-detection. The
    // constructor's 'category' default lands in the first changed-map but is
    // not treated as explicit (hasUpdated is false and it equals the default).
    if (
      changed.has('xAxisType') &&
      this.xAxisType !== this._autoAppliedXAxisType &&
      (this.hasUpdated || this.xAxisType !== XAxisType.category)
    ) {
      this._explicitXAxisType = true;
    }
    if (!this._explicitXAxisType && changed.has('data')) {
      const allHaveX =
        (this.data?.length ?? 0) > 0 && this.data.every((d) => d.x != null);
      const target = allHaveX ? XAxisType.time : XAxisType.category;
      if (this.xAxisType !== target) {
        this._autoAppliedXAxisType = target;
        this.xAxisType = target;
      }
    }

    super.willUpdate(changed);

    // Update y-axis range when chart or scale min/max changes
    // Note: yAxes is managed internally - users cannot set multiple axes
    // When chartMinValue/chartMaxValue are undefined, fall back to minValue/maxValue
    if (
      changed.has('chartMinValue') ||
      changed.has('chartMaxValue') ||
      changed.has('minValue') ||
      changed.has('maxValue') ||
      changed.has('reverse')
    ) {
      const chartMin = this.chartMinValue ?? this.minValue;
      const chartMax = this.chartMaxValue ?? this.maxValue;
      this.yAxes = [
        {
          id: 'y',
          position: 'left',
          min: chartMin,
          max: chartMax,
          reverse: this.reverse,
        },
      ];
    }

    // Adjust chart's border radius position for external scales based on hasScale
    // This needs to be set before render, so we do it in willUpdate
    if (changed.has('hasScale')) {
      this.borderRadiusPositionExternalScales = this.hasScale
        ? BorderRadiusPosition.middleChild
        : BorderRadiusPosition.outerLastChild;
    }
  }

  override updated(changed: Map<PropertyKey, unknown>) {
    // Handle chartFill changes by forcing a data refresh
    // This triggers the base class to update the chart with new fill settings
    if (changed.has('chartFill') && this.data) {
      // Create a shallow copy to trigger the base class's watched property detection
      this.data = [...this.data];
    }

    super.updated(changed);
    // Update border radius position when bar/scale visibility changes
    if (changed.has('hasBar') || changed.has('hasScale')) {
      this._updateBorderRadiusPosition();
    }
    // Keep the internal right-scale in sync with public API changes.
    // (Mirrors the storybook “chart integration” examples, but encapsulated.)
    if (!this._barVerticalElement || this._isFirstUpdate) return;

    const shouldUpdateScale =
      changed.has('minValue') ||
      changed.has('maxValue') ||
      changed.has('reverse') ||
      changed.has('value') ||
      changed.has('setpoint') ||
      changed.has('newSetpoint') ||
      changed.has('touching') ||
      changed.has('atSetpoint') ||
      changed.has('autoAtSetpoint') ||
      changed.has('autoAtSetpointDeadband') ||
      changed.has('setpointAtZeroDeadband') ||
      changed.has('setpointOverride') ||
      changed.has('hasBar') ||
      changed.has('hasScale') ||
      changed.has('showMainTickmarkLabels') ||
      changed.has('hasAdvice') ||
      changed.has('fillMode') ||
      changed.has('fillMin') ||
      changed.has('fillMax') ||
      changed.has('highlightCurrentValue') ||
      changed.has('advices') ||
      changed.has('adviceTrigger') ||
      changed.has('adviceEmphasis') ||
      changed.has('primaryTickmarkInterval') ||
      changed.has('secondaryTickmarkInterval') ||
      changed.has('tertiaryTickmarkInterval') ||
      changed.has('scaleType') ||
      changed.has('state') || // Scale state inherits from parent 'state'
      changed.has('priority') ||
      changed.has('height') ||
      changed.has('width') ||
      changed.has('scaleReferenceSize') ||
      changed.has('chartMinValue') ||
      changed.has('chartMaxValue');

    if (shouldUpdateScale) this._updateBarVerticalProperties();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-gauge-trend': ObcGaugeTrend;
  }
}
