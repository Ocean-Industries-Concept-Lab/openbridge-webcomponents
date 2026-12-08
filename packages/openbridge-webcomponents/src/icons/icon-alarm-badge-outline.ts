import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-alarm-badge-outline')
export class ObiAlarmBadgeOutline extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M11.9949 5.05318L4.1963 19.0333H19.7887L11.9949 5.05318ZM2.11784 18.6539L10.5977 3.45245C11.0542 2.63399 11.2825 2.22476 11.5831 2.08884C11.8451 1.97035 12.1454 1.97039 12.4074 2.08895C12.7079 2.22495 12.9361 2.63423 13.3925 3.45281L21.8672 18.6542C22.3035 19.4367 22.5216 19.828 22.4845 20.1483C22.4522 20.4277 22.3036 20.6806 22.0753 20.845C21.8136 21.0333 21.3656 21.0333 20.4697 21.0333H3.51514C2.619 21.0333 2.17093 21.0333 1.9092 20.8449C1.68086 20.6806 1.53231 20.4276 1.50001 20.1481C1.46299 19.8278 1.68127 19.4365 2.11784 18.6539Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M11.9949 5.05318L4.1963 19.0333H19.7887L11.9949 5.05318ZM2.11784 18.6539L10.5977 3.45245C11.0542 2.63399 11.2825 2.22476 11.5831 2.08884C11.8451 1.97035 12.1454 1.97039 12.4074 2.08895C12.7079 2.22495 12.9361 2.63423 13.3925 3.45281L21.8672 18.6542C22.3035 19.4367 22.5216 19.828 22.4845 20.1483C22.4522 20.4277 22.3036 20.6806 22.0753 20.845C21.8136 21.0333 21.3656 21.0333 20.4697 21.0333H3.51514C2.619 21.0333 2.17093 21.0333 1.9092 20.8449C1.68086 20.6806 1.53231 20.4276 1.50001 20.1481C1.46299 19.8278 1.68127 19.4365 2.11784 18.6539Z" fill-rule="evenodd" clip-rule="evenodd" style="fill: var(--element-active-color)"/>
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
    'obi-alarm-badge-outline': ObiAlarmBadgeOutline;
  }
}
