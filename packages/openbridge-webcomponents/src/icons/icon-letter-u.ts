import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-u')
export class ObiLetterU extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M18.6833 14.2041C18.6833 15.3388 18.438 16.3661 17.9473 17.2861C17.4566 18.1908 16.713 18.9115 15.7163 19.4481C14.7196 19.9695 13.4623 20.2301 11.9443 20.2301C9.78231 20.2301 8.13398 19.6781 6.99931 18.5741C5.87998 17.4548 5.32031 15.9828 5.32031 14.1581V3.57812H8.63231V13.6981C8.63231 15.0475 8.91598 16.0135 9.48331 16.5961C10.0506 17.1635 10.9016 17.4471 12.0363 17.4471C12.8183 17.4471 13.4546 17.3091 13.9453 17.0331C14.436 16.7571 14.7963 16.3431 15.0263 15.7911C15.2716 15.2238 15.3943 14.5185 15.3943 13.6751V3.57812H18.6833V14.2041Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M18.6833 14.2041C18.6833 15.3388 18.438 16.3661 17.9473 17.2861C17.4566 18.1908 16.713 18.9115 15.7163 19.4481C14.7196 19.9695 13.4623 20.2301 11.9443 20.2301C9.78231 20.2301 8.13398 19.6781 6.99931 18.5741C5.87998 17.4548 5.32031 15.9828 5.32031 14.1581V3.57812H8.63231V13.6981C8.63231 15.0475 8.91598 16.0135 9.48331 16.5961C10.0506 17.1635 10.9016 17.4471 12.0363 17.4471C12.8183 17.4471 13.4546 17.3091 13.9453 17.0331C14.436 16.7571 14.7963 16.3431 15.0263 15.7911C15.2716 15.2238 15.3943 14.5185 15.3943 13.6751V3.57812H18.6833V14.2041Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-u': ObiLetterU;
  }
}
