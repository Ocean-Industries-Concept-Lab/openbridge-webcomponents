import {LitElement, PropertyValues, html, unsafeCSS} from 'lit';
import {property, query, state} from 'lit/decorators.js';
import compentStyle from './graph-mini.css?inline';
import uPlot from 'uplot';
import {customElement} from '../../decorator.js';

/**
 * The y range of the mini graph: a fixed end stays as given, a free end gets
 * 10 % of the span between the two ends in use as padding.
 */
export function graphMiniRange(
  dataMin: number,
  dataMax: number,
  minY: number | undefined,
  maxY: number | undefined
): [number, number] {
  const top = maxY ?? dataMax;
  const bottom = minY ?? dataMin;
  const padding = (top - bottom) * 0.1;
  return [minY ?? bottom - padding, maxY ?? top + padding];
}

/**
 * @element obc-graph-mini
 * @description A mini graph component
 *
 * @base-width: 48px
 * @base-height: 48px
 *
 * @property data - The data to display in the graph, first array is the x values, second array is the y values
 * @beta
 */
@customElement('obc-graph-mini')
export class ObcGraphMini extends LitElement {
  @property({type: Array})
  data: [number[], number[]] = [[], []];

  @property({type: Number})
  minY: number | undefined;

  @property({type: Number})
  maxY: number | undefined;

  @query('#chart')
  chart!: HTMLDivElement;

  @state()
  private y: number = 24;

  private uplot: uPlot | null = null;

  private getCssColor(name: string) {
    const color = getComputedStyle(this).getPropertyValue(name).trim();
    return color;
  }

  override firstUpdated() {
    const opts = {
      width: 32,
      height: 32,
      scales: {
        x: {time: false, show: false},
        y: {
          auto: true,
          show: false,
          range: (
            _self: uPlot,
            initMin: number,
            initMax: number,
            _scaleKey: string
          ) => {
            return graphMiniRange(initMin, initMax, this.minY, this.maxY);
          },
        },
      },
      series: [
        {},
        {
          stroke: this.getCssColor('--element-neutral-color'),
          width: 1,
          points: {show: false},
        },
      ],
      axes: [
        {show: false},
        {ticks: {show: false}, show: false, grid: {show: false}},
      ],
      legend: {show: false},
      cursor: {show: false},
    };

    this.uplot = new uPlot(opts, this.data, this.chart);
    requestAnimationFrame(() => this.updateY());
  }

  updatePalette() {
    if (!this.uplot) {
      return;
    }
    const stroke = this.getCssColor('--element-neutral-color');
    // @ts-expect-error - stroke is not a property of the Series interface
    this.uplot.setSeries(1, {stroke: stroke, width: 1, points: {show: false}});
  }

  private updateY() {
    if (!this.uplot) {
      return;
    }
    const lastY = this.data[1][this.data[1].length - 1];
    // @ts-expect-error - valToPct is not a property of the Scale interface
    const yRatio = this.uplot.scales.y.valToPct(lastY);
    // An empty series has no last value; the dot then rests on the baseline.
    this.y = Number.isFinite(yRatio) ? yRatio * 32 - 3 : 0;
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('data')) {
      this.updatePalette();
      this.uplot?.setData(this.data);
      requestAnimationFrame(() => this.updateY());
    }
  }

  override render() {
    return html`
      <div class="chart-container">
        <div id="chart">
          <div id="dot" style="transform: translateY(${-this.y}px);"></div>
        </div>
      </div>
    `;
  }

  static override styles = unsafeCSS(compentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-graph-mini': ObcGraphMini;
  }
}
