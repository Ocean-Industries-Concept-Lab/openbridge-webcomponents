import {
  LitElement,
  PropertyValues,
  SVGTemplateResult,
  html,
  nothing,
  svg,
  unsafeCSS,
} from 'lit';
import {property} from 'lit/decorators.js';
import {ResizeController} from '@lit-labs/observers/resize-controller.js';
import compentStyle from './watch-flat.css?inline';
import {Tickmark, TickmarkStyle, tickmark} from './tickmark-flat.js';
import {rect} from '../../svghelpers/rectangular.js';
import {
  measureContainerPx,
  observeInnerBox,
} from '../../svghelpers/radial-frame.js';
import {Label} from '../compass-flat/compass-flat.js';
import {customElement} from '../../decorator.js';
import {Priority} from '../types.js';
import {
  RotType,
  LinearRotPosition,
  renderLinearRotDots,
  renderLinearRotBarStatic,
  renderLinearRotBarDots,
  LINEAR_DOT_ANGLE_SPACING,
  renderLinearRotZeroPill,
  BAR_HALF_THICKNESS,
  ROT_ZERO_DEADBAND_PX,
} from '../rate-of-turn/rot-renderer.js';
import {
  RateOfTurnController,
  disposeRotController,
} from '../rate-of-turn/rate-of-turn.controller.js';

export {RotType, LinearRotPosition};

/** Filled segment of the track band, in SVG user-space x-coordinates (center-origin). */
export interface WatchFlatBarArea {
  startX: number;
  endX: number;
  fillColor: string;
}

/** Needle marker spanning the track band at `x` (center-origin). */
export interface WatchFlatNeedle {
  x: number;
  fillColor: string;
  strokeColor: string;
}

/**
 * @property barAreas - Filled segments rendered inside the track band (the linear counterpart of the radial bar areas).
 * @property needles - Needle markers spanning the track band (the linear counterpart of the radial needles).
 * @availableWhen rotPosition rotType!=undefined
 * @property rotStartX - Bar start position in SVG user-space x-coordinates (center-origin). Computed by the parent instrument.
 * @availableWhen rotStartX rotType!=undefined
 * @property rotEndX - Bar end position in SVG user-space x-coordinates (center-origin). Computed by the parent instrument.
 * @availableWhen rotEndX rotType!=undefined
 * @property rotDotSpacing - Pixel spacing between adjacent dots in the linear ROT strip.
 *   Must be > 0 to enable animation; the default `0` intentionally disables
 *   the spinning dots so the parent instrument must supply a meaningful value
 *   derived from the current scale (e.g. `LINEAR_DOT_ANGLE_SPACING * translationScale`).
 * @availableWhen rotDotSpacing rotType!=undefined
 * @availableWhen rotPriority rotType!=undefined
 * @availableWhen rotPortStarboard rotType!=undefined
 * @availableWhen rotAtZeroDeadband rotType==bar
 * @availableWhen rateOfTurnDegreesPerMinute rotType!=undefined
 * @availableWhen rotDotAnimationFactor rotType!=undefined
 * @experimental
 */
@customElement('obc-watch-flat')
export class ObcWatchFlat extends LitElement {
  @property({type: Number}) width = 352;
  @property({type: Number}) height = 72;
  @property({type: Number}) padding = 0;
  @property({type: Number}) rotation = 0;
  @property({type: Number}) tickmarkSpacing = 0;
  @property({type: Number}) angleSetpoint: number | undefined;
  @property({type: Array, attribute: false}) tickmarks: Tickmark[] = [];
  @property({type: Array, attribute: false}) labels: Label[] = [];
  @property({type: Array, attribute: false}) FOVIndicator: SVGTemplateResult[] =
    [];
  @property({type: Number}) trackHeight = (2 / 3) * this.height;
  @property({type: Number}) ticksHeight = this.height - this.trackHeight;
  @property({type: Number}) borderRadius = 8;
  @property({type: Boolean}) bottomBar = false;
  @property({type: Array, attribute: false}) barAreas: WatchFlatBarArea[] = [];
  @property({type: Array, attribute: false}) needles: WatchFlatNeedle[] = [];

  @property({type: String}) rotType: RotType | undefined;
  @property({type: String}) rotPosition: LinearRotPosition =
    LinearRotPosition.track;
  @property({type: Number}) rotStartX: number = 0;
  @property({type: Number}) rotEndX: number = 0;
  @property({type: Number}) rotDotSpacing: number = 0;
  @property({type: String}) rotPriority: Priority = Priority.regular;
  @property({type: Boolean}) rotPortStarboard: boolean = false;
  @property({type: Number}) rotAtZeroDeadband: number = ROT_ZERO_DEADBAND_PX;

  @property({type: Number}) rateOfTurnDegreesPerMinute: number | undefined;
  @property({type: Number}) rotDotAnimationFactor: number = 18;

  /**
   * @deprecated Use `rateOfTurnDegreesPerMinute` (and optionally
   * `rotDotAnimationFactor`) instead. Takes effect only when
   * `rateOfTurnDegreesPerMinute` is `undefined`.
   */
  @property({type: Number})
  set rotationsPerMinute(value: number) {
    this._legacyRotationsPerMinute = value;
  }
  get rotationsPerMinute() {
    return this._legacyRotationsPerMinute;
  }

  private _legacyRotationsPerMinute = 0;
  private _rotController?: RateOfTurnController;
  private _resizeController = new ResizeController(this, {});

  private get _effectiveRpm(): number {
    if (this.rateOfTurnDegreesPerMinute != null) {
      return (
        (this.rateOfTurnDegreesPerMinute / 360) * this.rotDotAnimationFactor
      );
    }
    return this._legacyRotationsPerMinute;
  }

  /**
   * Rendered px per user-space unit; the labels divide by it to keep their
   * on-screen size. 1:1 while the strip has no width yet (hidden, or not laid
   * out), until the ResizeController re-renders it.
   */
  private scaleFor(viewBoxWidth: number): number {
    const scale = measureContainerPx(this).width / viewBoxWidth;
    return Number.isFinite(scale) && scale > 0 ? scale : 1;
  }

  private get totalHeight(): number {
    return this.bottomBar ? this.height + this.ticksHeight : this.height;
  }

  private renderClipPath(offsetY: number = 0): SVGTemplateResult {
    return svg`
      <clipPath id="frameClipPath${offsetY === 0 ? '' : 'Tickmarks'}">
        <rect x="${-this.width / 2}" y="${-this.totalHeight / 2 + offsetY}" 
              width="${this.width}" height="${this.totalHeight}" 
              rx="${this.borderRadius}" />
      </clipPath>
    `;
  }

  private renderLabelMask(): SVGTemplateResult {
    return svg`
      <mask id="labelMask">
        <rect x="${-this.width / 2}" y="${-70}" 
              width="${this.width}" height="${32}"
               />
        <linearGradient id="fadeGradient" gradientUnits="userSpaceOnUse"
                        x1="${-this.width / 2}" y1="0" x2="${this.width / 2}" y2="0">
          <stop offset="0%" style="stop-color:black; stop-opacity:1;" />
          <stop offset="10%" style="stop-color:white; stop-opacity:1;" />
          <stop offset="50%" style="stop-color:white; stop-opacity:1;" />
          <stop offset="90%" style="stop-color:white; stop-opacity:1;" />
          <stop offset="100%" style="stop-color:black; stop-opacity:1;" />
        </linearGradient>
        <rect x="${-this.width / 2}" y="${-70}" 
              width="${this.width}" height="${32}"
              fill="url(#fadeGradient)" />
      </mask>
    `;
  }

  private renderLabels(scale: number): SVGTemplateResult[] {
    const labels: SVGTemplateResult[] = [];

    for (const l of this.labels) {
      labels.push(
        svg`<g transform="translate(${-this.rotation * this.tickmarkSpacing}, ${-6 / scale})">
          <text x=${l.x} y=${l.y} class="label" fill=${'var(--instrument-tick-mark-secondary-color)'}>
            ${l.text}
          </text>
          </g>`
      );
    }

    return labels;
  }

  private watchFace(): SVGTemplateResult {
    const strokeWidth = 1;
    const th = this.totalHeight;
    const topTicksY = -th / 2;

    return svg`
      ${this.renderClipPath()}
      ${this.renderClipPath(-40)}
      <g clip-path="url(#frameClipPath)">
        ${rect('frame-track', {
          width: this.width,
          height: this.trackHeight,
          y:
            th / 2 - this.trackHeight - (this.bottomBar ? this.ticksHeight : 0),
          strokeWidth: strokeWidth,
          strokeColor: 'var(--instrument-frame-secondary-color)',
          strokePosition: 'inside',
          fillColor: 'var(--instrument-frame-secondary-color)',
          borderRadius: 0,
        })}
        ${rect('frame-ticks', {
          width: this.width,
          height: this.ticksHeight,
          y: topTicksY,
          strokeWidth: strokeWidth,
          strokeColor: 'var(--instrument-frame-primary-color)',
          strokePosition: 'inside',
          fillColor: 'var(--instrument-frame-primary-color)',
          borderRadius: 0,
        })}
        ${
          this.bottomBar
            ? rect('frame-bottom-bar', {
                width: this.width,
                height: this.ticksHeight,
                y: th / 2 - this.ticksHeight,
                strokeWidth: strokeWidth,
                strokeColor: 'var(--instrument-frame-primary-color)',
                strokePosition: 'inside',
                fillColor: 'var(--instrument-frame-primary-color)',
                borderRadius: 0,
              })
            : nothing
        }
      </g>
      ${rect('frame-outline', {
        width: this.width,
        height: th,
        strokeWidth: strokeWidth,
        strokeColor: 'var(--instrument-frame-tertiary-color)',
        strokePosition: 'inside',
        fillColor: 'none',
        borderRadius: this.borderRadius,
      })}
    `;
  }

  /** Top edge of the track band in SVG user space. */
  private get trackBandY(): number {
    return (
      this.totalHeight / 2 -
      this.trackHeight -
      (this.bottomBar ? this.ticksHeight : 0)
    );
  }

  private renderBandBars(): SVGTemplateResult[] | typeof nothing {
    if (this.barAreas.length === 0) {
      return nothing;
    }
    return this.barAreas.map(
      (bar) => svg`
        <rect
          x="${Math.min(bar.startX, bar.endX)}"
          y="${this.trackBandY}"
          width="${Math.abs(bar.endX - bar.startX)}"
          height="${this.trackHeight}"
          fill=${bar.fillColor}
        />
      `
    );
  }

  private renderBandNeedles(): SVGTemplateResult[] | typeof nothing {
    if (this.needles.length === 0) {
      return nothing;
    }
    return this.needles.map(
      (needle) => svg`
        <rect
          x="${needle.x - 4}"
          y="${this.trackBandY}"
          width="8"
          height="${this.trackHeight}"
          rx="4"
          fill=${needle.fillColor}
          stroke=${needle.strokeColor}
          stroke-width="1"
          vector-effect="non-scaling-stroke"
          paint-order="stroke fill"
        />
      `
    );
  }

  // ---------------------------------------------------------------------------
  // ROT (Rate of Turn) — linear
  // ---------------------------------------------------------------------------

  private getRotTrackY(): number {
    const th = this.totalHeight;
    if (this.rotPosition === LinearRotPosition.scale) {
      return -th / 2 + this.ticksHeight / 2;
    }
    if (this.bottomBar) {
      return th / 2 - this.ticksHeight / 2;
    }
    return this.height / 2 - this.trackHeight / 2;
  }

  private getRotColors(): {
    dotColor: string;
    barBgColor: string;
  } {
    const isEnhanced = this.rotPriority === Priority.enhanced;

    if (this.rotPortStarboard) {
      // For bar type, derive direction from bar positions (visual direction);
      // for dots, use spinner RPM.
      const direction =
        this.rotType === RotType.bar
          ? this.rotEndX - this.rotStartX
          : this._effectiveRpm;

      if (direction > 0) {
        return {
          dotColor: 'var(--instrument-starboard-tertiary-color)',
          barBgColor: 'var(--instrument-starboard-secondary-color)',
        };
      }
      if (direction < 0) {
        return {
          dotColor: 'var(--instrument-port-tertiary-color)',
          barBgColor: 'var(--instrument-port-secondary-color)',
        };
      }
    }

    return {
      dotColor: isEnhanced
        ? 'var(--instrument-enhanced-tertiary-color)'
        : 'var(--instrument-regular-tertiary-color)',
      barBgColor: isEnhanced
        ? 'var(--instrument-enhanced-secondary-color)'
        : 'var(--instrument-regular-secondary-color)',
    };
  }

  private renderRot(): SVGTemplateResult | typeof nothing {
    if (!this.rotType) return nothing;

    const trackY = this.getRotTrackY();
    const {dotColor, barBgColor} = this.getRotColors();
    const canAnimateDots = this.rotDotSpacing > 0;

    if (this.rotType === RotType.bar) {
      const span = Math.abs(this.rotEndX - this.rotStartX);
      const zeroDb = Number.isFinite(this.rotAtZeroDeadband)
        ? this.rotAtZeroDeadband
        : ROT_ZERO_DEADBAND_PX;

      if (span < Math.max(zeroDb, BAR_HALF_THICKNESS)) {
        return renderLinearRotZeroPill(barBgColor, this.rotStartX, trackY);
      }

      return svg`
        ${renderLinearRotBarStatic({
          startX: this.rotStartX,
          endX: this.rotEndX,
          barColor: barBgColor,
          trackY,
          maskId: 'rot-bar-mask-linear',
        })}
        ${
          canAnimateDots
            ? svg`<g clip-path="url(#rot-bar-mask-linear)">
              <g id="rot-spinner">
                ${renderLinearRotBarDots(dotColor, trackY, this.rotDotSpacing, this.width)}
              </g>
            </g>`
            : nothing
        }
      `;
    }

    const isEnhanced = this.rotPriority === Priority.enhanced;
    const neutralDotsColor = isEnhanced
      ? 'var(--instrument-enhanced-secondary-color)'
      : 'var(--instrument-regular-secondary-color)';
    let dotsColor = neutralDotsColor;
    if (this.rotPortStarboard) {
      if (this._effectiveRpm > 0) {
        dotsColor = 'var(--instrument-starboard-secondary-color)';
      } else if (this._effectiveRpm < 0) {
        dotsColor = 'var(--instrument-port-secondary-color)';
      }
    }
    return canAnimateDots
      ? svg`
          <g id="rot-spinner">
            ${renderLinearRotDots(dotsColor, trackY, this.rotDotSpacing, this.width)}
          </g>
        `
      : nothing;
  }

  override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    observeInnerBox(this._resizeController, this.renderRoot);
  }

  override updated(changed: PropertyValues): void {
    super.updated(changed);
    const el = this.rotType
      ? this.renderRoot.querySelector('#rot-spinner')
      : null;

    if (!el) {
      this._rotController = disposeRotController(this, this._rotController);
      return;
    }

    const cyclePx = 360 * (this.rotDotSpacing / LINEAR_DOT_ANGLE_SPACING);

    if (!this._rotController || this._rotController.el !== el) {
      this._rotController = disposeRotController(this, this._rotController);
      this._rotController = new RateOfTurnController(
        this,
        el,
        this._effectiveRpm,
        cyclePx
      );
    } else {
      this._rotController.cyclePx = cyclePx;
    }

    if (
      changed.has('rateOfTurnDegreesPerMinute') ||
      changed.has('rotDotAnimationFactor') ||
      changed.has('rotationsPerMinute')
    ) {
      this._rotController.rotationsPerMinute = this._effectiveRpm;
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._rotController = disposeRotController(this, this._rotController);
  }

  override render() {
    const width = (this.width / 2 + this.padding) * 2;
    const th = this.totalHeight;
    const viewBox = `-${width / 2} -${th / 2} ${width} ${th}`;
    const scale = this.scaleFor(width);

    const contentOffsetY = this.bottomBar ? -this.ticksHeight / 2 : 0;

    return html`
      <svg
        width="100%"
        height="100%"
        viewBox=${viewBox}
        style="--scale: ${scale}"
      >
        ${this.watchFace()} ${this.renderLabelMask()}
        <g clip-path="url(#frameClipPath)">
          ${this.renderBandBars()} ${this.renderBandNeedles()}
        </g>

        <g transform="translate(0, ${contentOffsetY})">
          <g clip-path="url(#frameClipPath)">
            ${this.tickmarks.map(
              (t) => svg`
              <g transform="translate(${-this.rotation * this.tickmarkSpacing}, 0)">
                ${tickmark(t.angle, t.type, TickmarkStyle.regular)}
              </g>
            `
            )}
          </g>

          <g mask="url(#labelMask)">${this.renderLabels(scale)}</g>
        </g>

        ${this.FOVIndicator}

        <g clip-path="url(#frameClipPath)">${this.renderRot()}</g>
        ${svg`<line
          x1="0" y1="${-this.totalHeight / 2 + this.ticksHeight}"
          x2="0" y2="${this.totalHeight / 2}"
          stroke="var(--instrument-frame-tertiary-color)"
          stroke-width="1"
          vector-effect="non-scaling-stroke"
        />`}
      </svg>
    `;
  }

  static override styles = unsafeCSS(compentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-watch-flat': ObcWatchFlat;
  }
}
