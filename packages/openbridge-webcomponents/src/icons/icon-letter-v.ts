import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-v')
export class ObiLetterV extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.4097 3.57812L13.7977 20.0001H10.1867L4.59766 3.57812H7.95566L11.1067 13.4451C11.1833 13.6445 11.2753 13.9665 11.3827 14.4111C11.5053 14.8558 11.628 15.3235 11.7507 15.8141C11.8733 16.2895 11.9577 16.7035 12.0037 17.0561C12.0497 16.7035 12.1263 16.2895 12.2337 15.8141C12.3563 15.3235 12.479 14.8558 12.6017 14.4111C12.7243 13.9665 12.8163 13.6445 12.8777 13.4451L16.0517 3.57812H19.4097Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.4097 3.57812L13.7977 20.0001H10.1867L4.59766 3.57812H7.95566L11.1067 13.4451C11.1833 13.6445 11.2753 13.9665 11.3827 14.4111C11.5053 14.8558 11.628 15.3235 11.7507 15.8141C11.8733 16.2895 11.9577 16.7035 12.0037 17.0561C12.0497 16.7035 12.1263 16.2895 12.2337 15.8141C12.3563 15.3235 12.479 14.8558 12.6017 14.4111C12.7243 13.9665 12.8163 13.6445 12.8777 13.4451L16.0517 3.57812H19.4097Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-v': ObiLetterV;
  }
}
