import {LitElement, html, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {localized, msg} from '@lit/localize';
import sharedStyle from '../alert-button-experimental/alert-button-experimental.css?inline';
import componentStyle from './alert-global-counter-experimental.css?inline';
import '../../icons/icon-alerts.js';
import '../../icons/icon-alerts-active.js';
import '../alert-counter-item-experimental/alert-counter-item-experimental.js';
import {
  AlertPaletteColor,
  ObcAlertCounterGlyph,
  alertCounterEntriesLabel,
  type ObcAlertCounterEntry,
} from '../alert-counter-item-experimental/alert-counter-item-experimental.js';
import {customElement} from '../../decorator.js';
import {
  WindowWidthController,
  renderSilenceButton,
  type ObcAlertButtonClickAlertEvent,
  type ObcAlertButtonClickSilenceEvent,
} from '../alert-button-experimental/alert-button-experimental-parts.js';

export {
  AlertPaletteColor,
  ObcAlertCounterGlyph,
  type ObcAlertCounterEntry,
  type ObcAlertButtonClickAlertEvent,
  type ObcAlertButtonClickSilenceEvent,
};

/**
 * `<obc-alert-global-counter-experimental>` – The alert counts in front of the bell and the total, as one button, with an optional silence button.
 *
 * The global counter of `obc-alert-button` without `AlertType`: the
 * application lists the counts as `entries` of
 * `obc-alert-counter-item-experimental`, each with the glyph and palette colour
 * its alert standard gives it (#1473).
 *
 * ---
 *
 * ### Features
 * - **Counts:** `entries` in front of the bell, in the order given; see
 *   `obc-alert-counter-item-experimental` for the glyphs.
 * - **Bell and total:** the bell is always neutral and steady, with `nAlerts`
 *   beside it; 0 shows the idle bell and the 0.
 * - **One button:** the counts, the bell and the total open the alert menu
 *   together, as the Figma global counter draws them in one frame.
 * - **Silence button:** shown with `showSilenceButton` when the window is at
 *   least `silenceButtonMinBreakpointPx` wide.
 * - **Large:** `large` makes the button taller, for the tall top bar.
 *
 * ---
 *
 * ### Usage Guidelines
 * - Use it for an overview of every alert of the application; for a single
 *   bell with one colour and tempo, use `obc-alert-button-experimental`.
 * - Keep `nAlerts` and the entries consistent; the counter shows both as
 *   given.
 * - The generated name reads e.g. "Alerts, 12, 2 Alarm, 4 Warning"; an
 *   `aria-label` on the host replaces it on the button. A visually hidden
 *   polite live region repeats the generated name, also under an
 *   `aria-label`, so a change of counts is announced without the button
 *   holding focus.
 * - Native buttons, so Enter and Space activate them (APG button pattern).
 *   Their native `click` stays inside; listen for `click-alert` and
 *   `click-silence`.
 * - No `disabled`, unlike other interactive components: the button is the
 *   way to the alerts, so it stays operable, and the Figma file draws no
 *   disabled counter. `silenceButtonDisabled` disables the silence button
 *   alone.
 * - **TODO(designer):** the Figma file has no flat global counter, so there is
 *   no `type` and no flat breakpoint.
 * - **TODO(designer):** the Figma file defines no flashing for the global
 *   counter, so it never flashes.
 *
 * ---
 *
 * ### Example
 *
 * ```html
 * <obc-alert-global-counter-experimental
 *   nAlerts="12"
 *   .entries=${[
 *     {count: 2, label: 'Alarm', glyph: 'badge', color: 'alarm'},
 *     {count: 4, label: 'Warning', glyph: 'badge', color: 'warning'},
 *     {count: 6, label: 'Caution', glyph: 'badge', color: 'caution'},
 *   ]}
 *   showSilenceButton
 * ></obc-alert-global-counter-experimental>
 * ```
 *
 * @property entries - The counts shown in front of the bell, in order: each a `count`, a `label` for the spoken name, a `glyph` (`badge`, a shape name or a template) and an optional palette `color`.
 * @property nAlerts - Total number of alerts, shown beside the bell; 0 shows the idle bell.
 * @property large - Makes the button taller, for the tall top bar.
 * @property showSilenceButton - Shows the silence button when the window is at least `silenceButtonMinBreakpointPx` wide.
 * @property silenceButtonDisabled - Disables the silence button.
 * @availableWhen silenceButtonDisabled showSilenceButton==true
 * @property silenceButtonMinBreakpointPx - Minimum window width in px for showing the silence button.
 * @availableWhen silenceButtonMinBreakpointPx showSilenceButton==true
 * @property ariaLabel - Accessible name of the counter button, mapped to the `aria-label` attribute; replaces the generated name. `aria-labelledby` is not supported: ID references cannot cross the shadow boundary.
 * @property ariaExpanded - Whether the alert menu is showing, forwarded to the counter button as `aria-expanded`; mapped to the `aria-expanded` attribute. Left unset, the button announces no menu.
 * @fires {ObcAlertButtonClickAlertEvent} click-alert - Fired when the counts, the bell or the total are clicked.
 * @fires {ObcAlertButtonClickSilenceEvent} click-silence - Fired when the silence button is clicked.
 * @experimental
 */
@customElement('obc-alert-global-counter-experimental')
@localized()
export class ObcAlertGlobalCounterExperimental extends LitElement {
  @property({type: Array, attribute: false})
  entries: ObcAlertCounterEntry[] = [];
  @property({type: Number}) nAlerts = 0;
  @property({type: Boolean}) large = false;
  @property({type: Boolean}) showSilenceButton = false;
  @property({type: Boolean}) silenceButtonDisabled = false;
  @property({type: Number}) silenceButtonMinBreakpointPx = 0;

  @property({type: String, attribute: 'aria-label'})
  override ariaLabel: string | null = null;

  @property({type: String, attribute: 'aria-expanded'})
  override ariaExpanded: string | null = null;

  private readonly windowWidth = new WindowWidthController(this);

  private readonly dispatchClickAlertInsteadOfTheNativeClick = (
    event: MouseEvent
  ) => {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('click-alert'));
  };

  private get silenceButtonIsShown(): boolean {
    return (
      this.showSilenceButton &&
      this.windowWidth.windowWidth >= this.silenceButtonMinBreakpointPx
    );
  }

  private get accessibleName(): string {
    return this.ariaLabel || this.nameGeneratedFromTheCounts;
  }

  private get nameGeneratedFromTheCounts(): string {
    const parts = [msg('Alerts'), String(this.nAlerts)];
    if (this.entries.length > 0) {
      parts.push(alertCounterEntriesLabel(this.entries));
    }
    return parts.join(', ');
  }

  override render() {
    const silenceButtonIsShown = this.silenceButtonIsShown;
    return html`
      <div
        class=${classMap({
          wrapper: true,
          'type-normal': true,
          large: this.large,
        })}
      >
        <button
          class=${classMap({
            'alert-button': true,
            'type-normal': true,
            'global-counter': true,
            'fill-height': this.large,
            'joined-to-silence-button': silenceButtonIsShown,
          })}
          aria-label=${this.accessibleName}
          aria-expanded=${ifDefined(
            this.ariaExpanded === 'true' || this.ariaExpanded === 'false'
              ? this.ariaExpanded
              : undefined
          )}
          @click=${this.dispatchClickAlertInsteadOfTheNativeClick}
        >
          <div class="visible-wrapper">
            <obc-alert-counter-item-experimental
              .entries=${this.entries}
            ></obc-alert-counter-item-experimental>
            <div class="content">
              ${
                this.nAlerts > 0
                  ? html`<obi-alerts-active class="icon"></obi-alerts-active>`
                  : html`<obi-alerts class="icon"></obi-alerts>`
              }
              <span class="count">${this.nAlerts}</span>
            </div>
          </div>
        </button>
        ${
          silenceButtonIsShown
            ? renderSilenceButton({
                disabled: this.silenceButtonDisabled,
                onClick: () =>
                  this.dispatchEvent(new CustomEvent('click-silence')),
              })
            : nothing
        }
      </div>
      <span class="announcement" aria-live="polite" aria-atomic="true"
        >${this.nameGeneratedFromTheCounts}</span
      >
    `;
  }

  static override styles = [unsafeCSS(sharedStyle), unsafeCSS(componentStyle)];
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-alert-global-counter-experimental': ObcAlertGlobalCounterExperimental;
  }
}
