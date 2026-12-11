import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-p')
export class ObiLetterP extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12.0353 3.57812C14.1666 3.57812 15.7152 4.03046 16.6812 4.93513C17.6626 5.83979 18.1532 7.08946 18.1532 8.68413C18.1532 9.38946 18.0459 10.0718 17.8313 10.7311C17.6166 11.3751 17.2562 11.9501 16.7502 12.4561C16.2442 12.9621 15.5849 13.3608 14.7723 13.6521C13.9596 13.9435 12.9553 14.0891 11.7593 14.0891H10.2183V20.0001H6.90625V3.57812H12.0353ZM11.8513 6.31513H10.2183V11.3751H11.4142C12.1196 11.3751 12.7176 11.2908 13.2083 11.1221C13.7143 10.9381 14.1053 10.6545 14.3812 10.2711C14.6572 9.88779 14.7953 9.38946 14.7953 8.77612C14.7953 7.94812 14.5576 7.33479 14.0823 6.93613C13.6069 6.52213 12.8632 6.31513 11.8513 6.31513Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12.0353 3.57812C14.1666 3.57812 15.7152 4.03046 16.6812 4.93513C17.6626 5.83979 18.1532 7.08946 18.1532 8.68413C18.1532 9.38946 18.0459 10.0718 17.8313 10.7311C17.6166 11.3751 17.2562 11.9501 16.7502 12.4561C16.2442 12.9621 15.5849 13.3608 14.7723 13.6521C13.9596 13.9435 12.9553 14.0891 11.7593 14.0891H10.2183V20.0001H6.90625V3.57812H12.0353ZM11.8513 6.31513H10.2183V11.3751H11.4142C12.1196 11.3751 12.7176 11.2908 13.2083 11.1221C13.7143 10.9381 14.1053 10.6545 14.3812 10.2711C14.6572 9.88779 14.7953 9.38946 14.7953 8.77612C14.7953 7.94812 14.5576 7.33479 14.0823 6.93613C13.6069 6.52213 12.8632 6.31513 11.8513 6.31513Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-p': ObiLetterP;
  }
}
