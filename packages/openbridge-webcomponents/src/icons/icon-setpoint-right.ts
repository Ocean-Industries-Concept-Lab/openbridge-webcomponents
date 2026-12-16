import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-setpoint-right')
export class ObiSetpointRight extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M7 7.20369C7 6.2152 8.17595 5.65095 9 6.24404L16.2777 11.1723C16.8633 11.5688 16.8634 12.4314 16.2779 12.8281L9 17.7598C8.17595 18.3529 7 17.7887 7 16.8002L7 7.20369Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M7 7.20369C7 6.2152 8.17595 5.65095 9 6.24404L16.2777 11.1723C16.8633 11.5688 16.8634 12.4314 16.2779 12.8281L9 17.7598C8.17595 18.3529 7 17.7887 7 16.8002L7 7.20369Z" style="fill: var(--element-active-color)"/>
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
    'obi-setpoint-right': ObiSetpointRight;
  }
}
