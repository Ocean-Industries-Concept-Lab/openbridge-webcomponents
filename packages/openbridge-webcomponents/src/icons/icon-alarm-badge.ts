import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-alarm-badge')
export class ObiAlarmBadge extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.5975 3.45245L2.11771 18.6539C1.68114 19.4365 1.46286 19.8278 1.49988 20.1481C1.53218 20.4276 1.68072 20.6806 1.90907 20.8449C2.17079 21.0333 2.61886 21.0333 3.51501 21.0333H20.4696C21.3655 21.0333 21.8134 21.0333 22.0751 20.845C22.3035 20.6806 22.452 20.4277 22.4844 20.1483C22.5214 19.828 22.3033 19.4367 21.8671 18.6542L13.3923 3.45281C12.936 2.63423 12.7078 2.22495 12.4073 2.08895C12.1453 1.97039 11.8449 1.97035 11.5829 2.08884C11.2824 2.22476 11.0541 2.63399 10.5975 3.45245Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.5975 3.45245L2.11771 18.6539C1.68114 19.4365 1.46286 19.8278 1.49988 20.1481C1.53218 20.4276 1.68072 20.6806 1.90907 20.8449C2.17079 21.0333 2.61886 21.0333 3.51501 21.0333H20.4696C21.3655 21.0333 21.8134 21.0333 22.0751 20.845C22.3035 20.6806 22.452 20.4277 22.4844 20.1483C22.5214 19.828 22.3033 19.4367 21.8671 18.6542L13.3923 3.45281C12.936 2.63423 12.7078 2.22495 12.4073 2.08895C12.1453 1.97039 11.8449 1.97035 11.5829 2.08884C11.2824 2.22476 11.0541 2.63399 10.5975 3.45245Z" style="fill: var(--element-active-color)"/>
</svg>
`;

  override render() {
    return html`
      <div class="wrapper">${this.useCssColor ? this.iconCss : this.icon}</div>
    `;
  }

  static override styles = css`
    .wrapper {
      height: 100%;
      width: 100%;
      line-height: 0;
    }
    .wrapper > * {
      height: 100%;
      width: 100%;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'obi-alarm-badge': ObiAlarmBadge;
  }
}
