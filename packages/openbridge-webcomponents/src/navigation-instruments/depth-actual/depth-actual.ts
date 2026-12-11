import {LitElement, html, css, nothing} from 'lit';
import {customElement} from '../../decorator.js';
import {
  formatLinearLabel,
  watchfaceLinear,
  LINEAR_LABEL_GAP,
  LINEAR_LABEL_SPACING,
} from '../../building-blocks/instrument-linear/instrument-linear.js';
import {property, state} from 'lit/decorators.js';
import type {PropertyValues} from 'lit';
import {VesselImage} from '../watch/watch.js';
import {
  renderVesselArt,
  vesselArt,
  type VesselImageSrc,
} from '../watch/vessel.js';
import {PaletteController} from '../../charthelpers/theme.js';
import {AdviceMixin, syncAdviceAlias} from '../../svghelpers/advice-mixin.js';
import {
  negateAdvice,
  type AdviceInput,
  ADVICE_ICON_SIZE_LINEAR,
  type ResolvedAdvice,
} from '../../svghelpers/advice.js';
import {Priority} from '../types.js';
import {
  DEPTH_RANGES,
  resolveDepthRange,
  type DepthRange,
} from '../depth/depth-shared.js';

/** Drawn frame and its box, in viewBox units, as on the design canvas. */
const FRAME = 336;
const HALF_FRAME = FRAME / 2;
const BOX = 384;
/** The design's label spacing: with labels the box grows by this on every side. */
const FRAME_RADIUS = 8;
/** The gauge pill: bar lane plus tick lane, at the frame's right edge. */
const GAUGE_WIDTH = 72;
const SCALE_WIDTH = 24;
/** Keel of the fore silhouettes in the 160-unit art, measured from its centre. */
const VESSEL_KEEL_OFFSET = 7;
const VESSEL_ART_HALF = 80;

/**
 * `<obc-depth-actual>` — draught and depth below the keel in cross section.
 *
 * A vessel sits on the waterline with its keel on the draft line; the seabed
 * pattern starts at the depth line. The gauge pill on the right fills from
 * the surface to the draft (dark) and to the depth (light) and marks the
 * depth with a pill. The three design ranges (Shallow 25, Regular 100, Deep
 * 1000) also decide how much air shows above the waterline and how large
 * the vessel is drawn; `autoRange` steps between them as the depth changes.
 *
 * With `showLabels` the box grows by the design's label spacing on every
 * side so the label column fits inside it, the way the external scale
 * reserves its label band; without labels the box is the bare frame margin.
 *
 * @base-width: 384px
 * @base-height: 384px
 *
 * @property depth - Depth below the surface.
 * @property draft - Draught, drawn as the vessel's keel line.
 * @property advice - Advice zones on the gauge, in depth units.
 * @property vesselScale - Factor on the range's vessel size.
 * @availableWhen vesselScale vesselImage!=''
 * @property vesselImage - Fore-view silhouette.
 * @property vesselImageSrc - Image URLs per palette (`{bright, day, dusk, night}`, SVG, PNG or data URLs)
 *   drawn instead of `vesselImage` in the same 160 × 160 box. A palette without a URL falls
 *   back to the nearest one (see `VesselImageSrc`).
 * @property priority - `enhanced` draws the fills and lines in the enhanced palette.
 * @property showLabels - Label the scale ends and the primary ladder beside the frame.
 * @property ranges - Range ladder shared with `obc-depth`.
 * @property maxDepth - Explicit scale maximum; wins over `autoRange`.
 * @property autoRange - Steps the ladder with `depth`.
 * @availableWhen autoRange maxDepth==undefined
 * @property instrumentRange - Alias of `maxDepth`, kept for existing consumers.
 * @property primaryTickmarkInterval - Overrides the range's primary tick interval.
 * @property secondaryTickmarkInterval - Overrides the range's secondary tick interval.
 * @stable
 */
@customElement('obc-depth-actual')
export class ObcDepthActual extends AdviceMixin(LitElement) {
  @property({type: Number}) depth = 0;
  @property({type: Number}) draft = 0;
  /** @deprecated Alias of `advices`. Ranges in depth units. */
  @property({type: Array}) advice?: AdviceInput[];
  @property({type: Number}) vesselScale = 1;
  @property({type: String}) vesselImage: VesselImage = VesselImage.psvFore;
  @property({type: Object, attribute: false})
  vesselImageSrc: VesselImageSrc | undefined;
  @property({type: String}) priority: Priority = Priority.regular;
  @property({type: Boolean, attribute: false}) showLabels = true;

  @property({type: Array, attribute: false}) ranges: readonly DepthRange[] =
    DEPTH_RANGES;
  @property({type: Number}) maxDepth?: number = undefined;
  @property({type: Boolean}) autoRange = false;
  @property({type: Number}) primaryTickmarkInterval?: number = undefined;
  @property({type: Number}) secondaryTickmarkInterval?: number = undefined;

  /** @deprecated Use `maxDepth`. */
  @property({type: Number})
  get instrumentRange(): number | undefined {
    return this.maxDepth;
  }
  set instrumentRange(value: number | undefined) {
    this.maxDepth = value;
  }

  @state() private _range: DepthRange = DEPTH_RANGES[1];

  private readonly _palette = new PaletteController(this);

  override willUpdate(changed: PropertyValues) {
    syncAdviceAlias(this, this.advice);
    if (
      changed.has('depth') ||
      changed.has('maxDepth') ||
      changed.has('autoRange') ||
      changed.has('ranges')
    ) {
      this._range = resolveDepthRange({
        ranges: this.ranges,
        maxDepth: this.maxDepth,
        autoRange: this.autoRange,
        dataMax: this.depth,
        current: this._range,
      });
    }
  }

  /** The range in use. */
  get range(): DepthRange {
    return this._range;
  }

  /** Scale space is positive-up, so depths are negated. */
  private _toValue(value: number) {
    return -value;
  }

  private _getAdvice(): ResolvedAdvice[] {
    // Scale space is positive-up and depth grows downward.
    return this.resolveAdvices(this.depth).map(negateAdvice);
  }

  override render() {
    const range = this._range;
    const maxDepth = range.maxDepth;
    const airHeight = range.airFraction * FRAME;
    const waterHeight = FRAME - airHeight;
    const waterTop = -HALF_FRAME + airHeight;
    const unitsPerDepth = waterHeight / maxDepth;
    const toY = (depth: number) => waterTop + depth * unitsPerDepth;
    const dividerX = HALF_FRAME - GAUGE_WIDTH;
    const scaleX = HALF_FRAME - SCALE_WIDTH;
    // The icon column follows the labels, so the box grows for it too.
    const iconRoom = this.advices?.some((a) => a.showIcon)
      ? ADVICE_ICON_SIZE_LINEAR + (this.showLabels ? 0 : LINEAR_LABEL_GAP)
      : 0;
    const box =
      BOX + 2 * ((this.showLabels ? LINEAR_LABEL_SPACING : 0) + iconRoom);
    const primary =
      this.primaryTickmarkInterval ?? range.primaryTickmarkInterval;
    const secondary =
      this.secondaryTickmarkInterval ?? range.secondaryTickmarkInterval;
    const darkColor =
      this.priority === Priority.enhanced
        ? 'var(--instrument-enhanced-secondary-color)'
        : 'var(--instrument-regular-secondary-color)';
    const vesselFactor = range.vesselScale * this.vesselScale;
    const depthY = toY(Math.min(this.depth, maxDepth));

    const frameOutline = `M ${HALF_FRAME} 0
      V ${-HALF_FRAME + FRAME_RADIUS}
      a ${FRAME_RADIUS} ${FRAME_RADIUS} 0 0 0 ${-FRAME_RADIUS} ${-FRAME_RADIUS}
      H ${-HALF_FRAME + FRAME_RADIUS}
      a ${FRAME_RADIUS} ${FRAME_RADIUS} 0 0 0 ${-FRAME_RADIUS} ${FRAME_RADIUS}
      V ${HALF_FRAME - FRAME_RADIUS}
      a ${FRAME_RADIUS} ${FRAME_RADIUS} 0 0 0 ${FRAME_RADIUS} ${FRAME_RADIUS}
      H ${HALF_FRAME - FRAME_RADIUS}
      a ${FRAME_RADIUS} ${FRAME_RADIUS} 0 0 0 ${FRAME_RADIUS} ${-FRAME_RADIUS}
      Z`;

    return html`
      <div class="container">
        <svg viewBox="${-box / 2} ${-box / 2} ${box} ${box}">
          <defs>
            <mask id="frameMask">
              <rect
                x=${-HALF_FRAME}
                y=${-HALF_FRAME}
                width=${FRAME}
                height=${FRAME}
                rx=${FRAME_RADIUS}
                fill="white"
              />
            </mask>
            <clipPath id="waterClip">
              <rect
                x=${-HALF_FRAME}
                y=${waterTop}
                width=${FRAME}
                height=${waterHeight}
                rx=${FRAME_RADIUS}
              />
            </clipPath>
            <pattern
              id="seabedPattern"
              patternUnits="userSpaceOnUse"
              patternTransform="matrix(8 0 0 16 ${-HALF_FRAME} ${depthY})"
              preserveAspectRatio="none"
              viewBox="0 0 16 32"
              width="1"
              height="1"
            >
              <g id="seabedInner">
                <rect
                  x="6"
                  y="6"
                  width="4"
                  height="4"
                  fill="var(--instrument-frame-tertiary-color)"
                />
              </g>
              <use xlink:href="#seabedInner" transform="translate(-16 0)" />
              <use xlink:href="#seabedInner" transform="translate(-8 16)" />
              <use xlink:href="#seabedInner" transform="translate(8 16)" />
            </pattern>
          </defs>

          <g mask="url(#frameMask)">
            <rect
              class="water"
              x=${-HALF_FRAME}
              y=${waterTop}
              width=${FRAME}
              height=${waterHeight}
              rx=${FRAME_RADIUS}
              fill="var(--instrument-frame-secondary-color)"
            />
            <rect
              class="seabed"
              x=${-HALF_FRAME}
              y=${depthY}
              width=${dividerX + HALF_FRAME}
              height=${HALF_FRAME - depthY}
              fill="url(#seabedPattern)"
            />
            <g
              transform="translate(${-GAUGE_WIDTH / 2}, ${
                toY(this.draft) - VESSEL_KEEL_OFFSET * vesselFactor
              }) scale(${vesselFactor}) translate(${-VESSEL_ART_HALF}, ${-VESSEL_ART_HALF})"
            >
              ${this.vesselImage ? renderVesselArt(vesselArt(this.vesselImage, this.vesselImageSrc), this._palette.current) : nothing}
            </g>
            <line
              class="draft-line"
              x1=${-HALF_FRAME}
              x2=${dividerX}
              y1=${toY(this.draft)}
              y2=${toY(this.draft)}
              stroke=${darkColor}
              stroke-width="1"
              vector-effect="non-scaling-stroke"
            />
            <line
              class="depth-line"
              x1=${-HALF_FRAME}
              x2=${dividerX}
              y1=${depthY}
              y2=${depthY}
              stroke=${darkColor}
              stroke-width="1"
              vector-effect="non-scaling-stroke"
            />
            <rect
              class="scale-lane"
              clip-path="url(#waterClip)"
              x=${scaleX}
              y=${waterTop}
              width=${SCALE_WIDTH}
              height=${waterHeight}
              fill="var(--instrument-frame-primary-color)"
            />
            <line
              class="divider"
              x1=${dividerX}
              x2=${dividerX}
              y1=${waterTop}
              y2=${HALF_FRAME}
              stroke="var(--instrument-frame-tertiary-color)"
              stroke-width="1"
              vector-effect="non-scaling-stroke"
            />
          </g>

          <g
            transform="translate(${dividerX + GAUGE_WIDTH / 2}, ${
              waterTop + waterHeight / 2
            })"
          >
            ${watchfaceLinear(
              {
                height: waterHeight,
                minValue: this._toValue(maxDepth),
                maxValue: this._toValue(0),
                width: GAUGE_WIDTH,
                scaleWidth: SCALE_WIDTH,
              },
              [
                {
                  min: this._toValue(Math.min(this.depth, maxDepth)),
                  max: this._toValue(0),
                },
                {
                  min: this._toValue(this.draft),
                  max: this._toValue(0),
                  fill: darkColor,
                },
              ],
              // A depth at or past the range end has no place to mark.
              // TODO(designer): the design's Deep example hides it; primary
              // ticks stay 20 units against the design's 24 (#1248).
              this.depth < maxDepth
                ? {value: this._toValue(this.depth)}
                : undefined,
              {container: 'var(--instrument-frame-primary-color)'},
              {
                hideContainer: true,
                hideTrack: true,
                off: false,
                priority: this.priority,
              },
              {
                primaryTickmarkInterval: primary,
                secondaryTickmarkInterval: secondary,
                labels: this.showLabels,
                labelFormatter: (v) => formatLinearLabel(-v),
              },
              this._getAdvice()
            )}
          </g>

          <path
            d=${frameOutline}
            stroke="var(--instrument-frame-tertiary-color)"
            fill="none"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      </div>
    `;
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
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-depth-actual': ObcDepthActual;
  }
}
