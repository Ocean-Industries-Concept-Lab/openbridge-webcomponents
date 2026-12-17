import {LitElement, html, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {localized, msg} from '@lit/localize';
import componentStyle from './alert-button-experimental.css?inline';
import '../../icons/icon-alerts.js';
import '../../icons/icon-alerts-active.js';
import '../../icons/icon-alerts-alarm-twotone.js';
import '../../icons/icon-alerts-warning-twotone.js';
import '../../icons/icon-alerts-caution-twotone.js';
import '../../manual-icon/icon-alerts-critical-twotone.js';
import '../../manual-icon/icon-alerts-diagnostic-twotone.js';
import {ObcAlertButtonType} from '../alert-button-item/alert-button-type.js';
import {
  AlertPaletteColor,
  FlashingSpeed,
  type ResolvedFlashingSpeed,
} from '../../types.js';
import {FlashingController} from '../../palettes/flashing-controller.js';
import {customElement} from '../../decorator.js';
import {
  WindowWidthController,
  renderSilenceButton,
  type ObcAlertButtonClickAlertEvent,
  type ObcAlertButtonClickSilenceEvent,
} from './alert-button-experimental-parts.js';

export {
  AlertPaletteColor,
  ObcAlertButtonType,
  type ObcAlertButtonClickAlertEvent,
  type ObcAlertButtonClickSilenceEvent,
};

/**
 * `<obc-alert-button-experimental>` – The alert button, coloured from the palette instead of by an alert type.
 *
 * The same bell, counter, silence button and breakpoints as `obc-alert-button`,
 * without `AlertType`: the application gives the bell a palette `color` and a
 * `flashingSpeed`, so nothing in it has to translate a criticality back into
 * alarm, warning or caution. The button reads no alert standard (#1469).
 *
 * ---
 *
 * ### Features
 * - **Variants (`type`):** `flat` (icon only), `normal` (bordered, bell and
 *   counter) and `enhanced` (filled in `color`).
 * - **Colour:** `alarm`, `warning`, `caution`, `critical` or `diagnostic`, the
 *   palette's alert colours, shown only while there are alerts. Without
 *   alerts, or without a colour, `enhanced` draws the normal style.
 * - **TODO(designer):** the Figma file draws no bell with alerts but without
 *   a colour; it is drawn steady in caution yellow.
 * - **Flashing:** `flashingSpeed` is the tempo, `fixed` (default) never
 *   flashes. Nothing is derived from the colour's value; a bell without
 *   `color` never flashes.
 * - **Counter:** `counter` shows `nAlerts` next to the bell, except in `flat`.
 * - **Silence button:** shown with `showSilenceButton` when the window is wide
 *   enough and the button is not flat.
 * - **Breakpoints:** measured on the window, not on the button. Below
 *   `flatMaxBreakpointPx` the button turns flat, below
 *   `silenceButtonMinBreakpointPx` the silence button goes.
 * - **Large:** `large` makes the button taller, for the tall top bar.
 *
 * ---
 *
 * ### Usage Guidelines
 * - Use it where the application sets an alert standard
 *   (`setAlertStandard()`); `obc-alert-button` stays for applications on
 *   `AlertType`.
 * - Set both from the most severe alert the button stands for. Its state
 *   definition gives `flashingSpeed` (`findAlertStateDefinition()`); a state
 *   without one is steady, so pass `fixed` for it. A standard defines no
 *   colour, so the application maps each criticality to a `color` itself.
 * - For the counts per criticality in front of the bell, use
 *   `obc-alert-global-counter-experimental` (#1473).
 * - The bell's spoken name is "Alerts" and the count, with no severity word:
 *   a colour has no name to read out. A visually hidden polite live region
 *   repeats that name, so a change of count is announced without the button
 *   holding focus. An `aria-label` renames the button, never the region, so
 *   the count is still announced.
 * - A native button, so Enter and Space activate it (APG button pattern).
 * - The native `click` of the bell and the silence button stays inside;
 *   listen for `click-alert` and `click-silence`.
 * - No `disabled`, unlike other interactive components: the bell is the way
 *   to the alerts, so it stays operable, and the Figma file draws no
 *   disabled bell. `silenceButtonDisabled` disables the silence button alone.
 *
 * ---
 *
 * ### Example
 *
 * ```html
 * <obc-alert-button-experimental
 *   nAlerts="3"
 *   color="alarm"
 *   flashingSpeed="fast"
 *   counter
 *   showSilenceButton
 * ></obc-alert-button-experimental>
 * ```
 *
 * @property nAlerts - Number of active alerts shown in the counter; 0 shows the idle bell.
 * @property color - Palette colour of the bell and of the `enhanced` fill while there are alerts: `alarm`, `warning`, `caution`, `critical` or `diagnostic`.
 * @property flashingSpeed - Flash tempo of the bell while there are alerts: `fast`, `slow`, `very-slow` or `fixed` (default, steady). A bell without `color` is always steady.
 * @property type - Visual variant: `flat` (icon only), `normal` (default, bell and optional counter) or `enhanced` (filled in `color`).
 * @property large - Makes the button taller, for the tall top bar.
 * @property counter - Shows `nAlerts` next to the bell when there are alerts and the button is not flat.
 * @property showSilenceButton - Shows the silence button when the window is at least `silenceButtonMinBreakpointPx` wide and the button is not flat.
 * @property silenceButtonDisabled - Disables the silence button.
 * @availableWhen silenceButtonDisabled showSilenceButton==true
 * @property flatMaxBreakpointPx - Window width in px below which a `normal` or `enhanced` button turns flat.
 * @availableWhen flatMaxBreakpointPx type!=flat
 * @property silenceButtonMinBreakpointPx - Minimum window width in px for showing the silence button.
 * @availableWhen silenceButtonMinBreakpointPx showSilenceButton==true
 * @property ariaLabel - Accessible name of the bell button, mapped to the `aria-label` attribute; replaces the generated "Alerts, 3". `aria-labelledby` is not supported: ID references cannot cross the shadow boundary.
 * @property ariaExpanded - Whether the alert menu is showing, forwarded to the bell button as `aria-expanded`; mapped to the `aria-expanded` attribute. Left unset, the bell announces no menu.
 * @fires {ObcAlertButtonClickAlertEvent} click-alert - Fired when the bell is clicked.
 * @fires {ObcAlertButtonClickSilenceEvent} click-silence - Fired when the silence button is clicked.
 * @experimental
 */
@customElement('obc-alert-button-experimental')
@localized()
export class ObcAlertButtonExperimental extends LitElement {
  @property({type: Number}) nAlerts = 0;
  @property({type: String}) color?: AlertPaletteColor;
  @property({type: String}) flashingSpeed: ResolvedFlashingSpeed =
    FlashingSpeed.Fixed;
  @property({type: String}) type = ObcAlertButtonType.Normal;
  @property({type: Boolean}) large = false;
  @property({type: Boolean}) counter = false;
  @property({type: Boolean}) showSilenceButton = false;
  @property({type: Boolean}) silenceButtonDisabled = false;
  @property({type: Number}) flatMaxBreakpointPx = 0;
  @property({type: Number}) silenceButtonMinBreakpointPx = 0;

  @property({type: String, attribute: 'aria-label'})
  override ariaLabel: string | null = null;

  @property({type: String, attribute: 'aria-expanded'})
  override ariaExpanded: string | null = null;

  private readonly windowWidth = new WindowWidthController(this);

  protected readonly flashing = new FlashingController(
    this,
    () => this.resolvedFlashingSpeed
  );

  get resolvedFlashingSpeed(): ResolvedFlashingSpeed {
    if (this.nAlerts <= 0 || this.color === undefined) {
      return FlashingSpeed.Fixed;
    }
    return this.flashingSpeed;
  }

  private get typeAtThisWindowWidth(): ObcAlertButtonType {
    if (this.windowWidth.windowWidth < this.flatMaxBreakpointPx) {
      return ObcAlertButtonType.Flat;
    }
    return this.type;
  }

  private get silenceButtonIsShown(): boolean {
    return (
      this.showSilenceButton &&
      this.windowWidth.windowWidth >= this.silenceButtonMinBreakpointPx &&
      this.typeAtThisWindowWidth !== ObcAlertButtonType.Flat
    );
  }

  private get nameGeneratedFromTheCount(): string {
    if (this.nAlerts > 0) {
      return `${msg('Alerts')}, ${this.nAlerts}`;
    }
    return msg('Alerts');
  }

  private get accessibleName(): string {
    return this.ariaLabel || this.nameGeneratedFromTheCount;
  }

  private readonly dispatchClickAlertInsteadOfTheNativeClick = (
    event: MouseEvent
  ) => {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('click-alert'));
  };

  private get colorOfTheBellWhileThereAreAlerts(): AlertPaletteColor | 'none' {
    if (this.nAlerts <= 0 || this.color === undefined) {
      return 'none';
    }
    return this.color;
  }

  private renderTwotoneBell() {
    switch (this.color) {
      case AlertPaletteColor.Alarm:
        return html`<obi-alerts-alarm-twotone
          useCssColor
          class="icon"
        ></obi-alerts-alarm-twotone>`;
      case AlertPaletteColor.Warning:
        return html`<obi-alerts-warning-twotone
          useCssColor
          class="icon"
        ></obi-alerts-warning-twotone>`;
      case AlertPaletteColor.Critical:
        return html`<obi-alerts-critical-twotone
          useCssColor
          class="icon"
        ></obi-alerts-critical-twotone>`;
      case AlertPaletteColor.Diagnostic:
        return html`<obi-alerts-diagnostic-twotone
          useCssColor
          class="icon"
        ></obi-alerts-diagnostic-twotone>`;
      default:
        return html`<obi-alerts-caution-twotone
          useCssColor
          class="icon"
        ></obi-alerts-caution-twotone>`;
    }
  }

  /** The flashing layer shows the opposite of the steady layer in each flash. */
  private renderBell(type: ObcAlertButtonType, isFlashingLayer: boolean) {
    if (this.nAlerts === 0) {
      return html`<obi-alerts class="icon"></obi-alerts>`;
    }
    const isFilledInItsColor =
      type === ObcAlertButtonType.Enhanced && this.color !== undefined;
    if (isFlashingLayer) {
      return isFilledInItsColor
        ? this.renderTwotoneBell()
        : html`<obi-alerts class="icon"></obi-alerts>`;
    }
    return isFilledInItsColor
      ? html`<obi-alerts-active class="icon"></obi-alerts-active>`
      : this.renderTwotoneBell();
  }

  private renderBellAndCount(
    type: ObcAlertButtonType,
    countIsShown: boolean,
    isFlashingLayer: boolean
  ) {
    return html`<div class="content">
      ${this.renderBell(type, isFlashingLayer)}
      ${countIsShown ? html`<span class="count">${this.nAlerts}</span>` : nothing}
    </div>`;
  }

  override render() {
    const type = this.typeAtThisWindowWidth;
    const silenceButtonIsShown = this.silenceButtonIsShown;
    const countIsShown =
      this.counter && this.nAlerts > 0 && type !== ObcAlertButtonType.Flat;
    const tempo = this.resolvedFlashingSpeed;
    return html`
      <div
        class=${classMap({
          wrapper: true,
          [`type-${type}`]: true,
          large: this.large,
        })}
      >
        <button
          class=${classMap({
            'alert-button': true,
            [`type-${type}`]: true,
            [`color-${this.colorOfTheBellWhileThereAreAlerts}`]: true,
            counter: countIsShown,
            'fill-height': this.large,
            'joined-to-silence-button': silenceButtonIsShown,
            [`flash-${tempo}`]: true,
          })}
          aria-label=${this.accessibleName}
          aria-expanded=${ifDefined(
            this.ariaExpanded === 'true' || this.ariaExpanded === 'false'
              ? this.ariaExpanded
              : undefined
          )}
          @click=${this.dispatchClickAlertInsteadOfTheNativeClick}
        >
          ${
            tempo === FlashingSpeed.Fixed
              ? nothing
              : html`<div class="blink" aria-hidden="true">
                  ${this.renderBellAndCount(type, countIsShown, true)}
                </div>`
          }
          <div class="visible-wrapper">
            ${this.renderBellAndCount(type, countIsShown, false)}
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
        >${this.nameGeneratedFromTheCount}</span
      >
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-alert-button-experimental': ObcAlertButtonExperimental;
  }
}
