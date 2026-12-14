import {LitElement, PropertyValues, html, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {localized, msg} from '@lit/localize';
import componentStyle from './alert-button-item.css?inline';
import {customElement} from '../../decorator.js';
import '../../icons/icon-alerts.js';
import '../../icons/icon-alerts-active.js';
import '../../icons/icon-alerts-alarm-twotone.js';
import '../../icons/icon-alerts-warning-twotone.js';
import '../../icons/icon-alerts-caution-twotone.js';
import '../../manual-icon/icon-alerts-critical-twotone.js';
import '../../manual-icon/icon-alerts-diagnostic-twotone.js';
import '../alert-counter-item/alert-counter-item.js';
import {ObcAlertCounterItemType} from '../alert-counter-item/alert-counter-item.js';
import {
  AlertType,
  FlashingSpeed,
  type AlertCounts,
  type ResolvedFlashingSpeed,
} from '../../types.js';
import {
  AlertFlashPhase,
  AlertTwotoneComponent,
  alertCountsLabel,
  alertTypeLabel,
  getAlertTwotoneComponent,
  rankAlertCounts,
  resolveFlashingSpeed,
} from '../../alert-severity.js';
import {FlashingController} from '../../palettes/flashing-controller.js';

/**
 * `ObcAlertButtonType` – Enum for alert button visual and behavioral variants.
 *
 * - `flat`: Minimal, icon-only button for compact spaces.
 * - `normal`: Standard button with icon and optional counter.
 * - `enhanced`: Emphasized button with additional styling for high-priority alerts.
 */
export enum ObcAlertButtonType {
  Flat = 'flat',
  Normal = 'normal',
  Enhanced = 'enhanced',
}

/**
 * `ObcAlertButtonColor` – The palette colour of the bell, and of the
 * `enhanced` fill, named by the palette's alert colour tokens
 * (`--alert-<colour>-color`). It says nothing about a standard: the
 * application picks the colour its standard gives the alerts it shows.
 */
export enum ObcAlertButtonColor {
  Alarm = 'alarm',
  Warning = 'warning',
  Caution = 'caution',
  Critical = 'critical',
  Diagnostic = 'diagnostic',
}

const twotoneBellOfEachColor: Record<
  ObcAlertButtonColor,
  AlertTwotoneComponent
> = {
  [ObcAlertButtonColor.Alarm]: AlertTwotoneComponent.Alarm,
  [ObcAlertButtonColor.Warning]: AlertTwotoneComponent.Warning,
  [ObcAlertButtonColor.Caution]: AlertTwotoneComponent.Caution,
  [ObcAlertButtonColor.Critical]: AlertTwotoneComponent.Critical,
  [ObcAlertButtonColor.Diagnostic]: AlertTwotoneComponent.Diagnostic,
};

/**
 * `<obc-alert-button-item>` – The bell button that shows the alert state and count.
 *
 * Shows the alert status as a bell in the style of the given alert type, with
 * an optional counter, or as a global counter: one badge per severity, then
 * the bell and the total. `obc-alert-button` renders the item next to its
 * silence button; use the item on its own where no silence button is needed.
 *
 * ---
 *
 * ### Features
 * - **Variants (`type`):** `flat` (icon only), `normal` (bordered, icon and
 *   counter) and `enhanced` (filled in the severity colour).
 * - **Alert types:** `alarm`, `warning`, `caution` and the `level-*` family;
 *   `nAlerts` of 0 shows the idle bell.
 * - **Colour instead of alert type:** `color` picks the bell and the
 *   `enhanced` fill from the palette, and `flashingSpeed` alone sets the
 *   tempo; `alertType` is then ignored. `obc-alert-button-experimental` uses
 *   this, so an application on an alert standard needs no `AlertType` (#1469).
 * - **Counter:** `counter` shows `nAlerts` next to the bell, except in `flat`.
 * - **Global counter:** `globalCounter` shows the per-severity `counts` as
 *   badges, then the bell and `nAlerts`, always in the normal style;
 *   `globalCounterType` picks filled badges or the severity shapes.
 * - **Flashing:** `blinking` flashes the bell at the tempo `flashingSpeed`
 *   resolves (#1224).
 * - **Fill height:** `fillHeight` stretches the visible button to the host
 *   height, as the tall `obc-alert-button` does.
 * - **Icon slot:** the `icon` slot replaces the bell with any icon; the item
 *   then never flashes.
 * - **Activated:** `activated` draws the selected style, for a button whose
 *   panel is showing.
 *
 * ---
 *
 * ### Usage Guidelines
 * - Keep `nAlerts` and `counts` consistent; the item shows both as given.
 * - The generated label reads e.g. "Alerts, 12, 2 Alarm, 4 Warning,
 *   6 Caution"; an `aria-label` on the host replaces it. A visually hidden
 *   polite live region repeats that name, so a change of counts is announced
 *   without the button holding focus; the name attribute alone would change
 *   silently.
 * - A native button, so Enter and Space activate it (APG button pattern).
 * - A parent that joins another button to the item's end sets the
 *   `data-group-item-not-last` attribute on the host.
 * - **TODO(designer):** the Figma file draws the flat item's hover, active and
 *   focused variants at 20 % opacity; the item uses the standard flat states.
 * - **TODO(designer):** the Figma file defines no flashing for the global
 *   counter, so it never flashes.
 *
 * ---
 *
 * ### Example
 *
 * ```html
 * <obc-alert-button-item alertType="alarm" nAlerts="3" counter blinking></obc-alert-button-item>
 * <obc-alert-button-item
 *   globalCounter
 *   nAlerts="12"
 *   .counts=${{countAlarm: 2, countWarning: 4, countCaution: 6}}
 * ></obc-alert-button-item>
 * ```
 *
 * @property type - Visual variant: `flat` (icon only), `normal` (default, bordered with the counter) or `enhanced` (filled in the severity colour).
 * @availableWhen type globalCounter==false
 * @property alertType - Alert type that selects the icon and colours: `alarm`, `warning`, `caution` or a `level-*` severity.
 * @availableWhen alertType globalCounter==false && color==undefined
 * @property color - Palette colour of the bell and of the `enhanced` fill: `alarm`, `warning`, `caution`, `critical` or `diagnostic`. Set, it replaces `alertType`, and `flashingSpeed` must name the tempo, since `default` has no alert type to resolve from.
 * @availableWhen color globalCounter==false
 * @property nAlerts - Number of active alerts; 0 shows the idle bell and hides the counter.
 * @property counter - Shows `nAlerts` next to the bell (not in `flat`).
 * @availableWhen counter globalCounter==false
 * @property globalCounter - Shows the per-severity counts, the bell and the total instead of a single alert status.
 * @property globalCounterType - How the global counter draws each count: `badges` (filled severity badges, default) or `alert-level` (the severity shape beside the count).
 * @availableWhen globalCounterType globalCounter==true
 * @property counts - Alert count per severity for the global counter badges.
 * @availableWhen counts globalCounter==true
 * @property shelvedCount - Number of shelved alerts, shown after the global counter badges.
 * @availableWhen shelvedCount globalCounter==true
 * @property blinking - Flashes the bell while there are active alerts of a flashing alert type.
 * @availableWhen blinking globalCounter==false
 * @property flashingSpeed - Flash tempo while `blinking` is on: `default` resolves from `alertType` (and never flashes under `color`), `fast`, `slow`, `very-slow` force a tempo, `fixed` never flashes.
 * @availableWhen flashingSpeed blinking==true
 * @property fillHeight - Stretches the visible button to the host height instead of the 32 px visual target.
 * @property activated - Draws the button in the selected style, for a button whose panel is showing.
 * @property ariaLabel - Accessible name forwarded to the inner `<button>`, mapped to the `aria-label` attribute; replaces the generated label. `aria-labelledby` is not supported: ID references cannot cross the shadow boundary.
 * @property ariaExpanded - Whether the panel the button opens is showing, forwarded to the inner `<button>` as `aria-expanded`; mapped to the `aria-expanded` attribute. Set it with `activated` from the flag that drives the panel; left unset, the button announces no panel.
 * @slot icon - Replaces the bell. The flash cross-fades two bells, so a slotted icon never flashes and `blinking` has no effect while the slot is filled.
 * @fires click - Fired when the button is clicked.
 * @experimental
 */
@customElement('obc-alert-button-item')
@localized()
export class ObcAlertButtonItem extends LitElement {
  @property({type: String}) type: ObcAlertButtonType =
    ObcAlertButtonType.Normal;
  @property({type: String}) alertType?: AlertType;
  @property({type: String}) color?: ObcAlertButtonColor;
  @property({type: Number}) nAlerts = 0;
  @property({type: Boolean}) counter = false;
  @property({type: Boolean}) globalCounter = false;
  @property({type: String}) globalCounterType: ObcAlertCounterItemType =
    ObcAlertCounterItemType.Badges;
  @property({type: Object, attribute: false}) counts: AlertCounts = {};
  @property({type: Number}) shelvedCount = 0;
  @property({type: Boolean}) blinking = false;
  @property({type: String}) flashingSpeed: FlashingSpeed =
    FlashingSpeed.Default;
  @property({type: Boolean}) fillHeight = false;
  @property({type: Boolean}) activated = false;

  // Reactive so a consumer changing the name re-renders the shadow button.
  @property({type: String, attribute: 'aria-label'})
  override ariaLabel: string | null = null;

  @property({type: String, attribute: 'aria-expanded'})
  override ariaExpanded: string | null = null;

  private hasSlottedIcon = false;

  protected override willUpdate(changedProperties: PropertyValues<this>) {
    super.willUpdate(changedProperties);
    // Read before the first paint, so the flash is never installed for an
    // icon that replaces the bell; the slot's change event re-runs it.
    this.hasSlottedIcon = this.querySelector(':scope > [slot="icon"]') !== null;
  }

  protected readonly flashing = new FlashingController(
    this,
    () => this.resolvedFlashingSpeed
  );

  get resolvedFlashingSpeed(): ResolvedFlashingSpeed {
    if (
      this.globalCounter ||
      this.hasSlottedIcon ||
      !this.blinking ||
      this.nAlerts <= 0
    ) {
      return FlashingSpeed.Fixed;
    }
    if (this.color !== undefined) {
      return this.flashingSpeed === FlashingSpeed.Default
        ? FlashingSpeed.Fixed
        : this.flashingSpeed;
    }
    if (this.alertType === undefined) {
      return FlashingSpeed.Fixed;
    }
    return resolveFlashingSpeed(
      this.flashingSpeed,
      this.alertType,
      AlertFlashPhase.Active
    );
  }

  private get accessibleName(): string {
    if (this.ariaLabel) {
      return this.ariaLabel;
    }
    const parts = [msg('Alerts')];
    if (this.nAlerts > 0) {
      parts.push(String(this.nAlerts));
    }
    if (this.globalCounter) {
      const breakdown = alertCountsLabel(this.counts, this.shelvedCount);
      if (breakdown) {
        parts.push(breakdown);
      }
    } else if (this.nAlerts > 0 && this.alertType && this.color === undefined) {
      parts.push(alertTypeLabel(this.alertType));
    }
    return parts.join(', ');
  }

  private get twotoneBell(): AlertTwotoneComponent {
    if (this.color !== undefined) {
      return twotoneBellOfEachColor[this.color];
    }
    return this.alertType
      ? getAlertTwotoneComponent(this.alertType)
      : AlertTwotoneComponent.Caution;
  }

  private renderTwotoneIcon() {
    switch (this.twotoneBell) {
      case AlertTwotoneComponent.Critical:
        return html`<obi-alerts-critical-twotone
          useCssColor
          class="icon"
        ></obi-alerts-critical-twotone>`;
      case AlertTwotoneComponent.Diagnostic:
        return html`<obi-alerts-diagnostic-twotone
          useCssColor
          class="icon"
        ></obi-alerts-diagnostic-twotone>`;
      case AlertTwotoneComponent.Warning:
        return html`<obi-alerts-warning-twotone
          useCssColor
          class="icon"
        ></obi-alerts-warning-twotone>`;
      case AlertTwotoneComponent.Caution:
        return html`<obi-alerts-caution-twotone
          useCssColor
          class="icon"
        ></obi-alerts-caution-twotone>`;
      default:
        return html`<obi-alerts-alarm-twotone
          useCssColor
          class="icon"
        ></obi-alerts-alarm-twotone>`;
    }
  }

  /** The blink layer shows the opposite of the steady layer in each flash. */
  private renderIcon(styleType: ObcAlertButtonType, blinkLayer: boolean) {
    if (this.nAlerts === 0) {
      return html`<obi-alerts class="icon"></obi-alerts>`;
    }
    const enhanced = styleType === ObcAlertButtonType.Enhanced;
    if (blinkLayer) {
      return enhanced
        ? this.renderTwotoneIcon()
        : html`<obi-alerts class="icon"></obi-alerts>`;
    }
    return enhanced || this.globalCounter
      ? html`<obi-alerts-active class="icon"></obi-alerts-active>`
      : this.renderTwotoneIcon();
  }

  private renderCount() {
    return html`<span class="count">${this.nAlerts}</span>`;
  }

  private renderCounts() {
    if (rankAlertCounts(this.counts).length === 0 && this.shelvedCount <= 0) {
      return nothing;
    }
    return html`<obc-alert-counter-item
      .type=${this.globalCounterType}
      .counts=${this.counts}
      .shelvedCount=${this.shelvedCount}
    ></obc-alert-counter-item>`;
  }

  override render() {
    const styleType = this.globalCounter
      ? ObcAlertButtonType.Normal
      : this.type;
    const showCount =
      this.nAlerts > 0 &&
      (this.globalCounter ||
        (this.counter && styleType !== ObcAlertButtonType.Flat));
    const tempo = this.resolvedFlashingSpeed;
    return html`
      <button
        class=${classMap({
          'alert-button': true,
          [`type-${styleType}`]: true,
          [`alert-type-${this.alertType ?? 'none'}`]: this.color === undefined,
          [`color-${this.color}`]: this.color !== undefined,
          counter: showCount && !this.globalCounter,
          'global-counter': this.globalCounter,
          'fill-height': this.fillHeight,
          selected: this.activated,
          [`flash-${tempo}`]: true,
        })}
        aria-label=${this.accessibleName}
        aria-expanded=${ifDefined(
          this.ariaExpanded === 'true' || this.ariaExpanded === 'false'
            ? this.ariaExpanded
            : undefined
        )}
      >
        ${
          tempo === FlashingSpeed.Fixed
            ? nothing
            : html`<div class="blink" aria-hidden="true">
                <div class="content">
                  ${this.renderIcon(styleType, true)}
                  ${showCount ? this.renderCount() : nothing}
                </div>
              </div>`
        }
        <div class="visible-wrapper">
          ${this.globalCounter ? this.renderCounts() : nothing}
          <div class="content">
            <slot name="icon" @slotchange=${() => this.requestUpdate()}
              >${this.renderIcon(styleType, false)}</slot
            >
            ${showCount ? this.renderCount() : nothing}
          </div>
        </div>
      </button>
      <span class="announcement" aria-live="polite" aria-atomic="true"
        >${this.accessibleName}</span
      >
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-alert-button-item': ObcAlertButtonItem;
  }
}
