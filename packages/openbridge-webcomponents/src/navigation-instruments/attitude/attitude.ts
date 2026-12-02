import {
  LitElement,
  PropertyValues,
  html,
  nothing,
  svg,
  unsafeCSS,
  type SVGTemplateResult,
} from 'lit';
import {property} from 'lit/decorators.js';
import {ResizeController} from '@lit-labs/observers/resize-controller.js';
import componentStyle from './attitude.css?inline';
import '../watch/watch.js';
import {
  OUTER_RING_RADIUS,
  WatchCircleType,
  innerRingRadiusFor,
  type WatchArea,
} from '../watch/watch.js';
import {Tickmark, TickmarkType} from '../watch/tickmark.js';
import {HdgArrowStyle, hdgArrow} from '../course-arrows/course-arrows.js';
import {
  linearTickInterval,
  watchfaceLinear,
} from '../../building-blocks/instrument-linear/instrument-linear.js';
import {customElement} from '../../decorator.js';
import {Priority} from '../types.js';
import {clamp, normalizeSignedAngle} from '../../svghelpers/math.js';
import {
  applyPinnedHostSize,
  computeRadialFrame,
  estimateLabelWidthPx,
  measureContainerPx,
  observeInnerBox,
  type RadialFrame,
} from '../../svghelpers/radial-frame.js';

export enum AttitudeType {
  /** Full circular face with the roll scale across the top half. */
  regular = 'regular',
  /** Narrow face between a speed bar on the left and a depth bar on the right. */
  speedDepth = 'speed-depth',
}

/** Radius of the face, which is the watch's outer ring. */
const FACE_RADIUS = OUTER_RING_RADIUS;
/** Inner edge of the roll scale band; the setpoint marker stays inside it. */
const SCALE_INNER_RADIUS = innerRingRadiusFor(WatchCircleType.single);
/** Distance between two ladder rungs; one rung is `pitchTickInterval` degrees. */
const RUNG_SPACING = 64;
const RUNG_HALF_WIDTH = 12;
/**
 * Range of `pitchTickInterval` that is drawn. The upper end keeps the ground
 * band at least two rungs tall, so the face never holds more than a few bands.
 * The lower end keeps ladder distances small enough to count rungs exactly.
 */
const MIN_PITCH_TICK_INTERVAL = 0.1;
const MAX_PITCH_TICK_INTERVAL = 90;
/** Stands in for a `pitchTickInterval` that is not a positive number. */
const DEFAULT_PITCH_TICK_INTERVAL = 10;

/**
 * Half-width of the face in the `speed-depth` type.
 *
 * TODO(designer): Figma 20108:142405 draws the sides 130 from the centre on a
 * ring of 188. The code ring is 184, so the sides and the bars sit 4 closer.
 */
const NARROW_FACE_HALF_WIDTH = 126;
/** Side bar box, the one `obc-heave` and `obc-draft-trim` draw. */
const GAUGE_HEIGHT = 336;
const GAUGE_WIDTH = 72;
const GAUGE_SCALE_WIDTH = 24;
/** Distance from the centre to the middle of each side bar. */
const GAUGE_OFFSET = 192;
/** Frame padding that leaves the side bars the margin the ring has in `regular`. */
const NARROW_BASE_PADDING = GAUGE_OFFSET + GAUGE_WIDTH / 2 + 16 - 176;

/**
 * Marks of the roll scale. The labels are unsigned because the pointer rides
 * with the horizon: it moves left of the top for a roll to the right.
 *
 * TODO(designer): Figma 20108:142406 labels this arc 270/315/0/45/90, the
 * generic watch-face preset. Confirm the roll labels.
 */
const ROLL_SCALE_MARKS: readonly Tickmark[] = [
  {angle: 270, type: TickmarkType.textOnly, text: '90'},
  {angle: 315, type: TickmarkType.primary, text: '45'},
  {angle: 0, type: TickmarkType.main, text: '0'},
  {angle: 45, type: TickmarkType.primary, text: '45'},
  {angle: 90, type: TickmarkType.textOnly, text: '90'},
];

/** The fixed symbol, a 240 × 28 box whose bar is centred on its row 4 (Figma 35754:89010). */
const VESSEL_SYMBOL_PATH =
  'M100 0C102.209 0 104 1.791 104 4C104 8.243 105.686 12.313 108.687 15.313C111.687 18.314 115.757 20 120 20C124.243 20 128.313 18.314 131.313 15.313C134.314 12.313 136 8.243 136 4C136 1.791 137.791 0 140 0L236 0C238.209 0 240 1.791 240 4C240 6.209 238.209 8 236 8L143.663 8C142.838 12.881 140.517 17.424 136.971 20.971C132.47 25.472 126.365 28 120 28C113.635 28 107.53 25.472 103.029 20.971C99.483 17.424 97.162 12.881 96.337 8L4 8C1.791 8 0 6.209 0 4C0 1.791 1.791 0 4 0L100 0Z';

function isNumber(value: number | undefined | null): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * `<obc-attitude>` – Attitude instrument that shows pitch and roll as a moving
 * horizon behind a fixed vessel symbol, the way an artificial horizon does.
 *
 * The symbol in the centre stays level. The ground half of the face slides
 * down as the pitch rises and tilts against the roll, so the picture matches
 * what is seen looking forward. A ladder of short rungs on the horizon gives
 * the pitch, and a pointer under the arc at the top gives the roll.
 *
 * ## Features / Variants
 *
 * - **`type`:** `regular` (default) is the full circular face with a roll
 *   scale across the top half, labelled 90/45/0/45/90. `speed-depth` narrows
 *   the face, shortens the roll scale to ±45° without labels, and adds a
 *   speed bar on the left and a depth bar on the right.
 * - **Full turns:** `pitch` and `roll` take any angle. Past ±90° of pitch the
 *   ladder runs on to the inverted horizon, with the ground above the sky.
 * - **Pitch ladder:** one rung per `pitchTickInterval` degrees. A smaller
 *   interval magnifies the pitch; a larger one shows more of it.
 * - **Setpoint marker:** `pitchSetpoint` and `rollSetpoint` place a ring with
 *   three stubs on the ladder. It lines up with the vessel symbol when the
 *   attitude reaches the setpoint.
 * - **Direction lines:** `showDirectionLines` draws two lines that fan out
 *   over the ground from the middle of the horizon, with a heavier horizon
 *   line.
 * - **Side bars:** in `speed-depth`, each bar fills from zero to its value on
 *   its own scale (`minSpeed`…`maxSpeed`, `minDepth`…`maxDepth`).
 * - **Priority:** `priority` switches the symbol, the pointer and the bars
 *   between the `regular` and `enhanced` palette.
 *
 * ## Usage Guidelines
 *
 * Use for a vehicle that is steered in three dimensions and whose operator
 * needs pitch and roll together at a glance. For readings against a scale
 * with advice zones use `obc-pitch`, `obc-roll` or `obc-pitch-roll`; for
 * pitch, roll and yaw deviation as a dot on a polar grid use
 * `obc-pitch-roll-yaw`.
 *
 * The scales carry no numbers besides the roll labels. Put the values next to
 * the instrument with `obc-readout` when they have to be read exactly.
 *
 * **TODO(designer)**: Figma 20108:142407 shows no pitch values, no labels or
 * units on the side bars, and no setpoints for speed or depth.
 *
 * @property type - Layout of the face: `regular`, or `speed-depth` with the two side bars.
 * @property pitch - Pitch in degrees, positive with the front up. The horizon drops below the
 *   symbol as it rises. Any angle is accepted and wraps over a full turn.
 * @property roll - Roll in degrees, positive with the right side down. The horizon and the
 *   pointer turn the other way, as they appear from on board. Any angle is accepted.
 * @property pitchSetpoint - Pitch the marker shows, in degrees. Without it the marker follows the
 *   current pitch. The marker is drawn when either setpoint is set.
 * @property rollSetpoint - Roll the marker is tilted to, in degrees. Without it the marker follows
 *   the current roll.
 * @property pitchTickInterval - Degrees of pitch between two ladder rungs, from 0.1 to 90. Default
 *   `10`, which shows about ±29° on the face.
 * @property showDirectionLines - When `true`, draws the two lines that fan out over the ground and
 *   a heavier horizon line (Figma `aviation-height`, `Direction`).
 * @property showLabels - When `true` (default), labels the roll scale.
 * @availableWhen showLabels type==regular
 * @property speed - Value of the left bar.
 * @availableWhen speed type==speedDepth
 * @property minSpeed - Value at the bottom of the left bar's scale. Default `-100`.
 * @availableWhen minSpeed type==speedDepth
 * @property maxSpeed - Value at the top of the left bar's scale. Default `100`. The bar is not
 *   drawn unless it is greater than `minSpeed`.
 * @availableWhen maxSpeed type==speedDepth
 * @property depth - Value of the right bar. A greater depth fills the bar upward.
 * @availableWhen depth type==speedDepth
 * @property minDepth - Value at the bottom of the right bar's scale. Default `-100`.
 * @availableWhen minDepth type==speedDepth
 * @property maxDepth - Value at the top of the right bar's scale. Default `100`. The bar is not
 *   drawn unless it is greater than `minDepth`.
 * @availableWhen maxDepth type==speedDepth
 * @property priority - Palette of the symbol, the pointer and the bars: `regular` or `enhanced`.
 * @property faceDiameter - Outer-ring diameter in CSS pixels. When set, the instrument renders at a
 *   fixed size, so instruments that share the value have rings of the same size.
 * @experimental
 */
@customElement('obc-attitude')
export class ObcAttitude extends LitElement {
  @property({type: String}) type: AttitudeType = AttitudeType.regular;
  @property({type: Number}) pitch = 0;
  @property({type: Number}) roll = 0;
  @property({type: Number}) pitchSetpoint: number | undefined;
  @property({type: Number}) rollSetpoint: number | undefined;
  @property({type: Number}) pitchTickInterval = 10;
  @property({type: Boolean}) showDirectionLines = false;
  @property({type: Boolean, attribute: false}) showLabels = true;
  @property({type: Number}) speed = 0;
  @property({type: Number}) minSpeed = -100;
  @property({type: Number}) maxSpeed = 100;
  @property({type: Number}) depth = 0;
  @property({type: Number}) minDepth = -100;
  @property({type: Number}) maxDepth = 100;
  @property({type: String}) priority: Priority = Priority.regular;
  @property({type: Number, attribute: 'face-diameter'})
  faceDiameter: number | undefined;

  /** Clip and mask ids are looked up in the whole document, so each instance needs its own. */
  private _idPrefix = `attitude-${Math.random().toString(36).slice(2, 9)}`;
  private _frame: RadialFrame | undefined;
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

  private get isNarrow(): boolean {
    return this.type === AttitudeType.speedDepth;
  }

  private get safeRoll(): number {
    return isNumber(this.roll) ? this.roll : 0;
  }

  /** Pitch within half a turn either way, so a full turn draws like none. */
  private get wrappedPitch(): number {
    return isNumber(this.pitch) ? normalizeSignedAngle(this.pitch) : 0;
  }

  /**
   * Ladder distance for a pitch angle, in SVG units.
   *
   * TODO(designer): Figma 20108:141712 spaces the rungs 64 apart and gives
   * them no value. The default reads one rung as 10°.
   */
  private ladderUnits(degrees: number): number {
    const interval =
      isNumber(this.pitchTickInterval) && this.pitchTickInterval > 0
        ? clamp(
            this.pitchTickInterval,
            MIN_PITCH_TICK_INTERVAL,
            MAX_PITCH_TICK_INTERVAL
          )
        : DEFAULT_PITCH_TICK_INTERVAL;
    return (degrees * RUNG_SPACING) / interval;
  }

  /** Moves a group from ladder coordinates onto the face: slid by the pitch, tilted against the roll. */
  private get horizonTransform(): string {
    return `rotate(${-this.safeRoll}) translate(0 ${this.ladderUnits(this.wrappedPitch)})`;
  }

  /**
   * The face outline at `radius`: a circle, or in the `speed-depth` type the
   * circle cut to the strip between the two side bars.
   */
  private facePath(radius: number): string {
    if (!this.isNarrow) {
      return `M ${-radius} 0 A ${radius} ${radius} 0 1 1 ${radius} 0 A ${radius} ${radius} 0 1 1 ${-radius} 0 Z`;
    }
    const w = NARROW_FACE_HALF_WIDTH;
    const h = Math.sqrt(radius * radius - w * w);
    return `M ${-w} ${-h} A ${radius} ${radius} 0 0 1 ${w} ${-h} V ${h} A ${radius} ${radius} 0 0 1 ${-w} ${h} Z`;
  }

  /**
   * The ground, the horizon lines and the ladder, in ladder coordinates:
   * `y = 0` is the horizon and one rung is `RUNG_SPACING` up or down.
   *
   * The ladder repeats every full turn of pitch. Half a turn from each
   * horizon lies the inverted one, with the ground above it. Only the part
   * the face can show is drawn.
   */
  private renderHorizon(): SVGTemplateResult {
    const halfTurn = this.ladderUnits(180);
    const turn = 2 * halfTurn;
    const centre = -this.ladderUnits(this.wrappedPitch);
    const top = centre - FACE_RADIUS;
    const bottom = centre + FACE_RADIUS;

    const ground: SVGTemplateResult[] = [];
    for (let n = Math.ceil(top / turn - 0.5); n * turn <= bottom; n++) {
      const y = Math.max(n * turn, top);
      const height = Math.min(n * turn + halfTurn, bottom) - y;
      if (height > 0) {
        ground.push(
          svg`<rect class="ground" x=${-FACE_RADIUS} y=${y} width=${FACE_RADIUS * 2} height=${height} />`
        );
      }
    }

    const horizons: SVGTemplateResult[] = [];
    const directionLines: SVGTemplateResult[] = [];
    const reach = Math.min(FACE_RADIUS * 2, halfTurn);
    // A horizon just off the face still sends its direction lines across it.
    for (
      let m = Math.ceil((top - reach) / halfTurn);
      m * halfTurn <= bottom + reach;
      m++
    ) {
      const y = m * halfTurn;
      if (y >= top && y <= bottom) {
        horizons.push(
          svg`<line class="horizon-line" x1=${-FACE_RADIUS} x2=${FACE_RADIUS} y1=${y} y2=${y} />`
        );
      }
      if (this.showDirectionLines) {
        // The ground is below an upright horizon and above an inverted one.
        const end = y + (m % 2 === 0 ? reach : -reach);
        directionLines.push(
          svg`<path class="direction-lines" d="M ${-reach} ${end} L 0 ${y} L ${reach} ${end}" vector-effect="non-scaling-stroke" />`
        );
      }
    }

    // Rungs count out from each upright horizon and stop short of the inverted
    // one, so the ladder repeats with the ground whatever the interval.
    const rungs: SVGTemplateResult[] = [];
    for (
      let n = Math.floor((top + halfTurn) / turn);
      n * turn - halfTurn <= bottom;
      n++
    ) {
      const origin = n * turn;
      const first = Math.max(top, origin - halfTurn) - origin;
      const last = Math.min(bottom, origin + halfTurn) - origin;
      for (
        let j = Math.ceil(first / RUNG_SPACING);
        j * RUNG_SPACING <= last;
        j++
      ) {
        const offset = j * RUNG_SPACING;
        if (j === 0 || halfTurn - Math.abs(offset) < 0.5) {
          continue;
        }
        const y = origin + offset;
        rungs.push(
          svg`<line class="rung" x1=${-RUNG_HALF_WIDTH} x2=${RUNG_HALF_WIDTH} y1=${y} y2=${y} vector-effect="non-scaling-stroke" />`
        );
      }
    }

    return svg`
      <g class="horizon" transform=${this.horizonTransform}>
        ${ground} ${directionLines} ${rungs} ${horizons}
      </g>
    `;
  }

  /** The part of the face edge the roll scale band does not already draw. */
  private renderFaceOutline(): SVGTemplateResult {
    const r = FACE_RADIUS;
    let d = `M ${-r} 0 A ${r} ${r} 0 0 0 ${r} 0`;
    if (this.isNarrow) {
      const w = NARROW_FACE_HALF_WIDTH;
      const h = Math.sqrt(r * r - w * w);
      // The sides start where they leave the band's end cap, on the 45° line.
      d = `M ${-w} ${-w} V ${h} A ${r} ${r} 0 0 0 ${w} ${h} V ${-w}`;
    }
    return svg`<path class="face-outline" d=${d} vector-effect="non-scaling-stroke" />`;
  }

  /**
   * The setpoint marker, placed on the ladder at the setpoint pitch and
   * tilted to the setpoint roll, so it lines up with the vessel symbol when
   * both are reached. A setpoint that is not given follows the current value.
   *
   * TODO(designer): Figma 35754:88780 (`aviation-plane`, `Point`) draws the
   * marker 32 above the symbol and does not say what it marks. Confirm.
   */
  private renderSetpointMarker(clipId: string) {
    const hasPitch = isNumber(this.pitchSetpoint);
    const hasRoll = isNumber(this.rollSetpoint);
    if (!hasPitch && !hasRoll) {
      return nothing;
    }
    const pitch = hasPitch
      ? this.wrappedPitch +
        normalizeSignedAngle(this.pitchSetpoint! - this.wrappedPitch)
      : this.wrappedPitch;
    const roll = hasRoll ? this.rollSetpoint! : this.safeRoll;
    return svg`
      <g clip-path="url(#${clipId})">
        <g transform=${this.horizonTransform}>
          <g class="setpoint-marker" transform="translate(0 ${-this.ladderUnits(pitch)}) rotate(${roll})">
            <circle r="10" />
            <line x1="-20" x2="-12" y1="0" y2="0" />
            <line x1="12" x2="20" y1="0" y2="0" />
            <line x1="0" x2="0" y1="-20" y2="-12" />
          </g>
        </g>
      </g>
    `;
  }

  private renderVesselSymbol(): SVGTemplateResult {
    return svg`
      <g class="vessel-symbol">
        <path transform="translate(-120 -4)" d=${VESSEL_SYMBOL_PATH} />
        <circle r="4" />
      </g>
    `;
  }

  private renderRollPointer(): SVGTemplateResult {
    return svg`
      <g class="roll-pointer" transform="rotate(${-this.safeRoll})">
        ${hdgArrow(HdgArrowStyle.arrowHead, 0, this.priority)}
      </g>
    `;
  }

  /**
   * One side bar: filled from zero to the value, with a pill at the value.
   * The left one is mirrored so its tick lane faces outward.
   *
   * TODO(designer): Figma 20108:141499 draws both bars alike, filled upward
   * on a ±100 scale. Confirm that a greater depth should fill upward.
   */
  private renderGauge(
    name: 'speed' | 'depth',
    value: number,
    min: number,
    max: number,
    mirrored: boolean
  ) {
    if (!isNumber(min) || !isNumber(max) || max <= min) {
      return nothing;
    }
    const zero = clamp(0, min, max);
    const shown = isNumber(value) ? clamp(value, min, max) : zero;
    const step = linearTickInterval(GAUGE_HEIGHT, (max - min) / 2);
    const gauge = watchfaceLinear(
      {
        height: GAUGE_HEIGHT,
        width: GAUGE_WIDTH,
        scaleWidth: GAUGE_SCALE_WIDTH,
        minValue: min,
        maxValue: max,
      },
      [{min: Math.min(zero, shown), max: Math.max(zero, shown)}],
      {value: shown},
      {container: 'var(--instrument-frame-primary-color)'},
      {
        hideContainer: false,
        off: false,
        priority: this.priority,
        maskId: `${this._idPrefix}-${name}`,
      },
      {
        mainTickmarks: min < 0 && max > 0 ? [0] : [],
        primaryTickmarkInterval: step * 5,
        secondaryTickmarkInterval: step,
      },
      []
    );
    const x = mirrored ? -GAUGE_OFFSET : GAUGE_OFFSET;
    return svg`<g class="gauge-${name}" transform="translate(${x} 0)${mirrored ? ' scale(-1 1)' : ''}">${gauge}</g>`;
  }

  override render() {
    const labelled = !this.isNarrow && this.showLabels;
    const frame = computeRadialFrame({
      basePadding: this.isNarrow ? NARROW_BASE_PADDING : 24,
      labelWidthPx: labelled
        ? estimateLabelWidthPx(ROLL_SCALE_MARKS.map((mark) => mark.text))
        : 0,
      containerPx: measureContainerPx(this),
      faceDiameter: this.faceDiameter,
    });
    this._frame = frame;

    const half = this.isNarrow ? 45 : 90;
    const areas: WatchArea[] = [
      {
        startAngle: -half,
        endAngle: half,
        roundOutsideCut: true,
        roundInsideCut: true,
      },
    ];
    const showLabels = labelled && !frame.labelsHidden;
    const tickmarks: Tickmark[] = ROLL_SCALE_MARKS.filter((mark) =>
      this.isNarrow
        ? mark.angle === 0
        : showLabels || mark.type !== TickmarkType.textOnly
    ).map((mark) => ({...mark, text: showLabels ? mark.text : undefined}));

    const faceClip = `${this._idPrefix}-face`;
    const innerClip = `${this._idPrefix}-inner`;
    const classes = [
      'container',
      this.priority === Priority.enhanced ? 'enhanced' : '',
      this.showDirectionLines ? 'direction' : '',
    ].join(' ');

    return html`
      <div class=${classes}>
        <svg viewBox=${frame.viewBox}>
          <defs>
            <clipPath id=${faceClip}>
              <path d=${this.facePath(FACE_RADIUS)} />
            </clipPath>
          </defs>
          <g clip-path="url(#${faceClip})">${this.renderHorizon()}</g>
          ${this.renderFaceOutline()}
        </svg>
        <obc-watch
          .arcFrame=${frame}
          .watchCircleType=${WatchCircleType.single}
          .areas=${areas}
          .tickmarks=${tickmarks}
          .priority=${this.priority}
        ></obc-watch>
        <svg viewBox=${frame.viewBox}>
          <defs>
            <clipPath id=${innerClip}>
              <path d=${this.facePath(SCALE_INNER_RADIUS)} />
            </clipPath>
          </defs>
          ${this.renderSetpointMarker(innerClip)} ${this.renderVesselSymbol()}
          ${this.renderRollPointer()}
          ${
            this.isNarrow
              ? [
                  this.renderGauge(
                    'speed',
                    this.speed,
                    this.minSpeed,
                    this.maxSpeed,
                    true
                  ),
                  this.renderGauge(
                    'depth',
                    this.depth,
                    this.minDepth,
                    this.maxDepth,
                    false
                  ),
                ]
              : nothing
          }
        </svg>
      </div>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-attitude': ObcAttitude;
  }
}
