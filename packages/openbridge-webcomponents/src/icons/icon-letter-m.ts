import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-m')
export class ObiLetterM extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.2581 20.0001L6.14106 6.95913H6.04906C6.0644 7.26579 6.0874 7.71812 6.11806 8.31613C6.14873 8.89879 6.1794 9.53513 6.21006 10.2251C6.24073 10.8998 6.25606 11.5285 6.25606 12.1111V20.0001H3.28906V3.57812H7.84306L11.8451 16.2281H11.9141L16.1691 3.57812H20.7001V20.0001H17.5951V11.9731C17.5951 11.4365 17.6027 10.8461 17.6181 10.2021C17.6487 9.54279 17.6717 8.92179 17.6871 8.33913C17.7177 7.74113 17.7407 7.28879 17.7561 6.98213H17.6641L13.2941 20.0001H10.2581Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.2581 20.0001L6.14106 6.95913H6.04906C6.0644 7.26579 6.0874 7.71812 6.11806 8.31613C6.14873 8.89879 6.1794 9.53513 6.21006 10.2251C6.24073 10.8998 6.25606 11.5285 6.25606 12.1111V20.0001H3.28906V3.57812H7.84306L11.8451 16.2281H11.9141L16.1691 3.57812H20.7001V20.0001H17.5951V11.9731C17.5951 11.4365 17.6027 10.8461 17.6181 10.2021C17.6487 9.54279 17.6717 8.92179 17.6871 8.33913C17.7177 7.74113 17.7407 7.28879 17.7561 6.98213H17.6641L13.2941 20.0001H10.2581Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-m': ObiLetterM;
  }
}
