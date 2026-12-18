import {LitElement, html, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {customElement} from '../../decorator.js';
import {ModalFocusController} from '../../internal/modal-focus-controller.js';
import componentStyle from './modal-window.css?inline';

import '../button/button.js';
import '../icon-button/icon-button.js';
import '../../icons/icon-close-google.js';

/**
 * Enum for modal window sizes.
 * - `small`: Compact size for minimal content.
 * - `medium`: Standard size for most content.
 * - `large`: Expanded size for complex content.
 */
export enum ObcModalWindowSize {
  Small = 'small',
  Medium = 'medium',
  Large = 'large',
}

/**
 * `<obc-modal-window>` – A modular dialog component for displaying content and capturing user actions.
 *
 * The `obc-modal-window` provides a structured layout with a header (title and leading icon), a content area, and a footer with action buttons (Cancel, Done, and an optional custom action).
 *
 * ### Features
 * - **Flexible Sizing:** Supports `small`, `medium`, and `large` sizes to accommodate different content amounts.
 * - **Header Customization:** Includes a title slot and an optional leading icon slot.
 * - **Action Management:** Built-in "Cancel" and "Done" buttons, plus an optional additional action button.
 * - **Responsive Actions:** Action buttons automatically switch between horizontal and vertical layouts based on the modal size.
 *
 * ### Slots
 * | Slot Name     | Renders When...             | Purpose                                            |
 * |---------------|----------------------------|----------------------------------------------------|
 * | leading-icon  | `hasLeadingIcon` is true    | Icon displayed before the title                   |
 * | title         | Always                     | Main heading text for the modal                   |
 * | content       | Always                     | Primary content area of the modal                  |
 * | option-label  | `hasOptionalAction` is true | Label for the optional action button               |
 * | cancel-label  | `hasCancelAction` is true   | Label for the cancel button                        |
 * | done-label    | Always                     | Label for the primary (done) button                |
 *
 * ### Properties
 * - `size` (ObcModalWindowSize): Controls the width and layout of the modal. Default is `large`.
 * - `hasOptionalAction` (boolean): Shows an additional action button when true.
 * - `hasLeadingIcon` (boolean): Shows the leading icon slot when true.
 * - `hasCancelAction` (boolean): Shows the footer cancel button when true. Default is `true`.
 * - `hasCloseAction` (boolean): Shows the header close (X) button when true. Default is `true`.
 *
 * ### Events
 * - `close-click`: Fired when the close (X) button in the header is clicked.
 * - `cancel-click`: Fired when the cancel button is clicked.
 * - `done-click`: Fired when the done button is clicked.
 * - `option-click`: Fired when the optional action button is clicked.
 *
 * ### Keyboard
 * Follows the APG modal dialog pattern
 * (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). The component has
 * no open state: rendering it opens it and removing it closes it, so focus
 * moves onto the dialog when it connects, `Tab` and `Shift+Tab` cycle inside
 * it, and focus returns to the element that opened it when it disconnects.
 * `Escape` fires `close-click`, or `cancel-click` when there is no close
 * button; a dialog with neither has to be resolved with its Done button.
 * Focus lands on the dialog container rather than its first button, so a
 * dialog opened with `Enter` cannot be dismissed by the same key press. The
 * container is a landing point, not an operable control, so it carries no
 * focus ring; the ring stays on the dialog's controls.
 *
 * Left out: a description (`aria-describedby`), and `Escape` for a dialog
 * that has neither a close nor a cancel button.
 *
 * ### Sizing
 * By default the modal is as tall as its content, capped at `90vh`. To give it
 * an explicit height, set the `--obc-modal-window-height` custom property on
 * the element — either a fixed value (`--obc-modal-window-height: 360px`) or
 * `100%` to fill a host element that is sized by its container. The `90vh` cap
 * always applies, and the content area scrolls when the content does not fit.
 *
 * ### Example:
 * ```html
 * <obc-modal-window size="medium" hasLeadingIcon>
 *   <span slot="leading-icon"><obi-info></obi-info></span>
 *   <span slot="title">Settings</span>
 *   <div slot="content">
 *     <p>Adjust your preferences here.</p>
 *   </div>
 *   <span slot="cancel-label">Discard</span>
 *   <span slot="done-label">Save</span>
 * </obc-modal-window>
 * ```
 *
 * @property size - Controls the modal window size and action button layout.
 * @property hasOptionalAction - Whether to show an optional third action button.
 * @property hasLeadingIcon - Whether to show the leading icon slot in the header.
 * @property hasCancelAction - Whether to show the footer cancel button.
 * @property hasCloseAction - Whether to show the header close (X) button.
 * @property closeLabel - Accessible name of the header close button; the icon carries none.
 * @availableWhen closeLabel hasCloseAction==true
 * @fires {CustomEvent} close-click - Fired when the close button is clicked, or `Escape` is pressed while it is shown.
 * @fires {CustomEvent} cancel-click - Fired when the cancel button is clicked, or `Escape` is pressed while there is no close button.
 * @fires {CustomEvent} done-click - Fired when the done button is clicked.
 * @fires {CustomEvent} option-click - Fired when the optional action button is clicked.
 *
 * @slot leading-icon - Slot for an icon to appear before the title (shown when `hasLeadingIcon` is true)
 * @slot title - Slot for the modal title text
 * @slot content - Slot for the main content area
 * @slot option-label - Slot for the label of the optional action button (shown when `hasOptionalAction` is true)
 * @slot cancel-label - Slot for the label of the cancel button (shown when `hasCancelAction` is true)
 * @slot done-label - Slot for the label of the done button
 * @cssprop [--obc-modal-window-height=auto] - Height of the modal window. Defaults to content height (capped at 90vh); set a fixed value or `100%` to size the modal externally.
 * @stable
 */
@customElement('obc-modal-window')
export class ObcModalWindow extends LitElement {
  @property({type: String}) size = ObcModalWindowSize.Large;

  @property({type: Boolean}) hasOptionalAction = false;

  @property({type: Boolean}) hasLeadingIcon = false;

  @property({type: Boolean, attribute: false}) hasCancelAction = true;

  @property({type: Boolean, attribute: false}) hasCloseAction = true;

  @property({type: String}) closeLabel = 'Close';

  private onCloseClick = () =>
    this.dispatchEvent(new CustomEvent('close-click'));

  private onCancelClick = () =>
    this.dispatchEvent(new CustomEvent('cancel-click'));

  private onDoneClick = () => this.dispatchEvent(new CustomEvent('done-click'));

  private onOptionClick = () =>
    this.dispatchEvent(new CustomEvent('option-click'));

  protected readonly focusController = new ModalFocusController(
    this,
    () => this.shadowRoot?.querySelector('.wrapper') ?? null
  );

  private onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (this.hasCloseAction) {
      event.preventDefault();
      this.onCloseClick();
    } else if (this.hasCancelAction) {
      event.preventDefault();
      this.onCancelClick();
    }
  }

  protected override render() {
    const isLarge = this.size === ObcModalWindowSize.Large;
    const isMedium = this.size === ObcModalWindowSize.Medium;
    const isSmall = this.size === ObcModalWindowSize.Small;
    const stretchFooterActions = (isSmall || isMedium) && this.hasCancelAction;

    return html`
      <div
        class=${classMap({
          wrapper: true,
          [`size-${this.size}`]: true,
        })}
        role="dialog"
        aria-modal="true"
        aria-labelledby="title"
        tabindex="-1"
        @keydown=${this.onKeydown}
      >
        <div
          class=${classMap({
            'title-container': true,
            'without-close': !this.hasCloseAction,
          })}
        >
          <div class="title-content">
            ${
              this.hasLeadingIcon
                ? html`<div class="leading-icon">
                    <slot name="leading-icon"></slot>
                  </div>`
                : nothing
            }
            <div class="label-container" id="title">
              <slot name="title">Title</slot>
            </div>
          </div>
          ${
            this.hasCloseAction
              ? html`<obc-icon-button
                  variant="flat"
                  aria-label=${this.closeLabel}
                  @click=${this.onCloseClick}
                >
                  <obi-close-google></obi-close-google>
                </obc-icon-button>`
              : nothing
          }
          <div class="divider"></div>
        </div>

        <div class="content-area">
          <slot name="content"></slot>
        </div>

        <div class="action-container">
          <div class="divider"></div>
          ${
            this.hasOptionalAction
              ? html`<div class="optional-action-container">
                  <obc-button @click=${this.onOptionClick} .fullWidth=${true}>
                    <slot name="option-label">Option</slot>
                  </obc-button>
                </div>`
              : nothing
          }

          <div
            class=${classMap({
              'primary-action-container': true,
              'primary-action-horizontal':
                isLarge || isMedium || !this.hasCancelAction,
              'primary-action-vertical': isSmall && this.hasCancelAction,
              'without-cancel': !this.hasCancelAction,
            })}
          >
            ${
              this.hasCancelAction
                ? html`<obc-button
                    @click=${this.onCancelClick}
                    .fullWidth=${stretchFooterActions}
                  >
                    <slot name="cancel-label">Cancel</slot>
                  </obc-button>`
                : nothing
            }
            <obc-button
              variant="raised"
              @click=${this.onDoneClick}
              .fullWidth=${stretchFooterActions}
            >
              <slot name="done-label">Done</slot>
            </obc-button>
          </div>
        </div>
      </div>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-modal-window': ObcModalWindow;
  }
}
