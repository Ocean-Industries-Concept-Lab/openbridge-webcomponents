import {LitElement, nothing, unsafeCSS} from 'lit';
import {property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import compentStyle from './user-button.css?inline';
import '../../icons/icon-user.js';
import {html, literal} from 'lit/static-html.js';
import {customElement} from '../../decorator.js';

export enum StyleType {
  flat = 'flat',
  normal = 'normal',
  selected = 'selected',
}

export enum Size {
  regular = 'regular',
  large = 'large',
}

/**
 * Defines the visual content of the user button.
 * - `icon`: Shows a user icon (default).
 * - `initials`: Shows up to two uppercase initials.
 */
export enum Variant {
  icon = 'icon',
  initials = 'initials',
}

export function initialsFromName(name: string): string {
  const trimmedName = name.trim();
  if (trimmedName === '') return '';

  const words = trimmedName.split(/\s+/);
  const firstWord = words[0];
  if (words.length === 1) return firstWord[0];

  const lastWord = words[words.length - 1];
  return firstWord[0] + lastWord[0];
}

/**
 * `obc-user-button` – A compact, circular button for representing a user via icon or initials.
 *
 * Displays either a user icon or user initials inside a circular button, with optional label text. Commonly used for user profile access, account switching, or avatar actions in toolbars and navigation. The button supports multiple visual styles and can be rendered as a static (non-interactive) element.
 *
 * Appears as a button by default, but switches to a non-interactive div when the `static` property is set.
 *
 * ## Features
 * - **Variants:**
 *   - `icon`: Shows a user icon (default, fallback if initials are invalid or missing).
 *   - `initials`: Shows up to two uppercase initials (falls back to icon if input is empty or longer than two characters).
 * - **Style Types:**
 *   - `flat`: Minimal, flat appearance (default).
 *   - `normal`: Outlined with background and border.
 *   - `selected`: Highlighted to indicate selection or active state.
 * - **Static Mode:**
 *   - Set `static` to render as a non-interactive element for use in read-only or decorative contexts.
 * - **Disabled State:**
 *   - Set `disabled` to visually and functionally disable the button.
 * - **Custom Icon Slot:**
 *   - Provide a custom icon via the `icon` slot when using the `icon` variant.
 * - **Label Support:**
 *   - Optional `label` property displays text next to the button (not shown in static mode).
 *   - Optional `sublabel` adds a second, lighter line under the label, for a
 *     secondary detail such as the user's role.
 *
 * ## Usage Guidelines
 * Use `obc-user-button` to represent a user in navigation bars, toolbars, or menus where a compact, recognizable user indicator is needed. Ideal for profile menus, account switching, or user-related quick actions.
 * - Use the `icon` variant for generic user representation, or when no initials are available.
 * - Use the `initials` variant to personalize the button with user initials (max two characters).
 * - Use `styleType="selected"` to indicate the current user or active selection.
 * - Use `static` for non-interactive displays, such as in lists or summaries.
 * - Avoid using for critical actions or as a replacement for full user profile cards.
 *
 * **TODO(designer):** Confirm if there are recommended scenarios for when to use `flat`, `normal`, or `selected` style types, and if there are accessibility guidelines for initials fallback.
 *
 * ## Slots
 *
 * | Slot Name | Renders When... | Purpose |
 * |-----------|-----------------|---------|
 * | `icon`    | `variant="icon"` | Custom icon to display instead of the default user icon. |
 *
 * ## Best Practices & Constraints
 * - Initials longer than two characters are truncated and a warning is logged.
 * - If `initials` is empty or invalid, the button falls back to the user icon.
 * - The `label` is only visible when the button is interactive (not static).
 * - For accessibility, the button is named after its visible text — `label` and
 *   `sublabel` — falling back to the initials when it shows no text.
 * - Only use the `static` property for non-interactive contexts; otherwise, the button is clickable.
 *
 * ## Example:
 * ```html
 * <obc-user-button variant="initials" initials="JD" styleType="normal" label="John Doe"></obc-user-button>
 * <obc-user-button variant="icon" styleType="flat">
 *   <obi-placeholder slot="icon"></obi-placeholder>
 * </obc-user-button>
 * ```
 *
 * @property static - If true, renders the button as a static (non-interactive) element using a `<div>`.
 *   Use for decorative or read-only contexts where user interaction is not required.
 * @property disabled - Disables the button, preventing user interaction and applying a disabled style.
 * @availableWhen disabled static==false
 * @property label - Optional label text to display next to the button (not shown in static mode).
 * @availableWhen label static==false
 * @property sublabel - Optional second line under the label, for a secondary detail such as a role (not shown in static mode).
 * @availableWhen sublabel static==false
 * @property variant - What the button displays: `icon` (default) a user icon, `initials` up to
 *   two uppercase initials — falling back to the icon when `initials` is empty
 *   or longer than two characters.
 * @property styleType - Visual style: `flat` (default) is the minimal appearance, `normal` adds a
 *   background and border, `selected` highlights the active state.
 * @property initials - Initials shown when `variant` is `initials`. Whitespace is stripped and the
 *   rest uppercased, then truncated to two characters — three at the `large`
 *   size. An empty value falls back to the user icon.
 * @slot icon - Custom icon for the user button (used only in `icon` variant; defaults to <obi-user> if not provided)
 * @stable
 */
@customElement('obc-user-button')
export class ObcUserButton extends LitElement {
  @property({type: String}) variant: Variant = Variant.icon;
  @property({type: String}) size: Size = Size.regular;

  @property({type: String}) styleType: StyleType = StyleType.flat;

  @property({type: Boolean}) static: boolean = false;

  @property({type: Boolean}) disabled: boolean = false;

  @property({type: String}) initials: string = '';

  @property({type: String}) label?: string;

  @property({type: String}) sublabel?: string;

  private get formattedInitials() {
    if (!this.initials) return '';

    // Remove whitespace and convert to uppercase
    const clean = this.initials.replace(/\s+/g, '').toUpperCase();

    // If longer than 2 characters, truncate to first 2
    const maxInitialsLength = this.size === Size.large ? 3 : 2;
    if (clean.length > maxInitialsLength) {
      console.warn(
        `Initials "${this.initials}" are longer than ${maxInitialsLength} characters.`
      );
      return clean.slice(0, maxInitialsLength);
    }

    return clean;
  }

  private get shouldShowIcon() {
    return this.variant === Variant.icon || !this.initials?.trim();
  }

  override render() {
    const styleType =
      this.size === Size.large && this.styleType === StyleType.flat
        ? StyleType.normal
        : this.styleType;
    const wrapperClasses = {
      wrapper: true,
      'wrapper-static': this.static,
      [`style-${styleType}`]: true,
      'mode-icon': this.shouldShowIcon,
      'mode-initials': !this.shouldShowIcon,
      'state-static': this.static,
      [`size-${this.size}`]: true,
      'has-sublabel': Boolean(this.sublabel) && !this.static,
    };

    // Use button element when clickable, div when static
    const tag = this.static ? literal`div` : literal`button`;

    const visibleText = [this.label, this.sublabel].filter(Boolean).join(', ');
    const accessibleName =
      (!this.static && visibleText) || this.initials?.trim() || 'User button';

    const label =
      this.label && !this.static
        ? html`<span class="user-label" part="label">${this.label}</span>`
        : nothing;

    const sublabel =
      this.sublabel && !this.static
        ? html`<span class="user-sublabel" part="sublabel">
            ${this.sublabel}
          </span>`
        : nothing;

    return html`
        <${tag}
          class=${classMap(wrapperClasses)}
          ?disabled=${this.disabled}
          aria-label=${accessibleName}
        >
        <div class="content-container" part="content-container">
          <div class="user-button-circle">
            ${
              this.shouldShowIcon
                ? html`
                    <div class="icon-container">
                      <slot name="icon">
                        <!-- Fallback to default icon if no slot content -->
                        <obi-user></obi-user>
                      </slot>
                    </div>
                  `
                : html`
                    <span class="user-initials">
                      ${this.formattedInitials}
                    </span>
                  `
            }
          </div>
          ${label} ${sublabel}
        </div>
        </${tag}>
      `;
  }

  static override styles = unsafeCSS(compentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-user-button': ObcUserButton;
  }
}
