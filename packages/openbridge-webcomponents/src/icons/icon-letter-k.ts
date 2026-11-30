import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-k')
export class ObiLetterK extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.5757 20.0001H15.7807L11.3187 12.9621L9.82372 14.0891V20.0001H6.51172V3.57812H9.82372V11.1681C10.0844 10.8155 10.3374 10.4705 10.5827 10.1331C10.8434 9.78046 11.1041 9.43546 11.3647 9.09812L15.8037 3.57812H19.5067L13.6877 10.8231L19.5757 20.0001Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.5757 20.0001H15.7807L11.3187 12.9621L9.82372 14.0891V20.0001H6.51172V3.57812H9.82372V11.1681C10.0844 10.8155 10.3374 10.4705 10.5827 10.1331C10.8434 9.78046 11.1041 9.43546 11.3647 9.09812L15.8037 3.57812H19.5067L13.6877 10.8231L19.5757 20.0001Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-k': ObiLetterK;
  }
}
