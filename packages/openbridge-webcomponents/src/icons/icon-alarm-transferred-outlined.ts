import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-alarm-transferred-outlined')
export class ObiAlarmTransferredOutlined extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12.7071 9.79297L17.9142 15.0001L12.7071 20.2072L11.2929 18.793L14.0858 16.0001H6.5V14.0001H14.0858L11.2929 11.2072L12.7071 9.79297Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/>
<path d="M11.1161 1.53418C11.4911 0.822031 12.5108 0.821852 12.8856 1.53418L22.8837 20.5342C23.212 21.1585 22.8082 21.9008 22.1367 21.9912L21.999 22H2.00083C1.29554 21.9998 0.827406 21.2968 1.06039 20.6602L1.11606 20.5342L11.1161 1.53418ZM11.9999 2L21.999 21H2.00083L11.9999 2Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12.7071 9.79297L17.9142 15.0001L12.7071 20.2072L11.2929 18.793L14.0858 16.0001H6.5V14.0001H14.0858L11.2929 11.2072L12.7071 9.79297Z" fill-rule="evenodd" clip-rule="evenodd" style="fill: var(--element-active-color)"/>
<path d="M11.1161 1.53418C11.4911 0.822031 12.5108 0.821852 12.8856 1.53418L22.8837 20.5342C23.212 21.1585 22.8082 21.9008 22.1367 21.9912L21.999 22H2.00083C1.29554 21.9998 0.827406 21.2968 1.06039 20.6602L1.11606 20.5342L11.1161 1.53418ZM11.9999 2L21.999 21H2.00083L11.9999 2Z" fill-rule="evenodd" clip-rule="evenodd" style="fill: var(--element-active-color)"/>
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
    'obi-alarm-transferred-outlined': ObiAlarmTransferredOutlined;
  }
}
