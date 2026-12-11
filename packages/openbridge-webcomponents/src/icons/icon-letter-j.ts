import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-j')
export class ObiLetterJ extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.125 20.253C9.54236 20.253 9.0287 20.2147 8.58403 20.138C8.1547 20.0613 7.77903 19.9617 7.45703 19.839V17.033C7.79436 17.1403 8.1547 17.24 8.53803 17.332C8.92136 17.4087 9.3277 17.447 9.75703 17.447C10.171 17.447 10.539 17.3703 10.861 17.217C11.183 17.0637 11.436 16.78 11.62 16.366C11.804 15.9367 11.896 15.331 11.896 14.549V3.578H15.208V14.503C15.208 15.883 14.9934 16.9947 14.564 17.838C14.15 18.6813 13.5597 19.2947 12.793 19.678C12.0264 20.0613 11.137 20.253 10.125 20.253Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.125 20.253C9.54236 20.253 9.0287 20.2147 8.58403 20.138C8.1547 20.0613 7.77903 19.9617 7.45703 19.839V17.033C7.79436 17.1403 8.1547 17.24 8.53803 17.332C8.92136 17.4087 9.3277 17.447 9.75703 17.447C10.171 17.447 10.539 17.3703 10.861 17.217C11.183 17.0637 11.436 16.78 11.62 16.366C11.804 15.9367 11.896 15.331 11.896 14.549V3.578H15.208V14.503C15.208 15.883 14.9934 16.9947 14.564 17.838C14.15 18.6813 13.5597 19.2947 12.793 19.678C12.0264 20.0613 11.137 20.253 10.125 20.253Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-j': ObiLetterJ;
  }
}
