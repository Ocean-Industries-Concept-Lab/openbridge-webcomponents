import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-error-fill')
export class ObiErrorFill extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12ZM15.833 17.2422L17.2471 15.8281L13.4189 12L17.2471 8.17188L15.833 6.75781L12.0049 10.5859L8.17676 6.75781L6.7627 8.17188L10.5908 12L6.7627 15.8281L8.17676 17.2422L12.0049 13.4141L15.833 17.2422Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12ZM15.833 17.2422L17.2471 15.8281L13.4189 12L17.2471 8.17188L15.833 6.75781L12.0049 10.5859L8.17676 6.75781L6.7627 8.17188L10.5908 12L6.7627 15.8281L8.17676 17.2422L12.0049 13.4141L15.833 17.2422Z" fill-rule="evenodd" clip-rule="evenodd" style="fill: var(--element-active-color)"/>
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
    'obi-error-fill': ObiErrorFill;
  }
}
