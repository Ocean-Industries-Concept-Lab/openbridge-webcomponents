import {LitElement, html} from 'lit';
import {property, state} from 'lit/decorators.js';
import type {PropertyValues} from 'lit';
import {customElement} from '../../decorator.js';
import {ResizeController} from '@lit-labs/observers/resize-controller.js';
import {CHART_DIMENSIONS} from '../../charthelpers/constants.js';
import {
  InstrumentState,
  FrameStyle,
  BorderRadiusPosition,
  Priority,
} from '../../navigation-instruments/types.js';
import {AdviceMixin} from '../../svghelpers/advice-mixin.js';
import {nextAdviceMaskId} from '../../svghelpers/advice.js';
import type {
  ExternalScaleConfig,
  ExternalScaleLayoutConfig,
} from '../external-scale/external-scale.js';
import {
  computeExternalScaleViewBox,
  computeFixedAspectRatioScale,
  computeExternalScaleLayout,
  renderExternalScale,
  toExternalScaleLayoutConfig,
  computeScaleDimensionsForReport,
  computeExternalScaleEffectiveBarThickness,
  readExternalScaleBorderRadiusPx,
  startExternalScaleBorderRadiusObserver,
  readContentBox,
  ScaleType,
  FillMode,
  AdvicePosition,
  BarContainerStyle,
  ExternalScaleOrientation,
  ExternalScaleSide,
} from '../external-scale/external-scale.js';
import {SetpointMixin} from '../../svghelpers/setpoint-mixin.js';

// Re-export shared enums for convenience
export {
  ScaleType,
  FillMode,
  AdvicePosition,
  FrameStyle,
  BorderRadiusPosition,
  InstrumentState,
  Priority,
  BarContainerStyle,
  ExternalScaleSide,
};

/**
 * Horizontal SVG bar + external scale.
 *
 * This is a thin web-component wrapper around the pure SVG building-block renderer in `external-scale.ts`.
 *
 * It sets up the outer `<svg>`/`viewBox` for a horizontal scale and delegates rendering/layout to:
 * - `computeExternalScaleLayout(...)`
 * - `renderExternalScale(config)`
 *
 * For renderer documentation see: **Building Blocks/External Scale**.
 *
 * For more test cases (Auto at-setpoint detection, Manual at-setpoint control, Deadband tuning and Zero snap behavior) see: **Bars and Graphs/Bar Vertical**.
 *
 * Set `priority` to `Priority.enhanced` to use the blue/enhanced color palette
 * for bar fill and setpoint instead of the default gray/regular palette
 * (default: `Priority.regular`).
 *
 * @property minValue - Minimum scale value (manual mode)
 * @property maxValue - Maximum scale value (manual mode)
 * @property reverse - Plot `minValue` at the right so values grow leftward.
 * @property width - Total width in pixels (including padding bands)
 * @availableWhen width fixedAspectRatio==false
 * @property paddingLeft - Padding left of the drawing area
 * @property paddingRight - Padding right of the drawing area
 * @property side - Which side this scale lives on
 * @property fixedAspectRatio - When true, freezes all internal calculations and scales the entire component
 *   proportionally (like CSS transform:scale), except label font-size remains constant.
 *   When false (default), dimensions react to component properties.
 * @property scaleReferenceSize - Reference size for proportional scaling when fixedAspectRatio is true.
 *   At this width, the scale renders at native 1:1 (matches Figma design).
 *   Above this width, the scale grows proportionally; below, it shrinks.
 * @availableWhen scaleReferenceSize fixedAspectRatio==true
 * @property hasScale - Show scale tickmarks
 * @property showMainTickmarkLabels - Label the main tickmarks (min / 0 / max) instead of the
 *   primary interval ladder, for a scale too short for a ladder. A chart sets it on its
 *   slotted scales below its label threshold.
 * @availableWhen showMainTickmarkLabels showLabels==true
 * @property hasBar - Show bar
 * @property scaleBackground - Show background behind the scale tickmarks.
 * @property barContainerStyle - Bar container background style.
 *   When undefined, defaults based on scaleBackground.
 *   Set explicitly to override: 'primary' (lighter) or 'secondary' (gray).
 * @availableWhen barContainerStyle hasBar==true
 * @property barThickness - Bar/fill thickness in pixels
 * @availableWhen barThickness hasBar==true
 * @property tickThickness - Tickmark band thickness in pixels.
 * @availableWhen tickThickness hasScale==true
 * @property labelThickness - Label band thickness in pixels.
 * @availableWhen labelThickness showLabels==true
 * @property mainTickmarks - Array of values for main tickmarks. When undefined, no main tickmarks shown.
 *   When empty array [], defaults to [minValue, 0, maxValue].
 * @availableWhen mainTickmarks hasScale==true || (showLabels==true && showMainTickmarkLabels==true)
 * @property primaryTickmarkInterval - Interval for primary (longest) tickmarks with labels (minimum 1).
 *   When undefined, no primary tickmarks are shown.
 * @availableWhen primaryTickmarkInterval hasScale==true || showLabels==true
 * @property secondaryTickmarkInterval - Interval for secondary (medium) tickmarks (minimum 1).
 *   When undefined, no secondary tickmarks are shown.
 * @availableWhen secondaryTickmarkInterval hasScale==true
 * @property tertiaryTickmarkInterval - Interval for tertiary (shortest) tickmarks (minimum 1).
 *   When undefined, no tertiary tickmarks are shown.
 * @availableWhen tertiaryTickmarkInterval hasScale==true
 * @property scaleType - Scale display mode: regular or condensed (shorter ticks)
 * @property frameStyle - Frame style: regular (4px gap for all), flat (main tickmarks touch edge), framed, or instrument
 * @availableWhen frameStyle hasScale==true && mainTickmarks!=undefined
 * @property borderRadiusPosition - Border radius position based on component layout
 * @availableWhen borderRadiusPosition hasBar==true
 * @property instrumentMode - When true, the component is used inside an instrument (e.g., gauge-trend).
 *   In this mode, only label font size responds to .obc-component-size-* CSS classes.
 *   Border radius and bar thickness use explicit values or defaults, not CSS variables.
 * @property borderRadius - Explicit border radius value in pixels.
 *   When instrumentMode=true, this value is used directly (defaults to 8px for regular, 4px for condensed).
 *   When instrumentMode=false, this is ignored and border radius is read from CSS variable.
 * @availableWhen borderRadius instrumentMode==true
 * @property priority - Color priority: enhanced uses blue instrument colors for bar fill and setpoint
 * @property fillMode - Fill visualization mode: fill or tint
 * @availableWhen fillMode hasBar==true && value!=undefined
 * @property fillMin - Minimum fill value for tint mode (defaults to 0)
 * @availableWhen fillMin hasBar==true && value!=undefined
 * @property fillMax - Maximum fill value for tint mode (defaults to value)
 * @availableWhen fillMax hasBar==true && value!=undefined
 * @property value - Current value (bar fill level)
 * @property state - Instrument state (affects colors and some marker behavior)
 * @property advicePosition - Advice overlay positioning: center (in bar), inner (covers minor ticks), outer (no overlap)
 * @availableWhen advicePosition hasBar==true
 * @property advices - Advice/alert overlays with state and positioning.
 *   When undefined or empty, no advice shown.
 * @property highlightCurrentValue - When true, displays a dot indicator at the current value position.
 *   The dot is rendered in the scale band, touching its inner edge (towards the chart).
 *   This provides an alternative to bar fill for highlighting the current value.
 * @fires {CustomEvent} scale-dimensions-changed - Fired when the scale's computed layout thickness changes; a parent chart listens for this to reserve space for the scale. It bubbles to the chart slot the scale sits in and does not leave the shadow root around it.
 * @beta
 */
@customElement('obc-bar-horizontal')
export class ObcBarHorizontal extends AdviceMixin(
  SetpointMixin(LitElement, {
    defaultDeadband: 1,
  })
) {
  @property({type: Number}) minValue = 0;
  @property({type: Number}) maxValue = 100;
  @property({type: Boolean}) reverse = false;

  @property({type: Number}) width = 320;

  @property({type: Number}) paddingLeft: number =
    CHART_DIMENSIONS.CANVAS_PADDING;

  @property({type: Number}) paddingRight: number =
    CHART_DIMENSIONS.CANVAS_PADDING;

  @property({type: String}) side: ExternalScaleSide = ExternalScaleSide.bottom;

  @property({type: Boolean})
  fixedAspectRatio = false;

  @property({type: Number})
  scaleReferenceSize = 384;

  @state()
  private _scale = 1;

  /** The last render's layout inputs, for the scale measurement. */
  private _layoutConfig?: ExternalScaleLayoutConfig;

  /** The drawing's height in viewBox units at a scale: the advice column is pixels, so it depends on it. */
  private _thicknessAt = (scale: number): number =>
    this._layoutConfig
      ? computeExternalScaleLayout({
          ...this._layoutConfig,
          fixedAspectRatioScale: scale,
        }).thickness
      : 0;

  // ResizeController automatically subscribes/unsubscribes based on component lifecycle
  // @ts-expect-error - Controller is used for side effects, not accessed directly
  private _resizeController = new ResizeController(this, {
    callback: (entries) => {
      if (!this.fixedAspectRatio) return;

      const entry = entries[0];
      if (!entry) return;

      this._scale = computeFixedAspectRatioScale({
        orientation: ExternalScaleOrientation.horizontal,
        containerMainAxisSize: entry.contentRect.width,
        containerCrossAxisSize: entry.contentRect.height,
        scaleReferenceSize: this.scaleReferenceSize,
        viewBoxThickness: this._thicknessAt,
      });

      // Report scaled dimensions to parent chart
      this.reportDimensions();
    },
  });

  // Bands (thickness)
  @property({type: Boolean, attribute: false}) hasScale = true;
  @property({type: Boolean, attribute: false}) showLabels = true;
  @property({type: Boolean}) showMainTickmarkLabels = false;
  @property({type: Boolean}) hasBar = false;
  @property({type: Boolean})
  scaleBackground = false;
  @property({type: String})
  barContainerStyle?: BarContainerStyle = undefined;
  @property({type: Number}) barThickness = 24;
  @property({type: Number}) tickThickness = 24;
  @property({type: Number}) labelThickness = 60;

  // Tick configuration
  @property({type: Array, attribute: false}) mainTickmarks?: number[] = [];
  @property({type: Number}) primaryTickmarkInterval?: number = undefined;
  @property({type: Number}) secondaryTickmarkInterval?: number = undefined;
  @property({type: Number}) tertiaryTickmarkInterval?: number = undefined;
  @property({type: String}) scaleType: ScaleType = ScaleType.regular;
  @property({type: String}) frameStyle: FrameStyle = FrameStyle.regular;
  @property({type: String})
  borderRadiusPosition?: BorderRadiusPosition = undefined;

  @property({type: Boolean})
  instrumentMode = false;

  @property({type: Number})
  borderRadius?: number = undefined;

  @state()
  private _computedBorderRadius?: number;

  private _borderRadiusObserver?: MutationObserver;

  // @ts-expect-error - Controller is used for side effects, not accessed directly
  private _borderRadiusResizeController = new ResizeController(this, {
    callback: () => {
      // Skip CSS variable reading in instrument mode
      if (!this.instrumentMode) {
        this._refreshBorderRadiusFromCssVar();
      }
    },
  });

  // Values
  @property({type: String}) priority: Priority = Priority.regular;
  @property({type: String}) fillMode: FillMode = FillMode.fill;
  @property({type: Number}) fillMin?: number = undefined;
  @property({type: Number}) fillMax?: number = undefined;
  @property({type: Number}) value?: number = undefined;

  @property({type: String}) state: InstrumentState = InstrumentState.active;

  // Advice
  @property({type: String}) advicePosition: AdvicePosition =
    AdvicePosition.inner;
  // Mask ids are document-scoped, so each scale names its own.
  private readonly _adviceMaskPrefix = nextAdviceMaskId('bar');

  @property({type: Boolean}) highlightCurrentValue = false;

  override render() {
    // When fixedAspectRatio is true, use scaleReferenceSize for the viewBox length.
    // This makes the SVG render at the "design reference size" and then scale
    // proportionally to fit the actual container via preserveAspectRatio="xMidYMid meet".
    // The _scale CSS variable counter-scales text labels to maintain constant visual size.
    const effectiveLength = this.fixedAspectRatio
      ? this.scaleReferenceSize
      : this.width;

    // The parent chart component (chart-line-base) calculates and passes the correct
    // viewBox padding values when fixedAspectRatioScaling is enabled. The padding is
    // pre-scaled to: basePadding * scaleReferenceSize / referenceWidth
    // This ensures the visual padding matches the chart's Canvas padding at any aspect ratio.

    const config: ExternalScaleConfig = {
      orientation: ExternalScaleOrientation.horizontal,
      side: this.side,
      length: effectiveLength,
      paddingStart: this.paddingLeft,
      paddingEnd: this.paddingRight,
      minValue: this.minValue,
      maxValue: this.maxValue,
      reverse: this.reverse,
      hasScale: this.hasScale,
      labels: this.showLabels,
      mainTickmarkLabels: this.showMainTickmarkLabels,
      hasBar: this.hasBar,
      scaleBackground: this.scaleBackground,
      barContainerStyle: this.barContainerStyle,
      barThickness: this.barThickness,
      tickThickness: this.tickThickness,
      labelThickness: this.labelThickness,
      borderRadius: this._getEffectiveBorderRadius(),
      mainTickmarks: this.mainTickmarks,
      primaryTickmarkInterval: this.primaryTickmarkInterval,
      secondaryTickmarkInterval: this.secondaryTickmarkInterval,
      tertiaryTickmarkInterval: this.tertiaryTickmarkInterval,
      scaleType: this.scaleType,
      frameStyle: this.frameStyle,
      borderRadiusPosition: this.borderRadiusPosition,
      priority: this.priority,
      setpointOverride: this.setpointOverride,
      fillMode: this.fillMode,
      fillMin: this.fillMin,
      fillMax: this.fillMax,
      value: this.value,
      setpoint: this.setpoint,
      newSetpoint: this.newSetpoint,
      atSetpoint: this.atSetpoint,
      autoAtSetpoint: this.autoAtSetpoint,
      autoAtSetpointDeadband: this.autoAtSetpointDeadband,
      setpointAtZeroDeadband: this.setpointAtZeroDeadband,
      animateSetpoint: this.animateSetpoint,
      departingNewSetpoint: this.departingNewSetpoint,
      state: this.state,
      touching: this.touching,
      advicePosition: this.advicePosition,
      advices: this.advices,
      adviceTrigger: this.adviceTrigger,
      adviceEmphasis: this.adviceEmphasis,
      adviceMaskPrefix: this._adviceMaskPrefix,
      fixedAspectRatio: this.fixedAspectRatio,
      fixedAspectRatioScale: this.fixedAspectRatio ? this._scale : 1,
      instrumentMode: this.instrumentMode,
      highlightCurrentValue: this.highlightCurrentValue,
    };

    const layoutConfig = toExternalScaleLayoutConfig(config);
    const layout = computeExternalScaleLayout(layoutConfig);
    this._layoutConfig = layoutConfig;

    const parts = renderExternalScale(config);

    const viewBox = computeExternalScaleViewBox(
      {orientation: config.orientation, length: effectiveLength},
      layout
    );
    const preserveAspectRatio = this.fixedAspectRatio
      ? 'xMidYMid meet'
      : 'none';

    return html`
      <svg
        width=${this.fixedAspectRatio ? '100%' : `${this.width}px`}
        height=${this.fixedAspectRatio ? '100%' : `${viewBox.height}px`}
        viewBox="${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}"
        preserveAspectRatio="${preserveAspectRatio}"
        style="--scale: ${this.fixedAspectRatio ? this._scale : 1};"
        part="svg"
      >
        ${parts.barContainer} ${parts.barFill} ${parts.scaleBackground}
        ${parts.tickmarks} ${parts.labels} ${parts.adviceOverlays}
        ${parts.currentValueDot} ${parts.setpoint}
      </svg>
    `;
  }

  override updated(changed: PropertyValues) {
    super.updated(changed);

    if (changed.has('scaleType')) {
      this._refreshBorderRadiusFromCssVar();
    }

    // Update host styles when fixedAspectRatio changes
    if (changed.has('fixedAspectRatio')) {
      if (this.fixedAspectRatio) {
        this._applyFixedAspectRatioStyles();
        // Force initial scale calculation based on current size
        this._updateScaleFromCurrentSize();
      } else {
        this._removeFixedAspectRatioStyles();
        this._scale = 1;
      }
    }

    // Also recalculate scale when scaleReferenceSize changes
    if (changed.has('scaleReferenceSize') && this.fixedAspectRatio) {
      this._updateScaleFromCurrentSize();
    }

    // Report dimensions to parent chart when layout-affecting properties change.
    // In fixedAspectRatio mode, resize events also trigger reportDimensions() via ResizeController.
    // In regular mode, we report on every update to keep parent chart in sync.
    // Layout-affecting properties change the computed thickness and must notify the parent
    // even in fixedAspectRatio mode to keep chart padding accurate.
    const layoutChanged =
      changed.has('side') ||
      changed.has('showLabels') ||
      changed.has('showMainTickmarkLabels') ||
      changed.has('hasScale') ||
      changed.has('hasBar') ||
      changed.has('barThickness') ||
      changed.has('tickThickness') ||
      changed.has('labelThickness') ||
      changed.has('scaleType') ||
      changed.has('borderRadiusPosition') ||
      changed.has('borderRadius') ||
      changed.has('advices') ||
      changed.has('advicePosition') ||
      this.setpointPresenceChanged(changed);

    if (!this.fixedAspectRatio || layoutChanged) {
      // A thinner or thicker drawing under the same box changes the painted
      // scale without a resize event.
      if (this.fixedAspectRatio) this._measureScale();
      this.reportDimensions();
    }
  }

  /**
   * Report scale dimensions to parent chart component.
   * When fixedAspectRatio=true, reports the actual visual (scaled) thickness
   * so the chart can correctly reserve space for the scale.
   * When fixedAspectRatio=false, reports the base/unscaled thickness.
   */
  private reportDimensions() {
    const effectiveBarThickness = computeExternalScaleEffectiveBarThickness({
      hasBar: this.hasBar,
      barThickness: this.barThickness,
      borderRadius: this._getEffectiveBorderRadius(),
      scaleType: this.scaleType,
    });

    // Use scaleReferenceSize for layout calculation when in fixedAspectRatio mode
    // This ensures consistent layout dimensions based on the design reference size
    const effectiveLength = this.fixedAspectRatio
      ? this.scaleReferenceSize
      : this.width;

    const baseDimensions = computeScaleDimensionsForReport({
      orientation: ExternalScaleOrientation.horizontal,
      side: this.side,
      hasBar: this.hasBar,
      hasScale: this.hasScale,
      labels: this.showLabels,
      barThickness: effectiveBarThickness,
      tickThickness: this.tickThickness,
      labelThickness: this.labelThickness,
      length: effectiveLength,
      scaleType: this.scaleType,
      advicePosition: this.advicePosition,
      hasAdvice: !!this.advices && this.advices.length > 0,
      hasAdviceIcon: !!this.advices?.some((a) => a.showIcon),
      hasSetpoint:
        this.setpoint !== undefined ||
        this.newSetpoint !== undefined ||
        this.departingNewSetpoint !== undefined,
      fixedAspectRatioScale: this.fixedAspectRatio ? this._scale : 1,
    });

    // When fixedAspectRatio=true, the SVG scales proportionally via preserveAspectRatio="meet".
    // The visual thickness = baseThickness × scale, where scale = containerSize / scaleReferenceSize.
    // Report the actual visual thickness so the chart can reserve the correct space.
    const dimensions = this.fixedAspectRatio
      ? {
          ...baseDimensions,
          thickness: Math.round(baseDimensions.thickness * this._scale),
        }
      : baseDimensions;

    this.dispatchEvent(
      new CustomEvent('scale-dimensions-changed', {
        detail: dimensions,
        bubbles: true,
      })
    );
  }

  protected override createRenderRoot() {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Only read from CSS variable and observe changes when not in instrument mode
    if (!this.instrumentMode) {
      this._refreshBorderRadiusFromCssVar();
      this._startBorderRadiusObserver();
    }

    // Ensure the element fills its container when in fixedAspectRatio mode
    // Custom elements are display:inline by default, which doesn't work for percentage-based sizing
    if (this.fixedAspectRatio) {
      this._applyFixedAspectRatioStyles();
    }
  }

  override disconnectedCallback(): void {
    this._borderRadiusObserver?.disconnect();
    this._borderRadiusObserver = undefined;
    super.disconnectedCallback();
  }

  private _startBorderRadiusObserver(): void {
    this._borderRadiusObserver?.disconnect();

    this._borderRadiusObserver = startExternalScaleBorderRadiusObserver(
      this,
      () => this._refreshBorderRadiusFromCssVar()
    );
  }

  /**
   * Apply CSS styles needed for fixedAspectRatio mode.
   * Custom elements are display:inline by default, which doesn't work with percentage-based sizing.
   * We need display:block and width:100% to fill the slot container.
   */
  private _applyFixedAspectRatioStyles(): void {
    this.style.display = 'block';
    this.style.width = '100%';
    this.style.height = 'auto';
  }

  /**
   * Remove fixed aspect ratio styles when switching back to pixel mode.
   */
  private _removeFixedAspectRatioStyles(): void {
    this.style.display = '';
    this.style.width = '';
    this.style.height = '';
  }

  /** Reads the host's content box into the scale; false while the host has no size yet. */
  private _measureScale(): boolean {
    const {width, height} = readContentBox(this);
    if (width <= 0) return false;
    this._scale = computeFixedAspectRatioScale({
      orientation: ExternalScaleOrientation.horizontal,
      containerMainAxisSize: width,
      containerCrossAxisSize: height,
      scaleReferenceSize: this.scaleReferenceSize,
      viewBoxThickness: this._thicknessAt,
    });
    return true;
  }

  /**
   * Calculate scale based on current element size.
   * Called when fixedAspectRatio is enabled or scaleReferenceSize changes.
   */
  private _updateScaleFromCurrentSize(): void {
    // Use requestAnimationFrame to ensure layout is complete
    requestAnimationFrame(() => {
      if (this._measureScale()) {
        this.requestUpdate();
        // Report updated dimensions to parent (matches pattern in ResizeController and _refreshBorderRadiusFromCssVar)
        this.reportDimensions();
      }
    });
  }

  private _refreshBorderRadiusFromCssVar(): void {
    // Skip CSS variable reading in instrument mode
    if (this.instrumentMode) return;

    const next = readExternalScaleBorderRadiusPx(this, this.scaleType);

    if (this._computedBorderRadius !== next) {
      this._computedBorderRadius = next;
    }

    // In fixed-aspect-ratio mode, recompute scale when border radius changes
    // (border radius affects effective bar thickness and therefore viewBox)
    if (this.fixedAspectRatio && this._measureScale()) {
      this.reportDimensions();
    }
  }

  /**
   * Get the effective border radius to use.
   * In instrument mode: use explicit borderRadius prop or default based on scaleType.
   * In normal mode: use CSS variable computed value.
   */
  private _getEffectiveBorderRadius(): number {
    if (this.instrumentMode) {
      // In instrument mode, use explicit value or default
      if (this.borderRadius !== undefined) {
        return this.borderRadius;
      }
      // Default: 8px for regular, 4px for condensed
      return this.scaleType === ScaleType.condensed ? 4 : 8;
    }
    // Normal mode: use CSS variable computed value
    return (
      this._computedBorderRadius ??
      (this.scaleType === ScaleType.condensed ? 4 : 8)
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-bar-horizontal': ObcBarHorizontal;
  }
}
