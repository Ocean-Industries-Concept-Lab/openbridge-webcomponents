import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-caution-rectified-outlined')
export class ObiCautionRectifiedOutlined extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.2002 3C20.1942 3.00011 20.9999 3.80585 21 4.7998V19.2002C20.9999 20.1942 20.1942 20.9999 19.2002 21H4.7998C3.80585 20.9999 3.00011 20.1942 3 19.2002V4.7998C3.00011 3.80585 3.80585 3.00011 4.7998 3H19.2002ZM4.7998 4C4.35813 4.00011 4.00011 4.35813 4 4.7998V19.2002C4.00011 19.6419 4.35813 19.9999 4.7998 20H19.2002C19.6419 19.9999 19.9999 19.6419 20 19.2002V4.7998C19.9999 4.35813 19.6419 4.00011 19.2002 4H4.7998Z" fill="currentColor"/>
<path d="M18.2071 9.20706L10.5 16.9142L5.79291 12.2071L7.20712 10.7928L10.5 14.0857L16.7929 7.79285L18.2071 9.20706Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.2002 3C20.1942 3.00011 20.9999 3.80585 21 4.7998V19.2002C20.9999 20.1942 20.1942 20.9999 19.2002 21H4.7998C3.80585 20.9999 3.00011 20.1942 3 19.2002V4.7998C3.00011 3.80585 3.80585 3.00011 4.7998 3H19.2002ZM4.7998 4C4.35813 4.00011 4.00011 4.35813 4 4.7998V19.2002C4.00011 19.6419 4.35813 19.9999 4.7998 20H19.2002C19.6419 19.9999 19.9999 19.6419 20 19.2002V4.7998C19.9999 4.35813 19.6419 4.00011 19.2002 4H4.7998Z" style="fill: var(--element-active-color)"/>
<path d="M18.2071 9.20706L10.5 16.9142L5.79291 12.2071L7.20712 10.7928L10.5 14.0857L16.7929 7.79285L18.2071 9.20706Z" fill-rule="evenodd" clip-rule="evenodd" style="fill: var(--element-active-color)"/>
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
    'obi-caution-rectified-outlined': ObiCautionRectifiedOutlined;
  }
}
