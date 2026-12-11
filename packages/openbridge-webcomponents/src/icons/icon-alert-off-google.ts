import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-alert-off-google')
export class ObiAlertOffGoogle extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M17.9999 15.15L15.9999 13.15V10C15.9999 8.9 15.6082 7.95833 14.8249 7.175C14.0416 6.39167 13.0999 6 11.9999 6C11.5666 6 11.1499 6.06667 10.7499 6.2C10.3499 6.33333 9.98324 6.53333 9.6499 6.8L8.1999 5.35C8.53324 5.08333 8.89157 4.85 9.2749 4.65C9.65824 4.45 10.0666 4.3 10.4999 4.2V3.5C10.4999 3.08333 10.6457 2.72917 10.9374 2.4375C11.2291 2.14583 11.5832 2 11.9999 2C12.4166 2 12.7707 2.14583 13.0624 2.4375C13.3541 2.72917 13.4999 3.08333 13.4999 3.5V4.2C14.8332 4.53333 15.9166 5.2375 16.7499 6.3125C17.5832 7.3875 17.9999 8.61667 17.9999 10V15.15ZM11.9999 22C11.4499 22 10.9791 21.8042 10.5874 21.4125C10.1957 21.0208 9.9999 20.55 9.9999 20H13.9999C13.9999 20.55 13.8041 21.0208 13.4124 21.4125C13.0207 21.8042 12.5499 22 11.9999 22Z" fill="currentColor"/>
<path d="M3.9999 19V17H5.9999V10C5.9999 9.62851 6.03222 9.26083 6.09685 8.89694L1.3999 4.2L2.7999 2.8L6.8499 6.85L8.3499 8.35L21.1999 21.2L19.7999 22.6L16.1499 19H3.9999ZM14.1999 17H7.9999V10.8L14.1999 17Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M17.9999 15.15L15.9999 13.15V10C15.9999 8.9 15.6082 7.95833 14.8249 7.175C14.0416 6.39167 13.0999 6 11.9999 6C11.5666 6 11.1499 6.06667 10.7499 6.2C10.3499 6.33333 9.98324 6.53333 9.6499 6.8L8.1999 5.35C8.53324 5.08333 8.89157 4.85 9.2749 4.65C9.65824 4.45 10.0666 4.3 10.4999 4.2V3.5C10.4999 3.08333 10.6457 2.72917 10.9374 2.4375C11.2291 2.14583 11.5832 2 11.9999 2C12.4166 2 12.7707 2.14583 13.0624 2.4375C13.3541 2.72917 13.4999 3.08333 13.4999 3.5V4.2C14.8332 4.53333 15.9166 5.2375 16.7499 6.3125C17.5832 7.3875 17.9999 8.61667 17.9999 10V15.15ZM11.9999 22C11.4499 22 10.9791 21.8042 10.5874 21.4125C10.1957 21.0208 9.9999 20.55 9.9999 20H13.9999C13.9999 20.55 13.8041 21.0208 13.4124 21.4125C13.0207 21.8042 12.5499 22 11.9999 22Z" style="fill: var(--element-active-color)"/>
<path d="M3.9999 19V17H5.9999V10C5.9999 9.62851 6.03222 9.26083 6.09685 8.89694L1.3999 4.2L2.7999 2.8L6.8499 6.85L8.3499 8.35L21.1999 21.2L19.7999 22.6L16.1499 19H3.9999ZM14.1999 17H7.9999V10.8L14.1999 17Z" fill-rule="evenodd" clip-rule="evenodd" style="fill: var(--element-active-color)"/>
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
    'obi-alert-off-google': ObiAlertOffGoogle;
  }
}
