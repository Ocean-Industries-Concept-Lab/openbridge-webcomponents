import {LitElement, html, svg, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {ResizeController} from '@lit-labs/observers/resize-controller.js';
import {customElement} from '../../decorator.js';
import componentStyle from './speed-directions.css?inline';
import {
  VesselImage,
  renderVesselArt,
  vesselArt,
  WatchCircleType,
  innerRingRadiusFor,
  type VesselImageSrc,
} from '../watch/watch.js';
import {PaletteController} from '../../charthelpers/theme.js';
import {Tickmark, TickmarkType} from '../watch/tickmark.js';
import {rect} from '../../svghelpers/rectangular.js';
import {
  computeRadialFrame,
  measureContainerPx,
  NORTH_ARROW_WIDTH_PX,
} from '../../svghelpers/radial-frame.js';
import {
  SpeedDirectionsType,
  SpeedDirectionsFrameStyle,
  SpeedAxis,
  speedSteps,
  barLengthUnits,
  chevronCell,
  ATHWART_AXIS_OFFSET,
  VESSEL_CENTER_Y,
  FLAT_VIEWBOX,
  FRAME_HALF,
  AXIS_LINE_HALF,
  chordHalfLength,
} from './speed-directions-geometry.js';
import {
  renderSpeedChevrons,
  renderSpeedBar,
  renderAxisLine,
} from './speed-directions-art.js';

export {SpeedDirectionsType, SpeedDirectionsFrameStyle};

const COMPASS_TICKMARKS: Tickmark[] = [45, 135, 225, 315].map((angle) => ({
  angle,
  type: TickmarkType.main,
}));

/**
 * Speed Directions - all-in-one directional speed instrument showing a vessel
 * top view with speed indicators along the vessel axes.
 *
 * ## Features / Variants
 * - Three indicator types: stepped chevron arrows on three axes
 *   (`alongAthwartArrows`), proportional bars with chevron tips
 *   (`alongAthwartBars`), and two-axis chevrons (`longLatArrows`).
 * - Three frame styles: `standalone`, `framed` (rounded square with center
 *   cross lines), `compass` (watch face with main tickmarks and north arrow).
 * - Value-driven: signed speeds in knots; an indicator renders only when its
 *   speed property is defined.
 * - Configurable vessel image in every frame style via `vesselImage`.
 *
 * ## Usage Guidelines
 * Use for docking/maneuvering speed overviews. For a single stepped-arrow
 * readout, use `obc-speed-arrows` instead.
 *
 * @base-width: 384px
 * @base-height: 384px
 *
 * @property speedAlongKnots - Signed speed along the vessel axis: positive fore, negative aft.
 * @property speedAthwartBowKnots - Signed athwart speed at the bow: positive starboard, negative port.
 * @availableWhen speedAthwartBowKnots type!=longLatArrows
 * @property speedAthwartSternKnots - Signed athwart speed at the stern: positive starboard, negative port.
 * @availableWhen speedAthwartSternKnots type!=longLatArrows
 * @property speedAthwartKnots - Signed athwart speed at midship: positive starboard, negative port.
 * @availableWhen speedAthwartKnots type==longLatArrows
 * @property alongSpeedStepKnots - Knots per chevron step on the along axis.
 * @availableWhen alongSpeedStepKnots type!=alongAthwartBars
 * @property athwartSpeedStepKnots - Knots per chevron step on the athwart axes.
 * @availableWhen athwartSpeedStepKnots type!=alongAthwartBars
 * @property alongMaxSpeedKnots - Along speed mapped to the full bar length.
 * @availableWhen alongMaxSpeedKnots type==alongAthwartBars
 * @property athwartMaxSpeedKnots - Athwart speed mapped to the full bar length.
 * @availableWhen athwartMaxSpeedKnots type==alongAthwartBars
 * @property tintedArrows - Render inactive chevron bands as a tinted track.
 * @availableWhen tintedArrows type!=alongAthwartBars
 * @property vesselImage - Vessel image drawn at the center of the instrument. The standalone style
 *   draws it at twice the size for the chevron types, as in the design.
 * @property vesselImageSrc - Image URLs per palette (`{bright, day, dusk, night}`, SVG, PNG or data URLs)
 *   drawn instead of `vesselImage` in the same 160 × 160 box. A palette without a URL falls
 *   back to the nearest one (see `VesselImageSrc`).
 * @experimental The API of this component is under design review and may
 * change in a future release.
 */
@customElement('obc-speed-directions')
export class ObcSpeedDirections extends LitElement {
  // @ts-expect-error TS6133: the controller calls the render function on
  // resize of the element
  private _resizeController = new ResizeController(this, {});

  @property({type: String})
  type: SpeedDirectionsType = SpeedDirectionsType.alongAthwartArrows;

  @property({type: String})
  frameStyle: SpeedDirectionsFrameStyle = SpeedDirectionsFrameStyle.standalone;

  @property({type: Number})
  speedAlongKnots?: number = undefined;

  @property({type: Number})
  speedAthwartBowKnots?: number = undefined;

  @property({type: Number})
  speedAthwartSternKnots?: number = undefined;

  @property({type: Number})
  speedAthwartKnots?: number = undefined;

  @property({type: Number})
  alongSpeedStepKnots = 3;

  @property({type: Number})
  athwartSpeedStepKnots = 1;

  @property({type: Number})
  alongMaxSpeedKnots = 9;

  @property({type: Number})
  athwartMaxSpeedKnots = 3;

  @property({type: Boolean})
  tintedArrows = false;

  @property({type: String})
  vesselImage: VesselImage = VesselImage.psvTop;

  @property({type: Object, attribute: false})
  vesselImageSrc: VesselImageSrc | undefined;

  private readonly _palette = new PaletteController(this);

  private get isLongLat(): boolean {
    return this.type === SpeedDirectionsType.longLatArrows;
  }

  private axisSpeed(axis: SpeedAxis): number | undefined {
    switch (axis) {
      case 'along':
        return this.speedAlongKnots;
      case 'athwartBow':
        return this.speedAthwartBowKnots;
      case 'athwartStern':
        return this.speedAthwartSternKnots;
      case 'athwartMid':
        return this.speedAthwartKnots;
    }
  }

  private get axes(): SpeedAxis[] {
    return this.isLongLat
      ? ['along', 'athwartMid']
      : ['along', 'athwartBow', 'athwartStern'];
  }

  private stepKnots(axis: SpeedAxis): number {
    return axis === 'along'
      ? this.alongSpeedStepKnots
      : this.athwartSpeedStepKnots;
  }

  private renderChevronIndicators() {
    return this.axes.map((axis) => {
      const value = this.axisSpeed(axis);
      if (value === undefined) return nothing;
      const count = speedSteps(value, this.stepKnots(axis));
      const cell = chevronCell(this.type, this.frameStyle, axis, value >= 0);
      return renderSpeedChevrons(cell, count, this.tintedArrows);
    });
  }

  private renderVessel() {
    const standalone = this.frameStyle === SpeedDirectionsFrameStyle.standalone;
    const bars = this.type === SpeedDirectionsType.alongAthwartBars;
    const scale = standalone && !bars ? 2 : 1;
    return svg`<g transform="translate(0 ${VESSEL_CENTER_Y}) scale(${scale}) translate(-80 -80)">${renderVesselArt(vesselArt(this.vesselImage, this.vesselImageSrc), this._palette.current)}</g>`;
  }

  private renderContent() {
    const bars = this.type === SpeedDirectionsType.alongAthwartBars;
    if (bars) {
      return svg`${this.renderBarIndicators()}${this.renderVessel()}`;
    }
    return svg`${this.renderVessel()}${this.renderChevronIndicators()}`;
  }

  private renderBarIndicators() {
    const maxFor = (axis: SpeedAxis) =>
      axis === 'along' ? this.alongMaxSpeedKnots : this.athwartMaxSpeedKnots;
    return this.axes.map((axis) => {
      const value = this.axisSpeed(axis);
      if (value === undefined) return nothing;
      const length = barLengthUnits(value, maxFor(axis));
      const tip = speedSteps(value, this.stepKnots(axis));
      const originY =
        axis === 'athwartBow'
          ? -ATHWART_AXIS_OFFSET
          : axis === 'athwartStern'
            ? ATHWART_AXIS_OFFSET
            : 0;
      const rotation =
        axis === 'along' ? (value >= 0 ? 0 : 180) : value >= 0 ? 90 : 270;
      return renderSpeedBar(0, originY, rotation, length, tip);
    });
  }

  private renderFrame() {
    if (this.frameStyle !== SpeedDirectionsFrameStyle.framed) return nothing;
    return rect('speed-directions-frame', {
      width: FRAME_HALF * 2,
      height: FRAME_HALF * 2,
      strokeWidth: 1,
      strokeColor: 'var(--instrument-frame-tertiary-color)',
      fillColor: 'var(--instrument-frame-primary-color)',
      borderRadius: 8,
      strokePosition: 'inside',
    });
  }

  private renderAxisLines(halfAt: (offset: number) => number) {
    if (this.frameStyle === SpeedDirectionsFrameStyle.standalone) {
      return nothing;
    }
    const lines = [renderAxisLine('v', 0, halfAt(0))];
    if (this.isLongLat) {
      lines.push(renderAxisLine('h', 0, halfAt(0)));
    } else {
      lines.push(
        renderAxisLine('h', -ATHWART_AXIS_OFFSET, halfAt(-ATHWART_AXIS_OFFSET))
      );
      lines.push(
        renderAxisLine('h', ATHWART_AXIS_OFFSET, halfAt(ATHWART_AXIS_OFFSET))
      );
    }
    return lines;
  }

  private renderCompass() {
    const frame = computeRadialFrame({
      basePadding: 72,
      labelWidthPx: NORTH_ARROW_WIDTH_PX,
      containerPx: measureContainerPx(this),
    });
    const discRadius = innerRingRadiusFor(WatchCircleType.single);
    return html`<div class="container">
      <obc-watch
        .arcFrame=${frame}
        .watchCircleType=${WatchCircleType.single}
        .tickmarks=${COMPASS_TICKMARKS}
        .showLabels=${false}
        .northArrow=${!frame.labelsHidden}
      ></obc-watch>
      <svg
        viewBox=${frame.viewBox}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          r=${discRadius}
          fill="var(--instrument-frame-secondary-color)"
        ></circle>
        ${this.renderAxisLines((offset) => chordHalfLength(discRadius, offset))}
        ${this.renderContent()}
      </svg>
    </div>`;
  }

  override render() {
    if (this.frameStyle === SpeedDirectionsFrameStyle.compass) {
      return this.renderCompass();
    }
    return html`<div class="container">
      <svg
        viewBox=${FLAT_VIEWBOX}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        ${this.renderFrame()} ${this.renderAxisLines(() => AXIS_LINE_HALF)}
        ${this.renderContent()}
      </svg>
    </div>`;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-speed-directions': ObcSpeedDirections;
  }
}
