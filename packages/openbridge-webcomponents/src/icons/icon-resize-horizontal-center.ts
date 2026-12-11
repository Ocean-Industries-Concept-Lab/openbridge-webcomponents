import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-resize-horizontal-center')
export class ObiResizeHorizontalCenter extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M15 4C15 3.44772 14.5523 3 14 3C13.4477 3 13 3.44772 13 4C13 4.55228 13.4477 5 14 5C14.5523 5 15 4.55228 15 4Z" fill="currentColor"/>
<path d="M11 4C11 3.44772 10.5523 3 10 3C9.44772 3 9 3.44772 9 4C9 4.55228 9.44772 5 10 5C10.5523 5 11 4.55228 11 4Z" fill="currentColor"/>
<path d="M14 7C14.5523 7 15 7.44772 15 8C15 8.55228 14.5523 9 14 9C13.4477 9 13 8.55228 13 8C13 7.44772 13.4477 7 14 7Z" fill="currentColor"/>
<path d="M11 8C11 7.44772 10.5523 7 10 7C9.44772 7 9 7.44771 9 8C9 8.55228 9.44772 9 10 9C10.5523 9 11 8.55228 11 8Z" fill="currentColor"/>
<path d="M14 11C14.5523 11 15 11.4477 15 12C15 12.5523 14.5523 13 14 13C13.4477 13 13 12.5523 13 12C13 11.4477 13.4477 11 14 11Z" fill="currentColor"/>
<path d="M11 12C11 11.4477 10.5523 11 10 11C9.44772 11 9 11.4477 9 12C9 12.5523 9.44772 13 10 13C10.5523 13 11 12.5523 11 12Z" fill="currentColor"/>
<path d="M14 15C14.5523 15 15 15.4477 15 16C15 16.5523 14.5523 17 14 17C13.4477 17 13 16.5523 13 16C13 15.4477 13.4477 15 14 15Z" fill="currentColor"/>
<path d="M15 20C15 19.4477 14.5523 19 14 19C13.4477 19 13 19.4477 13 20C13 20.5523 13.4477 21 14 21C14.5523 21 15 20.5523 15 20Z" fill="currentColor"/>
<path d="M10 15C10.5523 15 11 15.4477 11 16C11 16.5523 10.5523 17 10 17C9.44772 17 9 16.5523 9 16C9 15.4477 9.44772 15 10 15Z" fill="currentColor"/>
<path d="M11 20C11 19.4477 10.5523 19 10 19C9.44772 19 9 19.4477 9 20C9 20.5523 9.44772 21 10 21C10.5523 21 11 20.5523 11 20Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M15 4C15 3.44772 14.5523 3 14 3C13.4477 3 13 3.44772 13 4C13 4.55228 13.4477 5 14 5C14.5523 5 15 4.55228 15 4Z" style="fill: var(--element-active-color)"/>
<path d="M11 4C11 3.44772 10.5523 3 10 3C9.44772 3 9 3.44772 9 4C9 4.55228 9.44772 5 10 5C10.5523 5 11 4.55228 11 4Z" style="fill: var(--element-active-color)"/>
<path d="M14 7C14.5523 7 15 7.44772 15 8C15 8.55228 14.5523 9 14 9C13.4477 9 13 8.55228 13 8C13 7.44772 13.4477 7 14 7Z" style="fill: var(--element-active-color)"/>
<path d="M11 8C11 7.44772 10.5523 7 10 7C9.44772 7 9 7.44771 9 8C9 8.55228 9.44772 9 10 9C10.5523 9 11 8.55228 11 8Z" style="fill: var(--element-active-color)"/>
<path d="M14 11C14.5523 11 15 11.4477 15 12C15 12.5523 14.5523 13 14 13C13.4477 13 13 12.5523 13 12C13 11.4477 13.4477 11 14 11Z" style="fill: var(--element-active-color)"/>
<path d="M11 12C11 11.4477 10.5523 11 10 11C9.44772 11 9 11.4477 9 12C9 12.5523 9.44772 13 10 13C10.5523 13 11 12.5523 11 12Z" style="fill: var(--element-active-color)"/>
<path d="M14 15C14.5523 15 15 15.4477 15 16C15 16.5523 14.5523 17 14 17C13.4477 17 13 16.5523 13 16C13 15.4477 13.4477 15 14 15Z" style="fill: var(--element-active-color)"/>
<path d="M15 20C15 19.4477 14.5523 19 14 19C13.4477 19 13 19.4477 13 20C13 20.5523 13.4477 21 14 21C14.5523 21 15 20.5523 15 20Z" style="fill: var(--element-active-color)"/>
<path d="M10 15C10.5523 15 11 15.4477 11 16C11 16.5523 10.5523 17 10 17C9.44772 17 9 16.5523 9 16C9 15.4477 9.44772 15 10 15Z" style="fill: var(--element-active-color)"/>
<path d="M11 20C11 19.4477 10.5523 19 10 19C9.44772 19 9 19.4477 9 20C9 20.5523 9.44772 21 10 21C10.5523 21 11 20.5523 11 20Z" style="fill: var(--element-active-color)"/>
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
    'obi-resize-horizontal-center': ObiResizeHorizontalCenter;
  }
}
