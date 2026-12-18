import {LitElement, html, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../../decorator.js';
import componentStyle from './alert-floating-item.css?inline';

import '../floating-item/floating-item.js';
import '../../icons/icon-alarm-unacknowledged-iec.js';
import {
  ObcFloatingItemType,
  ObcFloatingItemDirection,
  ObcFloatingItemLineType,
  ObcFloatingItemLiveRole,
} from '../floating-item/floating-item.js';

/**
 * `<obc-alert-floating-item>` – A floating alert message that overlays the interface with a built-in alert icon.
 *
 * @availableWhen hasDay hasTimestamp==true
 * @availableWhen action2 action==true
 * @slot primary-icon - Custom main icon, projected into the child only when `type="application"` (the built-in alert icon is used otherwise).
 * @slot title - Title or heading of the alert message.
 * @slot description - Detailed message text.
 * @slot time - Timestamp label (e.g., "09:12:46").
 * @slot day - Day label (e.g., "Yesterday").
 * @slot action - Primary action button label/content.
 * @slot action2 - Secondary action button label/content.
 * @fires {CustomEvent} action-click - When the primary action button is clicked.
 * @fires {CustomEvent} action2-click - When the secondary action button is clicked.
 * @fires {CustomEvent} dismiss-click - When the alert message is dismissed.
 * @stable
 */
@customElement('obc-alert-floating-item')
export class ObcAlertFloatingItem extends LitElement {
  @property({type: String}) type = ObcFloatingItemType.Regular;

  @property({type: String}) direction = ObcFloatingItemDirection.horizontal;

  @property({type: Boolean}) hasTimestamp = false;

  @property({type: Boolean}) hasDay = false;

  @property({type: Boolean}) action = false;

  @property({type: Boolean}) action2 = false;

  @property({type: String}) lineType = ObcFloatingItemLineType.singleLine;

  protected override render() {
    const isApplication = this.type === ObcFloatingItemType.Application;

    return html`
      <obc-floating-item
        .liveRole=${ObcFloatingItemLiveRole.Alert}
        .type=${this.type}
        .direction=${this.direction}
        .hasTimestamp=${this.hasTimestamp}
        .hasDay=${this.hasDay}
        .action=${this.action}
        .action2=${this.action2}
        .lineType=${this.lineType}
        @action-click=${(e: CustomEvent) =>
          this.dispatchEvent(
            new CustomEvent('action-click', {detail: e.detail})
          )}
        @action2-click=${(e: CustomEvent) =>
          this.dispatchEvent(
            new CustomEvent('action2-click', {detail: e.detail})
          )}
        @dismiss-click=${(e: CustomEvent) =>
          this.dispatchEvent(
            new CustomEvent('dismiss-click', {detail: e.detail})
          )}
      >
        ${
          isApplication
            ? html`
                <slot name="primary-icon" slot="primary-icon"></slot>
                <obi-alarm-unacknowledged-iec
                  slot="secondary-icon"
                  useCssColor
                ></obi-alarm-unacknowledged-iec>
              `
            : html`
                <obi-alarm-unacknowledged-iec
                  slot="primary-icon"
                  useCssColor
                ></obi-alarm-unacknowledged-iec>
              `
        }
        <slot name="title" slot="title"></slot>
        <slot name="description" slot="description"></slot>
        <slot name="time" slot="time"></slot>
        <slot name="day" slot="day"></slot>
        <slot name="action" slot="action"></slot>
        <slot name="action2" slot="action2"></slot>
      </obc-floating-item>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-alert-floating-item': ObcAlertFloatingItem;
  }
}
