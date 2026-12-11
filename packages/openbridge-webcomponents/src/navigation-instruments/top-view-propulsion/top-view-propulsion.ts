import {html, svg, LitElement, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import type {PropertyValues} from 'lit';
import {ResizeController} from '@lit-labs/observers/resize-controller.js';
import {
  applyPinnedHostSize,
  computeRadialFrame,
  estimateLabelWidthPx,
  measureContainerPx,
  observeInnerBox,
  type RadialFrame,
} from '../../svghelpers/radial-frame.js';
import {InstrumentState, Priority} from '../types.js';
import {SetpointBundle} from '../../svghelpers/setpoint-bundle.js';
import '../watch/watch.js';
import {
  OUTER_RING_RADIUS,
  WatchCircleType,
  type WatchBarArea,
  type WatchNeedle,
} from '../watch/watch.js';
import {
  BAND_INNER_RADIUS,
  LANE_DIVIDER_RADIUS,
  LANE_DIVIDER_WIDTH,
  PRIMARY_SUBBAND_INNER_RADIUS,
  PRIMARY_SUBBAND_NEEDLE_LENGTH,
  arcPath,
  renderSecondaryLine,
} from '../watch/secondary-lane.js';
import {Tickmark, TickmarkStyle, TickmarkType} from '../watch/tickmark.js';
import {PropellerImage, propellerImages} from '../watch/propeller.js';
import {customElement} from '../../decorator.js';
import {
  hasPortStarboardElement,
  PORT_STARBOARD_DEFAULT_ELEMENTS,
  PortStarboardSides,
  PortStarboardElement,
  PortStarboardRole,
  type PortStarboardSign,
  portStarboardSignOf,
  resolvePortStarboardColor,
} from '../../svghelpers/port-starboard.js';
import componentStyle from './top-view-propulsion.css?inline';
import {clamp} from '../../svghelpers/math.js';

export enum TopViewPropulsionType {
  power = 'power',
  pitchRpm = 'pitch-rpm',
}

const FULL_CIRCLE_END_ANGLE = 359.999;
const LOADING_ARC_RADIUS = (OUTER_RING_RADIUS + 320 / 2) / 2;
const PROPELLER_SCALE = 224 / 160;

function percentToAngle(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return clamp(value, -100, 100) * 1.8;
}

/**
 * Top View Propulsion - a propulsion gauge on a circular watch face with a
 * top-view propeller in the center.
 *
 * ## Features / Variants
 * - `power` type: signed percent value shown as a tinted arc on the inner
 *   track from the thick zero line, with a needle at the arc end.
 * - `pitch-rpm` type: rpm on the primary track (same rendering as power)
 *   plus pitch as a thin secondary arc at the track's inner edge with its
 *   own zero mark and end nub.
 * - Interchangeable center propeller art (`PropellerImage`).
 * - Full setpoint support (marker, adjustment preview, at-setpoint states)
 *   for the primary axis (power or rpm).
 * - Loading progress arc on the outer ring while `state` is `loading`.
 *
 * ## Usage Guidelines
 * Use for a propulsion unit overview. For an azimuthing unit with a
 * direction bar, use `obc-azimuth-thruster` instead.
 *
 * @base-width: 384px
 * @base-height: 384px
 *
 * @property power - Signed power in percent: 0 at the top, positive clockwise, ±100% = ±180°.
 * @availableWhen power type==power
 * @availableWhen powerSetpoint type==power
 * @availableWhen newPowerSetpoint type==power && powerSetpoint!=undefined
 * @availableWhen atPowerSetpoint type==power && powerSetpoint!=undefined && autoAtPowerSetpoint==false
 * @availableWhen powerSetpointAtZeroDeadband type==power && powerSetpoint!=undefined
 * @availableWhen powerSetpointOverride type==power && powerSetpoint!=undefined
 * @availableWhen autoAtPowerSetpoint type==power && powerSetpoint!=undefined
 * @availableWhen autoAtPowerSetpointDeadband type==power && powerSetpoint!=undefined && autoAtPowerSetpoint==true
 * @property rpm - Signed rpm in percent of the maximum: 0 at the top, positive clockwise,
 *   ±100% = ±180°. Shown on the primary track.
 * @availableWhen rpm type==pitch-rpm
 * @availableWhen rpmSetpoint type==pitch-rpm
 * @availableWhen newRpmSetpoint type==pitch-rpm && rpmSetpoint!=undefined
 * @availableWhen atRpmSetpoint type==pitch-rpm && rpmSetpoint!=undefined && autoAtRpmSetpoint==false
 * @availableWhen rpmSetpointAtZeroDeadband type==pitch-rpm && rpmSetpoint!=undefined
 * @availableWhen rpmSetpointOverride type==pitch-rpm && rpmSetpoint!=undefined
 * @availableWhen autoAtRpmSetpoint type==pitch-rpm && rpmSetpoint!=undefined
 * @availableWhen autoAtRpmSetpointDeadband type==pitch-rpm && rpmSetpoint!=undefined && autoAtRpmSetpoint==true
 * @property pitch - Signed pitch in percent: 0 at the top, positive clockwise, ±100% = ±180°.
 *   Shown as the thin secondary arc.
 * @availableWhen pitch type==pitch-rpm
 * @availableWhen touching powerSetpoint!=undefined || rpmSetpoint!=undefined
 * @availableWhen animateSetpoint powerSetpoint!=undefined || rpmSetpoint!=undefined
 * @property loading - Loading progress in percent, shown as an arc on the outer ring.
 * @availableWhen loading state==loading
 * @property primaryTickmarkInterval - Interval (in degrees) for primary tickmarks.
 *   When undefined or <= 0, no primary tickmarks are shown (only the zero line).
 * @property secondaryTickmarkInterval - Interval (in degrees) for secondary tickmarks.
 *   When undefined or <= 0, no secondary tickmarks are shown.
 * @property tertiaryTickmarkInterval - Interval (in degrees) for tertiary tickmarks.
 *   When undefined or <= 0, no tertiary tickmarks are shown.
 * @property faceDiameter - Outer-ring diameter in CSS pixels. When set, the instrument renders at a
 *   fixed intrinsic size derived from the ring, arc shape and label reserve —
 *   so instruments sharing the same value have identical ring circumference
 *   regardless of label width or arc extent (like obc-donut-chart's
 *   fixedHeight). When unset (default), the instrument fills its container.
 * @property portStarboard - Enables the maritime PORT/STBD (red/green) color mode: positive values
 *   render green, negative red. The face is not tinted.
 * @property portStarboardElements - Which parts take part while `portStarboard` is on.
 *   Defaults to everything except the setpoint. `face` has no effect here.
 * @availableWhen portStarboardElements portStarboard==true
 * @property portStarboardSides - Which halves the region tints paint while `portStarboard` is on.
 * @availableWhen portStarboardSides portStarboard==true
 * @experimental The API of this component is under design review and may
 * change in a future release.
 */
@customElement('obc-top-view-propulsion')
export class ObcTopViewPropulsion extends LitElement {
  @property({type: String}) type: TopViewPropulsionType =
    TopViewPropulsionType.power;

  @property({type: Boolean}) portStarboard = false;
  @property({type: Array, attribute: false})
  portStarboardElements: PortStarboardElement[] = [
    ...PORT_STARBOARD_DEFAULT_ELEMENTS,
  ];
  @property({type: String}) portStarboardSides: PortStarboardSides =
    PortStarboardSides.both;

  @property({type: Number}) power = 0;
  @property({type: Number}) powerSetpoint: number | undefined;
  @property({type: Number}) newPowerSetpoint: number | undefined;
  @property({type: Boolean}) atPowerSetpoint = false;
  @property({type: Number}) powerSetpointAtZeroDeadband = 0.1;
  @property({type: Boolean}) powerSetpointOverride = false;
  @property({type: Boolean, attribute: false}) autoAtPowerSetpoint = true;
  @property({type: Number}) autoAtPowerSetpointDeadband = 1;

  @property({type: Number}) rpm = 0;
  @property({type: Number}) rpmSetpoint: number | undefined;
  @property({type: Number}) newRpmSetpoint: number | undefined;
  @property({type: Boolean}) atRpmSetpoint = false;
  @property({type: Number}) rpmSetpointAtZeroDeadband = 0.1;
  @property({type: Boolean}) rpmSetpointOverride = false;
  @property({type: Boolean, attribute: false}) autoAtRpmSetpoint = true;
  @property({type: Number}) autoAtRpmSetpointDeadband = 1;

  @property({type: Number}) pitch = 0;

  @property({type: Boolean}) touching = false;
  @property({type: Boolean}) animateSetpoint = false;

  @property({type: String}) state: InstrumentState = InstrumentState.active;
  @property({type: String}) priority: Priority = Priority.regular;
  @property({type: Number}) loading = 0;

  @property({type: Number}) primaryTickmarkInterval: number | undefined = 90;
  @property({type: Number}) secondaryTickmarkInterval: number | undefined =
    undefined;
  @property({type: Number}) tertiaryTickmarkInterval: number | undefined =
    undefined;
  @property({type: Boolean}) showLabels = false;
  @property({type: Boolean}) tickmarksInside = false;
  @property({type: String}) tickmarkStyle: TickmarkStyle =
    TickmarkStyle.regular;
  @property({type: Boolean, attribute: false}) hasLabelSpacer = true;

  @property({type: String}) propeller: PropellerImage =
    PropellerImage.fourBlade;

  @property({type: Number, attribute: 'face-diameter'})
  faceDiameter: number | undefined;

  private _powerSp = new SetpointBundle({
    defaultDeadband: 1,
    defaultZeroDeadband: 0.1,
    onAnimationEnd: () => this.requestUpdate(),
  });
  private _rpmSp = new SetpointBundle({
    defaultDeadband: 1,
    defaultZeroDeadband: 0.1,
    onAnimationEnd: () => this.requestUpdate(),
  });

  private _frame: RadialFrame | undefined;
  private _hostSizePinned = false;
  private _resizeController = new ResizeController(this, {});

  override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    observeInnerBox(this._resizeController, this.renderRoot);
  }

  override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this._powerSp.sync({
      setpoint: this.powerSetpoint,
      newSetpoint: this.newPowerSetpoint,
      atSetpoint: this.atPowerSetpoint,
      touching: this.touching,
      autoAtSetpoint: this.autoAtPowerSetpoint,
      autoAtSetpointDeadband: this.autoAtPowerSetpointDeadband,
      setpointAtZeroDeadband: this.powerSetpointAtZeroDeadband,
      setpointOverride: this.powerSetpointOverride,
      animateSetpoint: this.animateSetpoint,
    });
    this._rpmSp.sync({
      setpoint: this.rpmSetpoint,
      newSetpoint: this.newRpmSetpoint,
      atSetpoint: this.atRpmSetpoint,
      touching: this.touching,
      autoAtSetpoint: this.autoAtRpmSetpoint,
      autoAtSetpointDeadband: this.autoAtRpmSetpointDeadband,
      setpointAtZeroDeadband: this.rpmSetpointAtZeroDeadband,
      setpointOverride: this.rpmSetpointOverride,
      animateSetpoint: this.animateSetpoint,
    });
  }

  private get isPitchRpm(): boolean {
    return this.type === TopViewPropulsionType.pitchRpm;
  }

  /**
   * The centre carries the propeller art, so the face is never tinted.
   */
  private get watchPortStarboardElements(): PortStarboardElement[] {
    return this.portStarboardElements.filter(
      (element) => element !== PortStarboardElement.face
    );
  }

  /** Direction of this instrument's own value, for `portStarboardSides="active"`. */
  private get portStarboardValueSign(): PortStarboardSign {
    return portStarboardSignOf(this.primaryValue);
  }

  /** Setpoint-marker sign, gated on the `setpoint` element opt-in. */
  private get setpointPortStarboardSign(): PortStarboardSign {
    return hasPortStarboardElement(
      this.portStarboard,
      this.portStarboardElements,
      PortStarboardElement.setpoint
    )
      ? portStarboardSignOf(this.primaryValue)
      : 0;
  }

  /**
   * Resolve one element's PORT/STBD color, or `undefined` to keep the
   * priority-derived color. `neutralDark` is off: this instrument keeps its
   * priority color at zero rather than dropping to gray.
   */
  private portStarboardColorFor(
    element: PortStarboardElement,
    role: PortStarboardRole,
    value: number
  ): string | undefined {
    return resolvePortStarboardColor({
      enabled: this.portStarboard,
      elements: this.portStarboardElements,
      element,
      role,
      sign: portStarboardSignOf(value),
    });
  }

  private get primaryValue(): number {
    return this.isPitchRpm ? this.rpm : this.power;
  }

  private get primarySp(): SetpointBundle {
    return this.isPitchRpm ? this._rpmSp : this._powerSp;
  }

  private get primarySetpoint(): number | undefined {
    return this.isPitchRpm ? this.rpmSetpoint : this.powerSetpoint;
  }

  private get primaryNewSetpoint(): number | undefined {
    return this.isPitchRpm ? this.newRpmSetpoint : this.newPowerSetpoint;
  }

  private get primaryZeroDeadband(): number {
    return this.isPitchRpm
      ? this.rpmSetpointAtZeroDeadband
      : this.powerSetpointAtZeroDeadband;
  }

  private get primarySetpointOverride(): boolean {
    return this.isPitchRpm
      ? this.rpmSetpointOverride
      : this.powerSetpointOverride;
  }

  override updated(changed: PropertyValues): void {
    super.updated(changed);
    this._hostSizePinned = applyPinnedHostSize(
      this,
      this._frame,
      this._hostSizePinned
    );
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._powerSp.dispose();
    this._rpmSp.dispose();
  }

  private get isActive(): boolean {
    return (
      this.state !== InstrumentState.loading &&
      this.state !== InstrumentState.off
    );
  }

  private get isEnhanced(): boolean {
    return this.priority === Priority.enhanced;
  }

  private getTickmarks(): Tickmark[] {
    const tickmarks: Tickmark[] = [];
    const skipAngles: number[] = [];

    const labelText = (angle: number): string | undefined => {
      if (!this.showLabels) return undefined;
      return angle <= 180 ? `${angle}` : `${angle - 360}`;
    };

    tickmarks.push({
      angle: 0,
      type: TickmarkType.zeroLineThick,
      text: this.showLabels ? '0' : undefined,
      color:
        this.isActive && this.isEnhanced
          ? 'var(--instrument-enhanced-tertiary-color)'
          : undefined,
    });
    skipAngles.push(0);

    const addInterval = (
      interval: number | undefined,
      type: TickmarkType,
      withLabels = false
    ) => {
      if (interval === undefined || interval <= 0 || !Number.isFinite(interval))
        return;
      for (let i = interval; i < 360; i += interval) {
        if (skipAngles.includes(i)) continue;
        tickmarks.push({
          angle: i,
          type,
          text: withLabels ? labelText(i) : undefined,
        });
        skipAngles.push(i);
      }
    };

    addInterval(this.primaryTickmarkInterval, TickmarkType.primary, true);
    addInterval(this.secondaryTickmarkInterval, TickmarkType.secondary);
    addInterval(this.tertiaryTickmarkInterval, TickmarkType.tertiary);

    return tickmarks;
  }

  private getBarAreas(): WatchBarArea[] {
    const areas: WatchBarArea[] = [
      {
        startAngle: 0,
        endAngle: FULL_CIRCLE_END_ANGLE,
        fillColor: 'var(--instrument-frame-secondary-color)',
      },
    ];
    const valueAngle = percentToAngle(this.primaryValue);
    if (this.isActive && Math.abs(valueAngle) > 0.1) {
      areas.push({
        startAngle: Math.min(0, valueAngle),
        endAngle: Math.max(0, valueAngle),
        fillColor:
          this.portStarboardColorFor(
            PortStarboardElement.bar,
            PortStarboardRole.tertiary,
            this.primaryValue
          ) ??
          (this.isEnhanced
            ? 'var(--instrument-enhanced-tertiary-color)'
            : 'var(--instrument-regular-tertiary-color)'),
        innerRadius: this.isPitchRpm ? PRIMARY_SUBBAND_INNER_RADIUS : undefined,
      });
    }
    return areas;
  }

  private getNeedles(): WatchNeedle[] {
    const fill = !this.isActive
      ? 'var(--instrument-frame-tertiary-color)'
      : (this.portStarboardColorFor(
          PortStarboardElement.needle,
          PortStarboardRole.secondary,
          this.primaryValue
        ) ??
        (this.isEnhanced
          ? 'var(--instrument-enhanced-secondary-color)'
          : 'var(--instrument-regular-secondary-color)'));
    const stroke = !this.isActive
      ? 'var(--border-silhouette-color)'
      : (this.portStarboardColorFor(
          PortStarboardElement.needle,
          PortStarboardRole.tertiary,
          this.primaryValue
        ) ??
        (this.isEnhanced
          ? 'var(--instrument-enhanced-tertiary-color)'
          : 'var(--instrument-regular-tertiary-color)'));
    return [
      {
        angle: percentToAngle(this.primaryValue),
        fillColor: fill,
        strokeColor: stroke,
        length: this.isPitchRpm ? PRIMARY_SUBBAND_NEEDLE_LENGTH : undefined,
      },
    ];
  }

  private get secondaryColor(): string {
    if (!this.isActive) {
      return 'var(--instrument-frame-tertiary-color)';
    }
    const portStarboard = this.portStarboardColorFor(
      PortStarboardElement.bar,
      PortStarboardRole.secondary,
      this.pitch
    );
    if (portStarboard) return portStarboard;
    return this.isEnhanced
      ? 'var(--instrument-enhanced-secondary-color)'
      : 'var(--instrument-regular-secondary-color)';
  }

  private renderSecondaryArc() {
    if (!this.isPitchRpm) {
      return nothing;
    }
    const divider = svg`<circle
      r=${LANE_DIVIDER_RADIUS}
      fill="none"
      stroke="var(--instrument-frame-primary-color)"
      stroke-width=${LANE_DIVIDER_WIDTH}
    ></circle>`;
    const pitchAngle = this.isActive ? percentToAngle(this.pitch) : 0;
    return svg`
      ${divider}
      ${renderSecondaryLine({
        originAngle: 0,
        endAngle: pitchAngle,
        color: this.secondaryColor,
      })}
    `;
  }

  private renderLoadingArc() {
    if (this.state !== InstrumentState.loading || this.loading <= 0) {
      return nothing;
    }
    const endAngle = percentToAngle(Math.abs(this.loading)) * 2;
    return svg`<path
      d=${arcPath(LOADING_ARC_RADIUS, 0, Math.min(endAngle, FULL_CIRCLE_END_ANGLE))}
      fill="none"
      stroke=${
        this.isEnhanced
          ? 'var(--instrument-enhanced-secondary-color)'
          : 'var(--instrument-regular-secondary-color)'
      }
      stroke-width="8"
      stroke-linecap="round"
    ></path>`;
  }

  /**
   * Thin outline on the track band's inner edge, always shown per the
   * design's track face. Drawn on the overlay because the watch paints its
   * band bars over the ring circles, which would swallow a watch-side line.
   */
  private renderInnerRingLine() {
    return svg`<circle
      r=${BAND_INNER_RADIUS}
      fill="none"
      stroke="var(--instrument-frame-tertiary-color)"
      stroke-width="1"
      vector-effect="non-scaling-stroke"
    ></circle>`;
  }

  private renderPropeller() {
    return svg`<g transform="scale(${PROPELLER_SCALE}) translate(-80 -80)">${
      propellerImages[this.propeller]
    }</g>`;
  }

  override render() {
    const tickmarks = this.getTickmarks();

    const frame = computeRadialFrame({
      basePadding: this.hasLabelSpacer ? 24 : 16,
      labelWidthPx:
        this.hasLabelSpacer && !this.tickmarksInside
          ? estimateLabelWidthPx(tickmarks.map((t) => t.text))
          : 0,
      containerPx: measureContainerPx(this),
      faceDiameter: this.faceDiameter,
    });
    this._frame = frame;
    const shownTickmarks = frame.labelsHidden
      ? tickmarks.map((t) => ({...t, text: undefined}))
      : tickmarks;

    const setpointAngle =
      this.primarySetpoint !== undefined
        ? percentToAngle(this.primarySetpoint)
        : undefined;
    const newSetpointAngle =
      this.primaryNewSetpoint !== undefined
        ? percentToAngle(this.primaryNewSetpoint)
        : undefined;

    return html`
      <div class="container">
        <obc-watch
          .touching=${this.touching}
          .arcFrame=${frame}
          .watchCircleType=${WatchCircleType.double}
          .tickmarks=${shownTickmarks}
          .state=${this.state}
          .priority=${this.priority}
          .barAreas=${this.getBarAreas()}
          .needles=${this.getNeedles()}
          .angleSetpoint=${setpointAngle}
          .newAngleSetpoint=${newSetpointAngle}
          .atAngleSetpoint=${this.primarySp.computeAtSetpoint(
            this.primaryValue
          )}
          .angleSetpointAtZeroDeadband=${this.primaryZeroDeadband * 1.8}
          .setpointOverride=${this.primarySetpointOverride}
          .animateSetpoint=${this.animateSetpoint}
          .tickmarksInside=${this.tickmarksInside}
          .tickmarkStyle=${this.tickmarkStyle}
          .portStarboard=${this.portStarboard}
          .portStarboardElements=${this.watchPortStarboardElements}
          .portStarboardSides=${this.portStarboardSides}
          .portStarboardValueSign=${this.portStarboardValueSign}
          .setpointPortStarboardSign=${this.setpointPortStarboardSign}
        ></obc-watch>
        <svg viewBox=${frame.viewBox} xmlns="http://www.w3.org/2000/svg">
          ${this.renderInnerRingLine()} ${this.renderLoadingArc()}
          ${this.renderSecondaryArc()} ${this.renderPropeller()}
        </svg>
      </div>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-top-view-propulsion': ObcTopViewPropulsion;
  }
}
