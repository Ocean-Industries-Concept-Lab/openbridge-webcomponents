import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-n')
export class ObiLetterN extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.1914 20.0001H15.0054L7.66841 7.44213H7.57641C7.59174 7.81013 7.60707 8.18579 7.62241 8.56913C7.63774 8.95246 7.65307 9.34346 7.66841 9.74213C7.69907 10.1255 7.72207 10.5165 7.73741 10.9151C7.75274 11.3138 7.76807 11.7125 7.78341 12.1111V20.0001H4.81641V3.57812H8.97941L16.2934 16.0211H16.3624C16.3471 15.6685 16.3317 15.3081 16.3164 14.9401C16.3011 14.5568 16.2857 14.1811 16.2704 13.8131C16.2704 13.4298 16.2627 13.0465 16.2474 12.6631C16.2321 12.2798 16.2167 11.8965 16.2014 11.5131V3.57812H19.1914V20.0001Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.1914 20.0001H15.0054L7.66841 7.44213H7.57641C7.59174 7.81013 7.60707 8.18579 7.62241 8.56913C7.63774 8.95246 7.65307 9.34346 7.66841 9.74213C7.69907 10.1255 7.72207 10.5165 7.73741 10.9151C7.75274 11.3138 7.76807 11.7125 7.78341 12.1111V20.0001H4.81641V3.57812H8.97941L16.2934 16.0211H16.3624C16.3471 15.6685 16.3317 15.3081 16.3164 14.9401C16.3011 14.5568 16.2857 14.1811 16.2704 13.8131C16.2704 13.4298 16.2627 13.0465 16.2474 12.6631C16.2321 12.2798 16.2167 11.8965 16.2014 11.5131V3.57812H19.1914V20.0001Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-n': ObiLetterN;
  }
}
