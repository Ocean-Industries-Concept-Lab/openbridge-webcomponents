import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-warning-shelved')
export class ObiWarningShelved extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<path d="M17 11.5C18.5217 11.5 19.8191 12.0359 20.8916 13.1084C21.9641 14.1809 22.5 15.4783 22.5 17C22.5 18.5217 21.9641 19.8191 20.8916 20.8916C19.8191 21.9641 18.5217 22.5 17 22.5C15.4783 22.5 14.1809 21.9641 13.1084 20.8916C12.0359 19.8191 11.5 18.5217 11.5 17C11.5 15.4783 12.0359 14.1809 13.1084 13.1084C14.1809 12.0359 15.4783 11.5 17 11.5ZM16.25 13.5V17.3105L18.4697 19.5303L19.5303 18.4697L17.75 16.6895V13.5H16.25Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/>
<use xlink:href="#stroke0_16232_1845" fill="currentColor"/>
<mask id="stroke1_16232_1845" fill="white">
<use xlink:href="#stroke0_16232_1845"/>
</mask>
<path d="M12 2C17.5228 2 22 6.47715 22 12C22 12.0329 21.9981 12.0658 21.9971 12.0986C20.7267 10.8037 18.9573 10 17 10C13.134 10 10 13.134 10 17C10 18.9573 10.8037 20.7267 12.0986 21.9971C12.0658 21.9981 12.0329 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2Z" stroke-width="2" stroke="currentColor" mask="url(#stroke1_16232_1845)"/>
<defs>
<path id="stroke0_16232_1845" d="M12 2C17.5228 2 22 6.47715 22 12C22 12.0329 21.9981 12.0658 21.9971 12.0986C20.7267 10.8037 18.9573 10 17 10C13.134 10 10 13.134 10 17C10 18.9573 10.8037 20.7267 12.0986 21.9971C12.0658 21.9981 12.0329 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2Z"/>
</defs>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<path d="M17 11.5C18.5217 11.5 19.8191 12.0359 20.8916 13.1084C21.9641 14.1809 22.5 15.4783 22.5 17C22.5 18.5217 21.9641 19.8191 20.8916 20.8916C19.8191 21.9641 18.5217 22.5 17 22.5C15.4783 22.5 14.1809 21.9641 13.1084 20.8916C12.0359 19.8191 11.5 18.5217 11.5 17C11.5 15.4783 12.0359 14.1809 13.1084 13.1084C14.1809 12.0359 15.4783 11.5 17 11.5ZM16.25 13.5V17.3105L18.4697 19.5303L19.5303 18.4697L17.75 16.6895V13.5H16.25Z" fill-rule="evenodd" clip-rule="evenodd" style="fill: var(--element-neutral-color)"/>
<use xlink:href="#stroke0_16232_1845" style="fill: var(--alert-warning-color)"/>
<mask id="stroke1_16232_1845" fill="white">
<use xlink:href="#stroke0_16232_1845"/>
</mask>
<path d="M12 2C17.5228 2 22 6.47715 22 12C22 12.0329 21.9981 12.0658 21.9971 12.0986C20.7267 10.8037 18.9573 10 17 10C13.134 10 10 13.134 10 17C10 18.9573 10.8037 20.7267 12.0986 21.9971C12.0658 21.9981 12.0329 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2Z" stroke-width="2" style="stroke: var(--alert-warning-outline-color)" mask="url(#stroke1_16232_1845)"/>
<defs>
<path id="stroke0_16232_1845" d="M12 2C17.5228 2 22 6.47715 22 12C22 12.0329 21.9981 12.0658 21.9971 12.0986C20.7267 10.8037 18.9573 10 17 10C13.134 10 10 13.134 10 17C10 18.9573 10.8037 20.7267 12.0986 21.9971C12.0658 21.9981 12.0329 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2Z"/>
</defs>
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
    'obi-warning-shelved': ObiWarningShelved;
  }
}
