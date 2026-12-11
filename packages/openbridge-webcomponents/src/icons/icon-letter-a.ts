import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-a')
export class ObiLetterA extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M16.3076 20L15.0196 15.952H8.99363L7.70563 20H4.14062L10.0056 3.50903H13.9846L19.8726 20H16.3076ZM12.9496 9.21303C12.873 8.9677 12.7733 8.65337 12.6506 8.27003C12.528 7.87137 12.4053 7.4727 12.2826 7.07403C12.1753 6.66003 12.0833 6.30737 12.0066 6.01603C11.93 6.3227 11.8303 6.69837 11.7076 7.14303C11.585 7.57237 11.4623 7.98637 11.3396 8.38503C11.2323 8.76837 11.148 9.04437 11.0866 9.21303L9.84463 13.169H14.2146L12.9496 9.21303Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M16.3076 20L15.0196 15.952H8.99363L7.70563 20H4.14062L10.0056 3.50903H13.9846L19.8726 20H16.3076ZM12.9496 9.21303C12.873 8.9677 12.7733 8.65337 12.6506 8.27003C12.528 7.87137 12.4053 7.4727 12.2826 7.07403C12.1753 6.66003 12.0833 6.30737 12.0066 6.01603C11.93 6.3227 11.8303 6.69837 11.7076 7.14303C11.585 7.57237 11.4623 7.98637 11.3396 8.38503C11.2323 8.76837 11.148 9.04437 11.0866 9.21303L9.84463 13.169H14.2146L12.9496 9.21303Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-a': ObiLetterA;
  }
}
