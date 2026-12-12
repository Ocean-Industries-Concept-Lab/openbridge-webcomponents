import {LitElement, PropertyValues, css, html, nothing, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {ResizeController} from '@lit-labs/observers/resize-controller.js';
import {
  applyPinnedHostSize,
  computeRadialFrame,
  estimateLabelWidthPx,
  measureContainerPx,
  observeInnerBox,
  type RadialFrame,
} from '../../svghelpers/radial-frame.js';
import {Tickmark, TickmarkStyle, TickmarkType} from '../watch/tickmark.js';
import {WatchCircleType} from '../watch/watch.js';
import {AdviceMixin, syncAdviceAlias} from '../../svghelpers/advice-mixin.js';
import type {AdviceInput, ResolvedAdvice} from '../../svghelpers/advice.js';
import {SetpointMixin} from '../../svghelpers/setpoint-mixin.js';
import {Priority} from '../types.js';
import {renderInstrumentReadout} from '../readout/instrument-readout.js';
import {ReadoutDirection} from '../readout/readout.js';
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

export enum ObcSpeedGaugeNeedleType {
  full = 'full',
  bar = 'bar',
}

/** @deprecated Use {@link AdviceInput}; `minSpeed` / `maxSpeed` are still read. */
export type SpeedAdvice = AdviceInput & {minSpeed: number; maxSpeed: number};

/**
 * `<obc-speed-gauge>` — Radial speed gauge with needle and optional readout.
 *
 * `ObcSpeedGauge` renders a 225° arc gauge (−90° to +135°) that displays
 * the current speed with a configurable full-length or bar needle. It layers
 * an `<obc-watch>` base with a needle SVG overlay and an optional numeric
 * readout field. It inherits a full setpoint property bundle from
 * {@link SetpointMixin}, including auto at-setpoint detection, dual-marker
 * adjustment preview, and deadband tuning.
 *
 * ## Features
 *
 * - **Two needle types**: `full` (pointer with center dot) and `bar`
 *   (short indicator bar) via `needleType`.
 * - **Bipolar range support**: When `minSpeed < 0`, negative tickmarks are
 *   rendered with `main` tick style.
 * - **Optional readout**: Enable `hasReadout` to display an
 *   `<obc-readout>` with the current speed, unit (KN), and label (STW).
 * - **Setpoint via mixin**: `setpoint`, `newSetpoint`, `touching`,
 *   `autoAtSetpointDeadband`, `setpointOverride`, and all other setpoint
 *   properties are provided by `SetpointMixin`; the setpoint angle and
 *   at-setpoint state are computed and forwarded to `<obc-watch>`.
 * - **Speed advice zones**: Pass an array of {@link SpeedAdvice} objects to
 *   render caution/alert arcs; triggered state is derived from whether the
 *   current speed falls inside the advice range.
 *
 * ## Usage Guidelines
 *
 * - Set `maxSpeed` (and optionally `minSpeed`) to define the gauge range.
 * - Use `priority` to switch between regular and enhanced color palettes
 *   (default: `Priority.regular`).
 * - Provide `tickmarkInterval` to control tickmark spacing.
 * - Enable `showLabels` to show numeric labels at primary tickmarks.
 * - Enable `tickmarksInside` to render tickmarks inside the ring.
 * - Enable `hasReadout` to display the numeric value below the gauge.
 *
 * ## Best Practices
 *
 * - Prefer `SetpointMixin` properties (`setpoint`, `touching`, etc.) over
 *   any legacy aliases — the mixin is the single source of truth.
 * - The needle overlay SVG uses viewBox `−224 −224 448 448` to align with
 *   the `<obc-watch>` layer.
 *
 * ## Example
 *
 * ```html
 * <obc-speed-gauge
 *   speed="12.5"
 *   maxSpeed="25"
 *   needleType="full"
 *   enhanced
 *   showLabels
 *   hasReadout
 *   tickmarkInterval="5"
 *   setpoint="15"
 * ></obc-speed-gauge>
 * ```
 *
 * @element obc-speed-gauge
 *
 * @base-width: 384px
 * @base-height: 384px
 *
 * @property tickmarksInside - Whether to render tickmarks inside the ring.
 * @property tickmarkInterval - Interval for tickmarks in speed units.
 *   When undefined or <= 0, no tickmarks are shown (only the zero mark).
 * @property hasReadout - When `true`, shows a centered `<obc-readout>` (label `STW`, unit `KN`)
 *   below the gauge with the current speed. Default `false`.
 * @property label - Readout label. Default `STW`.
 * @property unit - Readout unit. Default `KN`.
 * @property fractionDigits - Number of fraction digits shown in the readout. Default `1`.
 * @property faceDiameter - Outer-ring diameter in CSS pixels. When set, the instrument renders at a
 *   fixed intrinsic size derived from the ring, arc shape and label reserve —
 *   so instruments sharing the same value have identical ring circumference
 *   regardless of label width or arc extent (like obc-donut-chart's
 *   fixedHeight). When unset (default), the instrument fills its container.
 * @property speedAdvices - Alias of `advices`: ranges and points in the gauge's speed unit.
 * @property portStarboard - Enables the maritime PORT/STBD (red/green) color mode: positive speed
 *   renders green, astern red. The face is not tinted — the gauge shows a
 *   centred readout.
 * @property portStarboardElements - Which parts take part while `portStarboard` is on.
 *   Defaults to everything except the setpoint. `face` has no effect here.
 * @availableWhen portStarboardElements portStarboard==true
 * @property portStarboardSides - Which halves the region tints paint while `portStarboard` is on.
 * @availableWhen portStarboardSides portStarboard==true
 * @stable
 */
@customElement('obc-speed-gauge')
export class ObcSpeedGauge extends AdviceMixin(SetpointMixin(LitElement)) {
  @property({type: Number}) speed = 0;
  @property({type: Number}) maxSpeed = 100;
  @property({type: Number}) minSpeed = 0;
  @property({type: Boolean}) showLabels: boolean = false;
  @property({type: Boolean}) tickmarksInside: boolean = false;
  @property({type: Number}) tickmarkInterval: number | undefined = 20;
  @property({type: String}) priority: Priority = Priority.regular;
  @property({type: String}) needleType: ObcSpeedGaugeNeedleType =
    ObcSpeedGaugeNeedleType.full;
  /** @deprecated Alias of `advices`. Speed ranges in the instrument unit. */
  @property({type: Array, attribute: false}) speedAdvices?: AdviceInput[];
  @property({type: String}) tickmarkStyle: TickmarkStyle =
    TickmarkStyle.regular;
  @property({type: Boolean}) hasReadout: boolean = false;
  @property({type: String}) label = 'STW';
  @property({type: String}) unit = 'KN';
  @property({type: Number}) fractionDigits = 1;
  @property({type: Number, attribute: 'face-diameter'})
  faceDiameter: number | undefined;
  @property({type: Boolean}) portStarboard: boolean = false;
  @property({type: Array, attribute: false})
  portStarboardElements: PortStarboardElement[] = [
    ...PORT_STARBOARD_DEFAULT_ELEMENTS,
  ];
  @property({type: String}) portStarboardSides: PortStarboardSides =
    PortStarboardSides.both;

  private _frame: RadialFrame | undefined;

  /** The gauge shows a centred readout, so the face is never tinted. */
  private get watchPortStarboardElements(): PortStarboardElement[] {
    return this.portStarboardElements.filter(
      (element) => element !== PortStarboardElement.face
    );
  }

  /** Direction of this instrument's own value, for `portStarboardSides="active"`. */
  private get portStarboardValueSign(): PortStarboardSign {
    return portStarboardSignOf(this.speed);
  }

  /** Setpoint-marker sign, gated on the `setpoint` element opt-in. */
  private get setpointPortStarboardSign(): PortStarboardSign {
    return hasPortStarboardElement(
      this.portStarboard,
      this.portStarboardElements,
      PortStarboardElement.setpoint
    )
      ? portStarboardSignOf(this.setpoint)
      : 0;
  }

  /** Modifier class recoloring the centred readout value by speed direction. */
  private get readoutPortStarboardClass(): string {
    const sign = hasPortStarboardElement(
      this.portStarboard,
      this.portStarboardElements,
      PortStarboardElement.bar
    )
      ? portStarboardSignOf(this.speed)
      : 0;
    if (sign > 0) return 'speed-gauge-value speed-gauge-value-starboard';
    if (sign < 0) return 'speed-gauge-value speed-gauge-value-port';
    return 'speed-gauge-value';
  }

  /** Whether the host size styles were set by applyPinnedHostSize. */
  private _hostSizePinned = false;

  private _resizeController = new ResizeController(this, {});

  override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    observeInnerBox(this._resizeController, this.renderRoot);
  }

  override updated(changed: PropertyValues): void {
    super.updated(changed);
    this._hostSizePinned = applyPinnedHostSize(
      this,
      this._frame,
      this._hostSizePinned
    );
  }

  getAngle(v: number): number {
    return (v / this.maxSpeed) * (180 + 45) - 90;
  }

  get minAngle(): number {
    return this.getAngle(this.minSpeed) - 360;
  }

  maxAngle = 180 - 45;

  override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    syncAdviceAlias(this, this.speedAdvices);
  }

  override render() {
    const barColor =
      resolvePortStarboardColor({
        enabled: this.portStarboard,
        elements: this.portStarboardElements,
        element: PortStarboardElement.bar,
        sign: portStarboardSignOf(this.speed),
        role: PortStarboardRole.tertiary,
      }) ??
      (this.priority === Priority.enhanced
        ? 'var(--instrument-enhanced-tertiary-color)'
        : 'var(--instrument-regular-tertiary-color)');
    const setpointAngle =
      this.setpoint !== undefined ? this.getAngle(this.setpoint) : undefined;

    const maxDigits = 1;

    const tickmarks = this.tickmarks;
    const frame = computeRadialFrame({
      basePadding: 48,
      labelWidthPx: this.tickmarksInside
        ? 0
        : estimateLabelWidthPx(tickmarks.map((t) => t.text)),
      containerPx: measureContainerPx(this),
      faceDiameter: this.faceDiameter,
    });
    this._frame = frame;
    const shownTickmarks = frame.labelsHidden
      ? tickmarks.map((t) => ({...t, text: undefined}))
      : tickmarks;

    return html`
      <div class="container">
        <obc-watch
          .touching=${this.touching}
          .angleSetpoint=${setpointAngle}
          .newAngleSetpoint=${
            this.newSetpoint !== undefined
              ? this.getAngle(this.newSetpoint)
              : undefined
          }
          .atAngleSetpoint=${this.computeAtSetpoint(this.speed)}
          .angleSetpointAtZeroDeadband=${this.setpointAtZeroDeadband}
          .setpointOverride=${this.setpointOverride}
          .animateSetpoint=${this.animateSetpoint}
          .arcFrame=${frame}
          .tickmarks=${shownTickmarks}
          .tickmarksInside=${this.tickmarksInside}
          .tickmarkStyle=${this.tickmarkStyle}
          .advices=${this._advices}
          .areas=${[
            {
              startAngle: this.minAngle,
              endAngle: this.maxAngle,
              roundInsideCut: true,
              roundOutsideCut: true,
            },
          ]}
          .watchCircleType=${WatchCircleType.double}
          .portStarboard=${this.portStarboard}
          .portStarboardElements=${this.watchPortStarboardElements}
          .portStarboardSides=${this.portStarboardSides}
          .portStarboardValueSign=${this.portStarboardValueSign}
          .setpointPortStarboardSign=${this.setpointPortStarboardSign}
          .barAreas=${[
            {
              startAngle: this.getAngle(0),
              endAngle: this.getAngle(this.speed),
              fillColor: barColor,
            },
          ]}
        ></obc-watch>
        <svg class="rudder" viewBox=${frame.viewBox}>${this.needle}</svg>
        ${
          this.hasReadout
            ? html`
                ${renderInstrumentReadout({
                  className: this.readoutPortStarboardClass,
                  direction: ReadoutDirection.horizontal,
                  value: this.speed,
                  label: this.label,
                  unit: this.unit,
                  fractionDigits: this.fractionDigits,
                  maxDigits,
                  priority: this.priority,
                })}
              `
            : nothing
        }
      </div>
    `;
  }

  get needle() {
    const needleColor =
      resolvePortStarboardColor({
        enabled: this.portStarboard,
        elements: this.portStarboardElements,
        element: PortStarboardElement.needle,
        sign: portStarboardSignOf(this.speed),
        role: PortStarboardRole.secondary,
        neutralDark: true,
      }) ??
      (this.priority === Priority.enhanced
        ? 'var(--instrument-enhanced-secondary-color)'
        : 'var(--instrument-regular-secondary-color)');
    if (this.needleType === ObcSpeedGaugeNeedleType.full) {
      return svg`<g transform="rotate(${this.getAngle(this.speed)}) translate(-256, -256)">
      <circle cx="256" cy="256" r="14" fill=${needleColor}/>
      <rect x="250" y="96" width="12" height="192" rx="6" fill=${needleColor}/>
      <rect x="252" y="98" width="8" height="188" rx="4" stroke=${needleColor} fill=${needleColor} stroke-width="4"/>
      </svg> 
`;
    } else {
      return svg`<g transform="rotate(${this.getAngle(this.speed)}) translate(-256, -256)">
<rect x="252" y="96" width="8" height="48" rx="4" fill=${needleColor} stroke="var(--border-silhouette-color)"/>
</svg>
      `;
    }
  }

  get tickmarks(): Tickmark[] {
    const tickmarks: Tickmark[] = [];

    // Tickmarks — skip when undefined or <= 0 to prevent infinite loops
    const interval = this.tickmarkInterval;
    if (interval !== undefined && interval > 0 && Number.isFinite(interval)) {
      for (let i = interval; i < this.maxSpeed; i += interval) {
        tickmarks.push({
          angle: this.getAngle(i),
          type: TickmarkType.primary,
          text: this.showLabels ? i.toString() : undefined,
        });
      }

      if (this.showLabels && this.maxSpeed % interval === 0) {
        tickmarks.push({
          angle: this.getAngle(this.maxSpeed),
          type: TickmarkType.textOnly,
          text: this.showLabels ? this.maxSpeed.toString() : undefined,
        });
      }

      for (let i = -interval; i > this.minSpeed; i -= interval) {
        tickmarks.push({
          angle: this.getAngle(i),
          type: TickmarkType.main,
          text: this.showLabels ? i.toString() : undefined,
        });
      }

      if (this.showLabels && this.minSpeed % interval === 0) {
        tickmarks.push({
          angle: this.getAngle(this.minSpeed),
          type: TickmarkType.textOnly,
          text: this.showLabels ? this.minSpeed.toString() : undefined,
        });
      }
    }

    // Zero tickmark
    tickmarks.push({
      angle: this.getAngle(0),
      type: this.minSpeed < 0 ? TickmarkType.main : TickmarkType.textOnly,
      text: this.showLabels ? '0' : undefined,
    });

    return tickmarks;
  }

  get _advices(): ResolvedAdvice[] {
    return this.resolveAdvices(this.speed, this.setpoint).map((a) => ({
      ...a,
      min: this.getAngle(a.min),
      max: this.getAngle(a.max),
      hideMinTickmark: a.hideMinTickmark || a.min === this.minSpeed,
      hideMaxTickmark: a.hideMaxTickmark || a.max === this.maxSpeed,
    }));
  }

  static override styles = css`
    * {
      box-sizing: border-box;
    }

    .container {
      position: relative;
      width: 100%;
      height: 100%;
    }

    .container > * {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
    }

    obc-watch {
      anchor-name: --watch;
    }

    /* PORT/STBD mode: recolor the centred value through the readout's public
       theming hooks, so it follows the needle rather than the priority. */
    .speed-gauge-value-starboard {
      --obc-readout-value-color: var(--instrument-starboard-secondary-color);
      --obc-readout-value-enhanced-color: var(
        --instrument-starboard-secondary-color
      );
    }

    .speed-gauge-value-port {
      --obc-readout-value-color: var(--instrument-port-secondary-color);
      --obc-readout-value-enhanced-color: var(
        --instrument-port-secondary-color
      );
    }

    .speed-gauge-value {
      position: absolute;
      top: clamp(
        70%,
        calc(80% - (anchor-size(--watch height) - 200px) * 0.2),
        80%
      );
      left: 50%;
      transform: translateX(-50%);
      width: fit-content;
      height: fit-content;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-speed-gauge': ObcSpeedGauge;
  }
}
