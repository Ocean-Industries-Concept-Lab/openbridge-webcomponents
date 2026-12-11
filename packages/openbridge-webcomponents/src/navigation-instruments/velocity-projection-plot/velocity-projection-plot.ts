import {
  LitElement,
  SVGTemplateResult,
  html,
  nothing,
  svg,
  unsafeCSS,
} from 'lit';
import {property} from 'lit/decorators.js';
import compentStyle from './velocity-projection-plot.css?inline';
import '../watch/watch.js';
import {
  VesselImage,
  VesselImageSize,
  vesselArt,
  type VesselImageSrc,
} from '../watch/watch.js';
import {customElement} from '../../decorator.js';
import {degToRad, clamp} from '../../svghelpers/math.js';

export interface VelocityProjectionDatapoint {
  startAngleDeg: number;
  endAngleDeg: number;
  ratioWindEnergyOrExcessSpeed: number; // If the ratio is below 1, the value is the ratio of wind energy, if it is above 1, the value is the ratio of excess speed
  ratioTotalEnergy: number;
}

/**
 *
 * @base-width: 384px
 * @base-height: 384px
 *
 * @property vesselImageSrc - Image URLs per palette (`{bright, day, dusk, night}`, SVG, PNG or data URLs)
 *   drawn instead of `vesselImage` in the same 160 × 160 box. A palette without a URL falls
 *   back to the nearest one (see `VesselImageSrc`).
 * @availableWhen currentWindSpeedKnots currentWindFromDirection!=null
 * @experimental
 */
@customElement('obc-velocity-projection-plot')
export class ObcVelocityProjectionPlot extends LitElement {
  @property({type: Array, attribute: false})
  dataPoints: VelocityProjectionDatapoint[] = [];
  @property({type: Number})
  currentWindFromDirection: number | null = null;
  @property({type: Number})
  currentWindSpeedKnots: number | null = null;
  @property({type: Number})
  currentFromDirection: number | null = null;
  @property({type: Number})
  currentSpeedKnots: number | null = null;
  @property({type: String})
  vesselImage: VesselImage = VesselImage.cargoWindTop;
  @property({type: Object, attribute: false})
  vesselImageSrc: VesselImageSrc | undefined;
  override render() {
    const width = 320;
    const viewBox = `-${width / 2} -${width / 2} ${width} ${width}`;
    const currentLevel =
      this.currentSpeedKnots == null
        ? null
        : clamp(Math.round(this.currentSpeedKnots), 0, 4);

    return html`
      <div class="container">
        <obc-watch
          crosshairEnabled
          northArrow
          .vessels=${[
            {
              size: VesselImageSize.small,
              ...vesselArt(this.vesselImage, this.vesselImageSrc),
              transform: '',
            },
          ]}
          .windFromDirectionDeg=${this.currentWindFromDirection}
          .windKnots=${this.currentWindSpeedKnots}
          .currentFromDirectionDeg=${this.currentFromDirection}
          .current=${currentLevel}
          .padding=${70}
        >
        </obc-watch>
        <svg viewBox="${viewBox}">${this.renderPlotLines()}</svg>
      </div>
    `;
  }

  private isSelected(dp: VelocityProjectionDatapoint): boolean {
    if (this.currentWindFromDirection != null) {
      return (
        dp.startAngleDeg <= this.currentWindFromDirection &&
        dp.endAngleDeg >= this.currentWindFromDirection
      );
    }
    return true;
  }
  private color(dp: VelocityProjectionDatapoint): {
    totalEnergy: string;
    windEnergy: string;
    speed: string;
  } {
    if (this.isSelected(dp)) {
      return {
        totalEnergy: 'var(--instrument-frame-tertiary-color)',
        windEnergy: 'var(--instrument-enhanced-tertiary-color)',
        speed: 'var(--instrument-enhanced-secondary-color)',
      };
    } else {
      return {
        totalEnergy: 'var(--instrument-frame-primary-color)',
        windEnergy: 'var(--instrument-frame-secondary-color)',
        speed: 'var(--instrument-frame-secondary-color)',
      };
    }
  }

  private renderPlotLines(): SVGTemplateResult {
    const innerRadius = 65 / 2;

    const dataPoints = this.dataPoints;
    const maxLength = Math.max(
      ...dataPoints.map(
        (dp) => dp.ratioWindEnergyOrExcessSpeed * dp.ratioTotalEnergy
      ),
      ...dataPoints.map((dp) => dp.ratioTotalEnergy)
    );

    const elements = dataPoints.map((dp) => {
      const startAngle = degToRad(dp.startAngleDeg) - Math.PI / 2;
      const endAngle = degToRad(dp.endAngleDeg) - Math.PI / 2;

      const c = this.color(dp);

      const totalEnergyRadius =
        (100 - innerRadius) * (dp.ratioTotalEnergy / maxLength) + innerRadius;
      const windEnergyOrExcessSpeedRadius =
        (totalEnergyRadius - innerRadius) * dp.ratioWindEnergyOrExcessSpeed +
        innerRadius;

      const innerArchPath = `M ${Math.cos(endAngle) * innerRadius} ${Math.sin(endAngle) * innerRadius} A ${innerRadius} ${innerRadius} 0 0 0 ${Math.cos(startAngle) * innerRadius} ${Math.sin(startAngle) * innerRadius}`;

      const totalEnergyArchPath = `${Math.cos(startAngle) * totalEnergyRadius} ${Math.sin(startAngle) * totalEnergyRadius} A ${totalEnergyRadius} ${totalEnergyRadius} 0 0 1 ${Math.cos(endAngle) * totalEnergyRadius} ${Math.sin(endAngle) * totalEnergyRadius}`;

      const windEnergyOrExcessSpeedArchPath = `${Math.cos(startAngle) * windEnergyOrExcessSpeedRadius} ${Math.sin(startAngle) * windEnergyOrExcessSpeedRadius} A ${windEnergyOrExcessSpeedRadius} ${windEnergyOrExcessSpeedRadius} 1 0 1 ${Math.cos(endAngle) * windEnergyOrExcessSpeedRadius} ${Math.sin(endAngle) * windEnergyOrExcessSpeedRadius}`;

      const windEnergyOrExcessSpeedArchPathReverse = `${Math.cos(endAngle) * windEnergyOrExcessSpeedRadius} ${Math.sin(endAngle) * windEnergyOrExcessSpeedRadius} A ${windEnergyOrExcessSpeedRadius} ${windEnergyOrExcessSpeedRadius} 1 0 0 ${Math.cos(startAngle) * windEnergyOrExcessSpeedRadius} ${Math.sin(startAngle) * windEnergyOrExcessSpeedRadius}`;
      const windEnergyPie = svg`<path d="${innerArchPath} L ${windEnergyOrExcessSpeedArchPath} Z" fill=${c.windEnergy} stroke=${c.windEnergy} stroke-width="1" />`;
      const windEnergyArch = svg`<path d="M${windEnergyOrExcessSpeedArchPath}" fill="none" stroke=${c.windEnergy} stroke-width="1" />`;
      const totalEnergyArch = svg`
      <path d="M${totalEnergyArchPath}" fill="none" stroke="var(--border-silhouette-color)" stroke-width="2" />
      <path d="M${totalEnergyArchPath}" fill="none" stroke="var(--element-inactive-color)" stroke-width="1" />
      `;

      const totalEneryPie = svg`<path d="${innerArchPath} L ${totalEnergyArchPath} Z" fill=${c.totalEnergy}/>`;

      const speedPie =
        dp.ratioWindEnergyOrExcessSpeed > 1
          ? svg`<path d="M${totalEnergyArchPath} L ${windEnergyOrExcessSpeedArchPathReverse} Z" fill=${c.speed}/>`
          : nothing;

      const maxRadius =
        Math.max(totalEnergyRadius, windEnergyOrExcessSpeedRadius) + 0.5;
      const minRadius = innerRadius - 0.5;
      const startLine = svg`<line x1="${Math.cos(startAngle) * minRadius}" y1="${Math.sin(startAngle) * minRadius}" x2="${Math.cos(startAngle) * maxRadius}" y2="${Math.sin(startAngle) * maxRadius}" stroke="var(--border-silhouette-color)" stroke-width="1" />`;
      const endLine = svg`<line x1="${Math.cos(endAngle) * minRadius}" y1="${Math.sin(endAngle) * minRadius}" x2="${Math.cos(endAngle) * maxRadius}" y2="${Math.sin(endAngle) * maxRadius}" stroke="var(--border-silhouette-color)" stroke-width="1" />`;
      return svg`<g>
      ${totalEneryPie}
        ${windEnergyPie}
        ${speedPie}
        ${totalEnergyArch}
        ${windEnergyArch}
        ${startLine}
        ${endLine}
      </g>`;
    });

    return svg`<g>
        ${elements}
      </g>`;
  }

  static override styles = unsafeCSS(compentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-velocity-projection-plot': ObcVelocityProjectionPlot;
  }
}
