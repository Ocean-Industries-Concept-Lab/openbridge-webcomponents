import {LitElement, html, css, svg} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../decorator.js';

@customElement('obi-letter-d')
export class ObiLetterD extends LitElement {
  @property({type: Boolean}) useCssColor = false;

  private icon = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.1598 11.628C19.1598 13.468 18.8072 15.009 18.1018 16.251C17.3965 17.493 16.3768 18.4283 15.0428 19.057C13.7088 19.6857 12.0988 20 10.2128 20H5.58984V3.578H10.7188C12.4362 3.578 13.9235 3.88467 15.1808 4.498C16.4382 5.11134 17.4118 6.016 18.1018 7.212C18.8072 8.39267 19.1598 9.86467 19.1598 11.628ZM15.7098 11.72C15.7098 10.478 15.5258 9.45834 15.1578 8.661C14.7898 7.86367 14.2378 7.27334 13.5018 6.89C12.7812 6.50667 11.8995 6.315 10.8568 6.315H8.90184V17.24H10.4888C12.2368 17.24 13.5402 16.78 14.3988 15.86C15.2728 14.94 15.7098 13.56 15.7098 11.72Z" fill="currentColor"/>
</svg>
`;

  private iconCss = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M19.1598 11.628C19.1598 13.468 18.8072 15.009 18.1018 16.251C17.3965 17.493 16.3768 18.4283 15.0428 19.057C13.7088 19.6857 12.0988 20 10.2128 20H5.58984V3.578H10.7188C12.4362 3.578 13.9235 3.88467 15.1808 4.498C16.4382 5.11134 17.4118 6.016 18.1018 7.212C18.8072 8.39267 19.1598 9.86467 19.1598 11.628ZM15.7098 11.72C15.7098 10.478 15.5258 9.45834 15.1578 8.661C14.7898 7.86367 14.2378 7.27334 13.5018 6.89C12.7812 6.50667 11.8995 6.315 10.8568 6.315H8.90184V17.24H10.4888C12.2368 17.24 13.5402 16.78 14.3988 15.86C15.2728 14.94 15.7098 13.56 15.7098 11.72Z" style="fill: var(--element-active-color)"/>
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
    'obi-letter-d': ObiLetterD;
  }
}
