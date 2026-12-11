import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-x')
export class ObiLetterX extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.5407 20.0001H15.7457L11.8817 13.6751L7.99469 20.0001H4.42969L9.88069 11.5361L4.77469 3.57812H8.45469L12.0427 9.55813L15.5847 3.57812H19.1497L14.0207 11.6741L19.5407 20.0001Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.5407 20.0001H15.7457L11.8817 13.6751L7.99469 20.0001H4.42969L9.88069 11.5361L4.77469 3.57812H8.45469L12.0427 9.55813L15.5847 3.57812H19.1497L14.0207 11.6741L19.5407 20.0001Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-x': ObiLetterX;
  }
}
