import {
  LitElement,
  PropertyValues,
  html,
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
  type WatchArea,
} from '../watch/watch.js';
import {Tickmark, TickmarkType} from '../watch/tickmark.js';
import {HdgArrowStyle, hdgArrow} from '../course-arrows/course-arrows.js';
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

/** Radius of the face, which is the watch's outer ring. */
const FACE_RADIUS = OUTER_RING_RADIUS;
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
 * Marks of the roll scale, which turns with the horizon under the fixed
 * pointer. The pointer sits on the side of the zero mark the vehicle rolls to.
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
 * the pitch. The roll scale turns with the horizon, and the pointer at the
 * top, which stays straight up like the symbol, reads the roll on it.
 *
 * ## Features / Variants
 *
 * - **Roll scale:** the band over the sky half of the face, labelled
 *   90/45/0/45/90. It turns with the horizon, so the fixed pointer sits on
 *   the side the vehicle rolls to. `showLabels` turns the labels off.
 * - **Full turns:** `pitch` and `roll` take any angle. Past ±90° of pitch the
 *   ladder runs on to the inverted horizon, with the ground above the sky,
 *   and the roll scale follows the sky to the lower half.
 * - **Pitch ladder:** one rung per `pitchTickInterval` degrees. A smaller
 *   interval magnifies the pitch; a larger one shows more of it.
 * - **Priority:** `priority` switches the symbol and the pointer between the
 *   `regular` and `enhanced` palette.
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
 * **TODO(designer)**: Figma 20108:142407 shows no pitch values on the ladder.
 *
 * @base-width: 384px
 * @base-height: 384px
 *
 * @property pitch - Pitch in degrees, positive with the front up. The horizon drops below the
 *   symbol as it rises. Any angle is accepted and wraps over a full turn.
 * @property roll - Roll in degrees, positive with the right side down. The horizon and the
 *   roll scale turn the other way, as they appear from on board. Any angle is accepted.
 * @property pitchTickInterval - Degrees of pitch between two ladder rungs, from 0.1 to 90. Default
 *   `10`, which shows about ±29° on the face.
 * @property showLabels - When `true` (default), labels the roll scale.
 * @property priority - Palette of the symbol and the pointer: `regular` or `enhanced`.
 * @property faceDiameter - Outer-ring diameter in CSS pixels. When set, the instrument renders at a
 *   fixed size, so instruments that share the value have rings of the same size.
 * @experimental
 */
@customElement('obc-attitude')
export class ObcAttitude extends LitElement {
  @property({type: Number}) pitch = 0;
  @property({type: Number}) roll = 0;
  @property({type: Number}) pitchTickInterval = 10;
  @property({type: Boolean, attribute: false}) showLabels = true;
  @property({type: String}) priority: Priority = Priority.regular;
  @property({type: Number, attribute: 'face-diameter'})
  faceDiameter: number | undefined;

  /** Clip ids are looked up in the whole document, so each instance needs its own. */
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

  /**
   * Turn of the roll scale, in degrees clockwise. Its zero mark points at the
   * sky, so it turns with the horizon and swaps sides once the pitch passes
   * vertical, where the vehicle is upside down and the sky is below.
   */
  private get rollScaleRotation(): number {
    const upsideDown = Math.abs(this.wrappedPitch) > 90;
    return -this.safeRoll + (upsideDown ? 180 : 0);
  }

  /** Moves the horizon from ladder coordinates onto the face: slid by the pitch, tilted against the roll. */
  private get horizonTransform(): string {
    return `rotate(${-this.safeRoll}) translate(0 ${this.ladderUnits(this.wrappedPitch)})`;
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
    for (let m = Math.ceil(top / halfTurn); m * halfTurn <= bottom; m++) {
      const y = m * halfTurn;
      horizons.push(
        svg`<line class="horizon-line" x1=${-FACE_RADIUS} x2=${FACE_RADIUS} y1=${y} y2=${y} />`
      );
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
        ${ground} ${rungs} ${horizons}
      </g>
    `;
  }

  /**
   * The part of the face edge the roll scale band does not already draw. It
   * turns with the band so the two keep meeting at the band's ends.
   */
  private renderFaceOutline(): SVGTemplateResult {
    const r = FACE_RADIUS;
    return svg`<path class="face-outline" transform="rotate(${this.rollScaleRotation})" d="M ${-r} 0 A ${r} ${r} 0 0 0 ${r} 0" vector-effect="non-scaling-stroke" />`;
  }

  private renderVesselSymbol(): SVGTemplateResult {
    return svg`
      <g class="vessel-symbol">
        <path transform="translate(-120 -4)" d=${VESSEL_SYMBOL_PATH} />
        <circle r="4" />
      </g>
    `;
  }

  /**
   * The roll pointer. It is fixed to the vehicle like the symbol, so it stays
   * straight up and the roll scale turns under it.
   *
   * TODO(designer): Figma 20108:142406 wraps this arrow in a rotator tool and
   * keeps the scale still. The review chose the fixed pointer.
   */
  private renderRollPointer(): SVGTemplateResult {
    return svg`
      <g class="roll-pointer">
        ${hdgArrow(HdgArrowStyle.arrowHead, 0, this.priority)}
      </g>
    `;
  }

  override render() {
    const frame = computeRadialFrame({
      basePadding: 24,
      labelWidthPx: this.showLabels
        ? estimateLabelWidthPx(ROLL_SCALE_MARKS.map((mark) => mark.text))
        : 0,
      containerPx: measureContainerPx(this),
      faceDiameter: this.faceDiameter,
    });
    this._frame = frame;

    const areas: WatchArea[] = [
      {
        startAngle: -90,
        endAngle: 90,
        roundOutsideCut: true,
        roundInsideCut: true,
      },
    ];
    const showLabels = this.showLabels && !frame.labelsHidden;
    const tickmarks: Tickmark[] = ROLL_SCALE_MARKS.filter(
      (mark) => showLabels || mark.type !== TickmarkType.textOnly
    ).map((mark) => ({...mark, text: showLabels ? mark.text : undefined}));

    const faceClip = `${this._idPrefix}-face`;
    const enhanced = this.priority === Priority.enhanced;

    return html`
      <div class="container ${enhanced ? 'enhanced' : ''}">
        <svg viewBox=${frame.viewBox}>
          <defs>
            <clipPath id=${faceClip}>
              <circle r=${FACE_RADIUS} />
            </clipPath>
          </defs>
          <g clip-path="url(#${faceClip})">${this.renderHorizon()}</g>
          ${this.renderFaceOutline()}
        </svg>
        <obc-watch
          .arcFrame=${frame}
          .rotation=${this.rollScaleRotation}
          .watchCircleType=${WatchCircleType.single}
          .areas=${areas}
          .tickmarks=${tickmarks}
          .priority=${this.priority}
        ></obc-watch>
        <svg viewBox=${frame.viewBox}>
          ${this.renderVesselSymbol()} ${this.renderRollPointer()}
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
