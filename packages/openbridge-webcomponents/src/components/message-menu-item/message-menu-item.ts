import {LitElement, html, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import compentStyle from './message-menu-item.css?inline';
import {classMap} from 'lit/directives/class-map.js';
import '../button/button.js';
import '../../icons/icon-chevron-down-google.js';
import '../../icons/icon-chevron-up-google.js';
import {customElement} from '../../decorator.js';
import '../../icons/icon-alerts-shelf.js';

export enum ObcMessageMenuItemSize {
  SingleLine = 'single-line',
  DoubleLine = 'double-line',
}

/**
 * `<obc-message-menu-item>` – An expandable message or notification item for use in message lists, notification panels, or alert menus.
 *
 * Displays a concise message row with optional icons, title, description, timestamp, and action buttons. Clicking the item expands it to reveal the full content. Designed for scannable lists where users may need to quickly review and act on individual messages.
 *
 * ## Features
 *
 * - **Size Variants:**
 *   - `single-line`: Compact layout with title and description on one line (default).
 *   - `double-line`: Two-line layout with title on top and description below.
 *   - When clicked, both variants expand to show full multi-line content.
 *
 * - **Stack Direction:**
 *   - `stackVertical=false` (default): Action buttons appear inline to the right of the content.
 *   - `stackVertical=true`: Action buttons appear below the content, spanning full width.
 *
 * - **Icon Options:**
 *   - Primary and secondary icon slots for visual context or status indicators.
 *   - Enhanced icon mode (`enhancedIcon`) increases icon size for emphasis.
 *   - Trailing icon slot (horizontal layout only) for additional actions.
 *   - Shelved state (`isShelved`) displays a shelf icon automatically.
 *
 * - **Actions:**
 *   - Supports up to two action buttons via `primaryActionLabel` and `secondaryActionLabel`.
 *   - Each action can be independently disabled by setting `enablePrimaryAction` or `enableSecondaryAction` to `false`.
 *   - In vertical layout, action buttons expand to full width.
 *
 * - **Timestamp:**
 *   - Optional day and time display via `day` and `time` properties.
 *
 * ## Usage Guidelines
 *
 * Use `obc-message-menu-item` to present individual notifications, alerts, or messages within a scrollable list. Ideal for scenarios where users need to quickly scan items, expand for details, or take immediate action.
 *
 * - Use `single-line` for high-density lists where space is limited.
 * - Use `double-line` when the description needs more visibility in the collapsed state.
 * - Keep `stackVertical=false` (default) when actions should be quickly accessible inline.
 * - Use `stackVertical=true` when actions need more prominence or when space is narrow.
 * - Enable `enhancedIcon` to highlight important or priority messages.
 * - Use `isShelved` to indicate messages that have been temporarily set aside.
 * - Set `enablePrimaryAction` / `enableSecondaryAction` to `false` when an action is temporarily unavailable (e.g. awaiting a precondition) rather than removing the button.
 *
 * ## Slots
 *
 * Text content for `title`, `description`, and `action-label` supports both props (for plain text) and slots (for rich HTML like `CO<sub>2</sub>`).
 * To use a slot, set the corresponding `has*Slot` prop to `true`.
 *
 * | Slot Name        | Enabled By               | Purpose                                           |
 * |------------------|--------------------------|---------------------------------------------------|
 * | `title`          | `hasTitleSlot=true`      | Message title. Use slot for rich HTML.            |
 * | `description`    | `hasDescriptionSlot=true`| Message description. Use slot for rich HTML.      |
 * | `action-label`   | `hasActionLabelSlot=true`| Primary action button label. Use slot for rich HTML. |
 * | `primary-icon`   | `hasPrimaryIcon=true`    | Main icon representing message type or status.    |
 * | `secondary-icon` | `hasSecondaryIcon=true`  | Additional icon for secondary status or context.  |
 * | `trailing-icon`  | `hasTrailingIcon=true` (horizontal only) | Icon button after action buttons. |
 *
 * ## Events
 *
 * - `message-click` – Fired when the message item is clicked. Detail includes `{ open: boolean }`.
 * - `primary-action-click` – Fired when the primary action button is clicked.
 * - `secondary-action-click` – Fired when the secondary action button is clicked.
 *
 * ## Example
 *
 * Using props (simple text):
 * ```html
 * <obc-message-menu-item
 *   size="double-line"
 *   title="System Update"
 *   description="A new update is available for installation."
 *   day="Yesterday"
 *   time="14:32"
 *   primaryActionLabel="Install"
 *   hasPrimaryIcon
 * >
 *   <obi-placeholder slot="primary-icon"></obi-placeholder>
 * </obc-message-menu-item>
 * ```
 *
 * Using slots (rich HTML):
 * ```html
 * <obc-message-menu-item
 *   size="double-line"
 *   day="Yesterday"
 *   time="14:32"
 *   hasPrimaryIcon
 *   hasTitleSlot
 *   hasDescriptionSlot
 *   hasActionLabelSlot
 * >
 *   <span slot="title">High CO<sub>2</sub> level</span>
 *   <span slot="description">CO<sub>2</sub> concentration exceeds safe limits.</span>
 *   <span slot="action-label">Acknowledge</span>
 *   <obi-placeholder slot="primary-icon"></obi-placeholder>
 * </obc-message-menu-item>
 * ```
 *
 * @availableWhen primaryActionLabel hasActionLabelSlot==false
 * @availableWhen hasTrailingIcon stackVertical==false
 * @availableWhen enablePrimaryAction primaryActionLabel!='' || hasActionLabelSlot==true
 * @availableWhen enableSecondaryAction secondaryActionLabel!=''
 * @slot title - Message title (shown when `hasTitleSlot` is true).
 * @slot description - Message description (shown when `hasDescriptionSlot` is true).
 * @slot action-label - Primary action button label (shown when `hasActionLabelSlot` is true).
 * @slot primary-icon - Main icon representing the message type or status (shown when `hasPrimaryIcon` is true).
 * @slot secondary-icon - Additional icon for secondary status/context (shown when `hasSecondaryIcon` is true).
 * @slot trailing-icon - Icon after action buttons, horizontal layout only (shown when `hasTrailingIcon` is true).
 * @fires {CustomEvent<{open: boolean}>} message-click - Fired when the message item is clicked.
 * @fires {CustomEvent<void>} primary-action-click - Fired when the primary action button is clicked.
 * @fires {CustomEvent<void>} secondary-action-click - Fired when the secondary action button is clicked.
 * @beta
 */
@customElement('obc-message-menu-item')
export class ObcMessageMenuItem extends LitElement {
  // Layout properties
  @property({type: String}) size: ObcMessageMenuItemSize =
    ObcMessageMenuItemSize.SingleLine;
  @property({type: Boolean}) stackVertical = false;
  @property({type: Boolean}) enhancedIcon = false;
  @property({type: Boolean}) open = false;

  // Text content properties
  @property({type: String}) override title = '';
  @property({type: String}) description = '';
  @property({type: String}) day = '';
  @property({type: String}) time = '';
  @property({type: String}) primaryActionLabel = '';
  @property({type: String}) secondaryActionLabel = '';
  @property({type: Boolean, attribute: false}) enablePrimaryAction = true;
  @property({type: Boolean, attribute: false}) enableSecondaryAction = true;

  // Visibility properties for icons (slots)
  @property({type: Boolean}) hasPrimaryIcon = false;
  @property({type: Boolean}) hasSecondaryIcon = false;
  @property({type: Boolean}) hasTrailingIcon = false;
  @property({type: Boolean}) isShelved = false;

  @property({type: Boolean}) hasActionLabelSlot = false;

  private get activeSize() {
    if (this.open) {
      return 'multi-line';
    }
    return this.size;
  }

  private get hasTimestamp() {
    return this.time !== '' || this.day !== '';
  }

  private get hasDay() {
    return this.day !== '';
  }

  private get hasPrimaryAction() {
    return this.primaryActionLabel !== '' || this.hasActionLabelSlot;
  }

  private get hasSecondaryAction() {
    return this.secondaryActionLabel !== '';
  }

  private get isVertical() {
    return this.stackVertical;
  }

  private handleKeyDown(e: KeyboardEvent) {
    // Only handle key events on the wrapper itself, not on nested interactive elements
    if (e.target !== e.currentTarget) {
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.handleMessageClick();
    }
  }

  private handleMessageClick() {
    this.open = !this.open;

    this.dispatchEvent(
      new CustomEvent('message-click', {
        detail: {
          open: this.open,
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  private handlePrimaryActionClick(e: Event) {
    e.stopPropagation();

    this.dispatchEvent(
      new CustomEvent('primary-action-click', {
        bubbles: true,
        composed: true,
      })
    );
  }

  private handleSecondaryActionClick(e: Event) {
    e.stopPropagation();

    this.dispatchEvent(
      new CustomEvent('secondary-action-click', {
        bubbles: true,
        composed: true,
      })
    );
  }

  override render() {
    return html`
      <div
        class=${classMap({
          wrapper: true,
          ['active-size-' + this.activeSize]: true,
          ['size-' + this.size]: true,
          ['enhanced-icon']: this.enhancedIcon,
          ['has-date']: this.hasTimestamp,
          ['stack-vertical']: this.stackVertical,
          ['stack-horizontal']: !this.stackVertical,
        })}
        role="button"
        tabindex="0"
        @click=${this.handleMessageClick}
        @keydown=${this.handleKeyDown}
      >
        <div class="content-container">
          <div class="icon-container">
            ${
              this.isShelved
                ? html`<div class="icon">
                    <obi-alerts-shelf></obi-alerts-shelf>
                  </div>`
                : nothing
            }
            ${
              this.hasPrimaryIcon
                ? html`<div class="icon primary">
                    <slot name="primary-icon"></slot>
                  </div>`
                : nothing
            }
            ${
              this.hasSecondaryIcon
                ? html`<div class="icon secondary">
                    <slot name="secondary-icon"></slot>
                  </div>`
                : nothing
            }
          </div>
          <div class="text-container">
            <div class="title-container">
              <slot name="title">${this.title}</slot>
            </div>
            <div class="description-container">
              <slot name="description">${this.description}</slot>
            </div>
            ${
              this.hasTimestamp
                ? html`<div class="date-container">
                    ${this.hasDay ? html`<span>${this.day}</span>` : nothing}
                    <span>${this.time}</span>
                  </div>`
                : nothing
            }
            <div class="chevron">
              ${
                this.open
                  ? html`<obi-chevron-up-google></obi-chevron-up-google>`
                  : html`<obi-chevron-down-google></obi-chevron-down-google>`
              }
            </div>
          </div>
        </div>
        ${
          this.hasPrimaryAction ||
          this.hasSecondaryAction ||
          (this.hasTrailingIcon && !this.isVertical)
            ? html`<div class="action-button-container" part="action-container">
                ${
                  this.hasSecondaryAction
                    ? html`<obc-button
                        variant="normal"
                        .fullWidth=${this.isVertical}
                        @click=${this.handleSecondaryActionClick}
                        ?disabled=${!this.enableSecondaryAction}
                      >
                        ${this.secondaryActionLabel}
                      </obc-button>`
                    : nothing
                }
                ${
                  this.hasPrimaryAction
                    ? html`<obc-button
                        variant="normal"
                        .fullWidth=${this.isVertical}
                        @click=${this.handlePrimaryActionClick}
                        ?disabled=${!this.enablePrimaryAction}
                      >
                        ${
                          this.hasActionLabelSlot
                            ? html`<slot name="action-label"></slot>`
                            : this.primaryActionLabel
                        }
                      </obc-button>`
                    : nothing
                }
                ${
                  this.hasTrailingIcon && !this.isVertical
                    ? html`<div class="trailing-icon" part="trailing-icon">
                        <slot name="trailing-icon"></slot>
                      </div>`
                    : nothing
                }
              </div>`
            : nothing
        }
      </div>
    `;
  }

  static override styles = unsafeCSS(compentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-message-menu-item': ObcMessageMenuItem;
  }
}
