import {LitElement, html, nothing, unsafeCSS} from 'lit';
import {property, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {localized, msg} from '@lit/localize';
import componentStyle from '../alert-button/alert-button.css?inline';
import '../../icons/icon-silence-iec.js';
import '../alert-button-item/alert-button-item.js';
import {
  ObcAlertButtonColor,
  ObcAlertButtonType,
} from '../alert-button-item/alert-button-item.js';
import {FlashingSpeed, type ResolvedFlashingSpeed} from '../../types.js';
import {customElement} from '../../decorator.js';

export {ObcAlertButtonColor, ObcAlertButtonType};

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
 *   palette's alert colours. Unset, an active bell is drawn steady in caution
 *   yellow with no `enhanced` fill, as `obc-alert-button` draws one without an
 *   alert type.
 * - **Flashing:** `flashingSpeed` is the tempo, `fixed` (default) never
 *   flashes. Nothing is derived from the colour.
 * - **Counter:** `counter` shows `nAlerts` next to the bell, except in `flat`.
 * - **Silence button:** shown with `showSilenceButton` when the window is wide
 *   enough and the button is not flat.
 * - **Breakpoints:** below `flatMaxBreakpointPx` the button turns flat, below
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
 *   definition gives `flashingSpeed` (`findAlertStateDefinition()`); a
 *   standard defines no colour, so the application maps each criticality to
 *   a `color` itself.
 * - The per-severity global counter of `obc-alert-button` is left out: its
 *   counts are keyed by `AlertType`, and how counts are drawn by a standard is
 *   open (#1473).
 * - The bell is `obc-alert-button-item`, which the stable `obc-alert-button`
 *   also renders; the item reads `color` in place of `alertType`.
 * - The bell's spoken name is "Alerts" and the count, with no severity word:
 *   a colour has no name to read out.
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
 * @property color - Palette colour of the bell and of the `enhanced` fill: `alarm`, `warning`, `caution`, `critical` or `diagnostic`.
 * @property flashingSpeed - Flash tempo of the bell while there are alerts: `fast`, `slow`, `very-slow` or `fixed` (default, steady).
 * @property type - Visual variant: `flat` (icon only), `normal` (default, bell and optional counter) or `enhanced` (filled in `color`).
 * @property large - Increases the button height and padding for touch-friendly or prominent use.
 * @property counter - Shows `nAlerts` next to the bell when there are alerts and the button is not flat.
 * @property showSilenceButton - Shows the silence button when the window is at least `silenceButtonMinBreakpointPx` wide and the button is not flat.
 * @property silenceButtonDisabled - Disables the silence button.
 * @availableWhen silenceButtonDisabled showSilenceButton==true
 * @property flatMaxBreakpointPx - Window width in px below which a `normal` or `enhanced` button turns flat.
 * @availableWhen flatMaxBreakpointPx type!=flat
 * @property silenceButtonMinBreakpointPx - Minimum window width in px for showing the silence button.
 * @availableWhen silenceButtonMinBreakpointPx showSilenceButton==true
 * @property ariaLabel - Accessible name forwarded to the bell's inner `<button>`, mapped to the `aria-label` attribute; replaces the generated "Alerts, 3". `aria-labelledby` is not supported: ID references cannot cross the shadow boundary.
 * @property ariaExpanded - Whether the alert menu is showing, forwarded to the bell's inner `<button>` as `aria-expanded`; mapped to the `aria-expanded` attribute. Left unset, the bell announces no menu.
 * @fires {CustomEvent<void>} click-alert - Fired when the bell is clicked.
 * @fires {CustomEvent<void>} click-silence - Fired when the silence button is clicked.
 * @experimental
 */
@customElement('obc-alert-button-experimental')
@localized()
export class ObcAlertButtonExperimental extends LitElement {
  @property({type: Number}) nAlerts = 0;
  @property({type: String}) color?: ObcAlertButtonColor;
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

  @state() private windowWidth = window.innerWidth;

  private readonly updateWindowWidth = () => {
    this.windowWidth = window.innerWidth;
  };

  override connectedCallback() {
    super.connectedCallback();
    this.updateWindowWidth();
    window.addEventListener('resize', this.updateWindowWidth);
  }

  override disconnectedCallback() {
    window.removeEventListener('resize', this.updateWindowWidth);
    super.disconnectedCallback();
  }

  private get typeAtThisWindowWidth(): ObcAlertButtonType {
    if (this.windowWidth < this.flatMaxBreakpointPx) {
      return ObcAlertButtonType.Flat;
    }
    return this.type;
  }

  private get silenceButtonIsShown(): boolean {
    return (
      this.showSilenceButton &&
      this.windowWidth >= this.silenceButtonMinBreakpointPx &&
      this.typeAtThisWindowWidth !== ObcAlertButtonType.Flat
    );
  }

  override render() {
    const type = this.typeAtThisWindowWidth;
    const silenceButtonIsShown = this.silenceButtonIsShown;
    return html`
      <div
        class=${classMap({
          wrapper: true,
          [`type-${type}`]: true,
          large: this.large,
        })}
      >
        <obc-alert-button-item
          .type=${type}
          .color=${this.color}
          .nAlerts=${this.nAlerts}
          .counter=${this.counter}
          .blinking=${true}
          .flashingSpeed=${this.flashingSpeed}
          .fillHeight=${this.large}
          aria-label=${ifDefined(this.ariaLabel ?? undefined)}
          aria-expanded=${ifDefined(this.ariaExpanded ?? undefined)}
          ?data-group-item-not-last=${silenceButtonIsShown}
          @click=${() => this.dispatchEvent(new CustomEvent('click-alert'))}
        ></obc-alert-button-item>
        ${
          silenceButtonIsShown
            ? html`
                <button
                  class="silence-button"
                  aria-label=${msg('Silence')}
                  @click=${() =>
                    this.dispatchEvent(new CustomEvent('click-silence'))}
                  ?disabled=${this.silenceButtonDisabled}
                >
                  <div class="visible-wrapper">
                    <obi-silence-iec class="icon"></obi-silence-iec>
                  </div>
                </button>
              `
            : nothing
        }
      </div>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-alert-button-experimental': ObcAlertButtonExperimental;
  }
}
