import {LitElement, html, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {choose} from 'lit/directives/choose.js';

import compentStyle from './alert-menu-item.css?inline';
import '../message-menu-item/message-menu-item.js';
import '../alert-icon/alert-icon.js';
import '../../icons/icon-alerts-shelf.js';
import '../../icons/icon-alarm-noack-iec.js';
import '../../icons/icon-warning-noack-iec.js';
import {ObcMessageMenuItemSize} from '../message-menu-item/message-menu-item.js';
import {customElement} from '../../decorator.js';

export enum ObcAlertMenuItemStatus {
  Unacknowledged = 'unacknowledged',
  Caution = 'caution',
  Acknowledged = 'acknowledged',
  NoAckAlarm = 'no-ack-alarm',
  NoAckWarning = 'no-ack-warning',
  Rectified = 'rectified',
  RectifiedUnacknowledged = 'rectified-unacknowledged',
}

/**
 * Appearance of an alert menu item action.
 * - `enabled`: Action is shown and interactive (default).
 * - `disabled`: Action is shown but cannot be triggered.
 * - `none`: Action is removed and takes no space.
 */
export enum ObcAlertMenuItemActionState {
  Enabled = 'enabled',
  Disabled = 'disabled',
  None = 'none',
}

/**
 * `<obc-alert-menu-item>` – A list item component for displaying alert or notification entries with status, icons, and action controls.
 *
 * Presents a concise summary of an alert or message, including status, title, description, and optional icons. Designed for use in alert menus, notification drawers, or similar lists where users need to review and acknowledge alerts efficiently.
 *
 * ### Features
 * - **Status Variants:** Supports multiple alert states via the `status` property:
 *   - **Unacknowledged:** Shows an action button (ACK) for user acknowledgment.
 *   - **RectifiedUnacknowledged:** The situation that raised the alert has cleared, but the alert still waits for acknowledgment, so the ACK action stays.
 *   - **Caution, Acknowledged, Rectified:** Display different visual cues for alert progression.
 *   - **NoAckAlarm / NoAckWarning:** Show special icons indicating unacknowledged alarms or warnings.
 * - **Icon Support:** Optional secondary icon (e.g., system or source) and a primary alert icon. Tertiary "shelved" icon appears if the alert is shelved.
 * - **Time and Day Display:** Optionally shows day and/or time for the alert occurrence.
 * - **Expandable:** Can be toggled open/closed for additional details (via click).
 * - **Action Buttons:** Displays an "ACK" button for the statuses that still wait for acknowledgment (`unacknowledged` and `rectified-unacknowledged`) and an optional secondary action (label set via `secondaryActionLabel`); each triggers an event when clicked.
 *   - Each action's appearance is controlled independently via `primaryActionState` / `secondaryActionState` (`enabled`, `disabled`, or `none`).
 * - **Animated Intro:** Optional animation when the item appears.
 * - **Size Options:** Supports single-line or multi-line layouts (see `size` property).
 *
 * ### Usage Guidelines
 * Use `obc-alert-menu-item` to represent individual alerts or notifications in a menu, list, or notification center. Ideal for scenarios where users need to quickly scan, identify, and acknowledge alerts. The component is best suited for transient or actionable notifications rather than persistent banners.
 *
 * - Use the `status` property to reflect the current state of the alert.
 * - Provide a relevant icon in the `alert-icon` slot to visually indicate the alert type.
 * - Use the `icon` slot for a source/system icon if needed.
 * - Only show the "ACK" action for alerts that require acknowledgment.
 * - Provide `secondaryActionLabel` to add a second action alongside ACK.
 * - Use `primaryActionState` / `secondaryActionState` to temporarily disable an action (`disabled`) or remove it without leaving a gap (`none`).
 * - Use the `shelved` property to indicate alerts that are temporarily deferred, and `blocked` for alerts another system has set aside. The alert menus sort items into their tabs by `status` and `shelved`; `blocked` is there for menus that list blocked alerts apart.
 *
 * **TODO(designer):** Should a blocked alert show a marker, as a shelved one shows the shelf icon?
 *
 * ### Slots
 * | Slot Name     | Renders When...                | Purpose                                              |
 * |---------------|-------------------------------|------------------------------------------------------|
 * | alert-icon    | Always                        | Main alert icon representing the alert type.         |
 * | title         | Always                        | Title content; falls back to the `title` property.   |
 * | description   | Always                        | Description content; falls back to the `description` property. |
 * | icon          | If `hasIcon` is true          | Secondary icon (e.g., system/source of alert).       |
 *
 * ### Events
 * - **ack-click** – Fired when the ACK action button is clicked.
 * - **ack-secondary-click** – Fired when the secondary action button is clicked.
 * - **item-click** – Fired when the alert menu item is clicked (toggles open/closed).
 *
 * ### Best Practices
 * - Only display the ACK action for alerts that require acknowledgment.
 * - Use concise titles and descriptions for quick scanning.
 * - For grouped alerts, ensure each item has a unique status and icon as appropriate.
 * - Avoid overloading with too many icons; use secondary and tertiary icons only when necessary.
 * - Follow standard notification design guidelines: keep actionable items prominent, and use color/iconography to indicate severity or status.
 *
 * **Example:**
 * ```
 * <obc-alert-menu-item
 *   status="unacknowledged"
 *   title="Engine Temperature High"
 *   description="Port main engine temperature exceeds normal operating range"
 *   time="14:30"
 *   hasIcon
 * >
 *   <obc-alert-icon slot="alert-icon" type="alarm" active></obc-alert-icon>
 *   <obi-engine slot="icon"></obi-engine>
 * </obc-alert-menu-item>
 * ```
 *
 * @property hasIcon - Whether to display a secondary icon (e.g., system/source) in the item.
 *   When true, the `icon` slot is rendered.
 * @property shelved - Indicates if the alert is shelved (temporarily deferred).
 *   When true, a tertiary icon is shown to represent the shelved state.
 * @property blocked - Indicates that another system has blocked the alert as not relevant here.
 *   For menus that list blocked alerts apart; the item itself shows no marker for it yet.
 * @property title - The title of the alert.
 * @property description - The description of the alert.
 * @property day - The day label for the alert (e.g., "Yesterday").
 * @property time - The time label for the alert (e.g., "14:30").
 * @property status - The current status of the alert item.
 *   Determines visual style, icon, and action button visibility.
 *   Possible values: 'unacknowledged', 'caution', 'acknowledged', 'no-ack-alarm', 'no-ack-warning', 'rectified', 'rectified-unacknowledged'.
 *   'unacknowledged' and 'rectified-unacknowledged' show the ACK action; the other values show a trailing icon instead.
 *   Default is 'unacknowledged'.
 * @property open - Whether the item is expanded/open to show additional details.
 *   Toggled by clicking the item.
 * @property size - Layout size of the menu item.
 *   Controls whether content is single-line or multi-line.
 *   Possible values: 'single-line', 'multi-line'.
 *   Default is 'single-line'.
 * @property animateIntro - Whether to animate the item's appearance (intro animation).
 * @property secondaryActionLabel - The label for the secondary action button.
 *   Unlike the primary (ACK) action, the secondary label is not derived from
 *   `status`; it must be provided explicitly. The secondary action is only
 *   shown when a non-empty label is set and `secondaryActionState` is not
 *   `none`.
 * @availableWhen secondaryActionLabel secondaryActionState!=None
 * @property primaryActionState - Appearance of the primary (ACK) action: `enabled`, `disabled` or `none`,
 *   which hides it.
 * @availableWhen primaryActionState status in [Unacknowledged, RectifiedUnacknowledged]
 * @property secondaryActionState - Appearance of the secondary action: `enabled`, `disabled` or `none`, which
 *   hides it.
 * @slot alert-icon - The main alert icon representing the alert type.
 * @slot title - Title content; falls back to the `title` property when empty.
 * @slot description - Description content; falls back to the `description` property when empty.
 * @slot icon - Optional secondary icon (e.g., source/system).
 *
 * @fires {CustomEvent<void>} ack-click - Fired when the ACK action button is clicked.
 * @fires {CustomEvent<void>} ack-secondary-click - Fired when the secondary action button is clicked.
 * @fires {CustomEvent<void>} item-click - Fired when the alert menu item is clicked.
 * @stable
 */
@customElement('obc-alert-menu-item')
export class ObcAlertMenuItem extends LitElement {
  @property({type: Boolean}) hasIcon = false;

  @property({type: Boolean, reflect: true}) shelved = false;

  @property({type: Boolean, reflect: true}) blocked = false;

  @property({type: String}) override title = '';

  @property({type: String}) description = '';

  @property({type: String}) day = '';

  @property({type: String}) time = '';

  @property({type: String, reflect: true}) status =
    ObcAlertMenuItemStatus.Unacknowledged;

  @property({type: Boolean}) open = false;

  @property({type: String}) size: ObcMessageMenuItemSize =
    ObcMessageMenuItemSize.SingleLine;

  @property({type: Boolean}) animateIntro = false;

  @property({type: String}) secondaryActionLabel = '';

  @property({type: String}) primaryActionState: ObcAlertMenuItemActionState =
    ObcAlertMenuItemActionState.Enabled;

  @property({type: String}) secondaryActionState: ObcAlertMenuItemActionState =
    ObcAlertMenuItemActionState.None;

  private get canAck() {
    return (
      this.status === ObcAlertMenuItemStatus.Unacknowledged ||
      this.status === ObcAlertMenuItemStatus.RectifiedUnacknowledged
    );
  }

  private get primaryActionLabel() {
    if (this.primaryActionState === ObcAlertMenuItemActionState.None) {
      return '';
    }
    return this.canAck ? 'ACK' : '';
  }

  private get secondaryActionLabelToShow() {
    if (this.secondaryActionState === ObcAlertMenuItemActionState.None) {
      return '';
    }
    return this.secondaryActionLabel;
  }

  private get primaryActionDisabled() {
    return this.primaryActionState === ObcAlertMenuItemActionState.Disabled;
  }

  private get secondaryActionDisabled() {
    return this.secondaryActionState === ObcAlertMenuItemActionState.Disabled;
  }

  private get hasTrailingIcon() {
    // True when we need the action container but don't have an ACK button
    return !this.canAck;
  }

  private handleMessageClick(event: Event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('item-click'));
    this.open = !this.open;
  }

  private handleActionClick(event: Event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('ack-click'));
  }

  private handleSecondaryActionClick(event: Event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('ack-secondary-click'));
  }

  override render() {
    return html`
      <obc-message-menu-item
        .title=${this.title}
        .description=${this.description}
        .day=${this.day}
        .time=${this.time}
        .primaryActionLabel=${this.primaryActionLabel}
        .secondaryActionLabel=${this.secondaryActionLabelToShow}
        .enablePrimaryAction=${!this.primaryActionDisabled}
        .enableSecondaryAction=${!this.secondaryActionDisabled}
        .size=${this.size}
        .open=${this.open}
        .hasSecondaryIcon=${this.hasIcon}
        .isShelved=${this.shelved}
        .hasTrailingIcon=${this.hasTrailingIcon}
        enhancedIcon
        hasPrimaryIcon
        @message-click=${this.handleMessageClick}
        @primary-action-click=${this.handleActionClick}
        @secondary-action-click=${this.handleSecondaryActionClick}
      >
        <slot name="alert-icon" slot="primary-icon"></slot>
        <slot name="title" slot="title">${this.title}</slot>
        <slot name="description" slot="description">${this.description}</slot>
        ${
          this.hasIcon
            ? html`<slot name="icon" slot="secondary-icon"></slot>`
            : nothing
        }
        ${choose(this.status, [
          [
            ObcAlertMenuItemStatus.NoAckAlarm,
            () =>
              html`<obi-alarm-noack-iec
                slot="trailing-icon"
                useCssColor
              ></obi-alarm-noack-iec>`,
          ],
          [
            ObcAlertMenuItemStatus.NoAckWarning,
            () =>
              html`<obi-warning-noack-iec
                slot="trailing-icon"
                useCssColor
              ></obi-warning-noack-iec>`,
          ],
        ])}
      </obc-message-menu-item>
    `;
  }

  static override styles = unsafeCSS(compentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-alert-menu-item': ObcAlertMenuItem;
  }
}
