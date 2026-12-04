import {
  LitElement,
  html,
  nothing,
  unsafeCSS,
  TemplateResult,
  PropertyValues,
} from 'lit';
import {property, state, query} from 'lit/decorators.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import componentStyle from './text-input-field.css?inline';
import {classMap} from 'lit/directives/class-map.js';
import {customElement} from '../../decorator.js';
import '../icon-button/icon-button.js';
import '../../icons/icon-close-google.js';
import '../../icons/icon-visibility-on-google.js';
import '../../icons/icon-visibility-off-google.js';

export type ObcTextInputFieldBlurEvent = CustomEvent<{value: string}>;

/**
 * Common HTML input types for practical use with `<obc-text-input-field>`.
 * Focuses on the most commonly used input types in real applications.
 */
export enum HTMLInputTypeAttribute {
  Text = 'text',
  Password = 'password',
  Email = 'email',
  Tel = 'tel',
  Url = 'url',
  Search = 'search',
  Date = 'date',
  Time = 'time',
}

export enum ObcTextInputFieldTextAlign {
  Left = 'left',
  Center = 'center',
}

export enum ObcTextInputFieldSize {
  Regular = 'regular',
  Large = 'large',
}

export enum ObcTextInputFieldPlacement {
  Left = 'left',
  Center = 'center',
  Right = 'right',
}

/**
 * `<obc-text-input-field>` – A text input field component with optional icons, label, and helper text.
 *
 *
 *
 * @availableWhen errorText error==true
 * @property rejectUpdatesOnFocus - If true, the input field will not update its value on focus
 * @property rejectUpdates - If true, the value will only be initially set, and not updated on change
 * @property rejectDuplicateUpdates - If true, the input field will not update its value if the value is the same as the previous value
 *   This is useful to avoid React re-rendering to reset the value.
 * @property name - Name attribute for form integration
 * @property maxlength - Maximum number of characters allowed
 * @property minlength - Minimum number of characters required
 * @property hasClearButton - Shows a clear button when the input has a value
 * @property inputMode - Virtual keyboard the field asks for; "none" when the page draws its own. Unset follows `type`.
 * @property ariaLabel - Accessible name of the input, mapped to the `aria-label` attribute, for a field without a visible label. `aria-labelledby` is not supported: ID references cannot cross the shadow boundary.
 * @availableWhen hasLabelIcon label!=''
 * @availableWhen labelPlacement label!=''
 * @slot leading-icon - Icon displayed before the input value (when `hasLeadingIcon` is true)
 * @slot label-icon - Icon displayed before the label text (when `hasLabelIcon` is true)
 * @slot helper-icon - Icon displayed before helper or error text (when `hasHelperIcon` is true)
 * @fires input - Standard input event on value change
 * @fires {CustomEvent<{value: string}>} change - Dispatched on value change, carrying the committed value
 * @fires clear - Fired when the clear button is clicked
 * @fires blur - Fired when the input field is blurred
 * @stable
 */
@customElement('obc-text-input-field')
export class ObcTextInputField extends LitElement {
  @property({type: String}) value = '';
  @property({type: String}) placeholder = '';
  @property({type: String}) type: HTMLInputTypeAttribute =
    HTMLInputTypeAttribute.Text;
  @property({type: String}) textAlign: ObcTextInputFieldTextAlign =
    ObcTextInputFieldTextAlign.Left;

  @property({type: Boolean, reflect: true}) disabled = false;
  @property({type: Boolean, reflect: true}) readonly = false;
  @property({type: Boolean, reflect: true}) error = false;
  @property({type: String}) errorText = '';
  @property({type: Boolean}) rejectUpdatesOnFocus = false;
  @property({type: Boolean}) rejectUpdates = false;

  @property({type: Boolean}) rejectDuplicateUpdates = false;

  @property({type: String}) name = '';

  @property({type: Number}) maxlength?: number;

  @property({type: Number}) minlength?: number;

  @property({type: String}) size: ObcTextInputFieldSize =
    ObcTextInputFieldSize.Regular;

  @property({type: Boolean}) hasLeadingIcon = false;

  @property({type: Boolean}) hasClearButton = false;

  @property({type: String}) helperText = '';

  @property({type: String}) label = '';
  @property({type: Boolean}) required = false;
  @property({type: Boolean}) hasLabelIcon = false;
  @property({type: String}) labelPlacement: ObcTextInputFieldPlacement =
    ObcTextInputFieldPlacement.Left;

  @property({type: Boolean}) hasHelperIcon = false;
  @property({type: String}) helperPlacement: ObcTextInputFieldPlacement =
    ObcTextInputFieldPlacement.Left;

  @property({type: String, attribute: 'inputmode'}) override inputMode = '';

  @property({type: String, attribute: 'aria-label'})
  override ariaLabel: string | null = null;

  /** Internal state for password visibility toggle */
  @state() private passwordVisible = false;
  @state() private hasFocus = false;
  @state() private previousValue = '';
  @state() private previousInputElementValue = '';

  @query('.value-input') private inputElement?: HTMLInputElement;

  /** Focus lands on the input inside, not on the host. */
  public override focus(options?: FocusOptions): void {
    this.inputElement?.focus(options);
  }

  private onInput(e: Event) {
    this.value = (e.target as HTMLInputElement).value;
    this.previousInputElementValue = this.value;
  }

  private onFocus() {
    this.hasFocus = true;
  }

  private onBlur() {
    this.hasFocus = false;
  }

  private handleClear(e: Event) {
    // Prevent label click from triggering unwanted focus behavior
    e.stopPropagation();

    this.value = '';
    this.inputElement!.value = '';
    this.dispatchEvent(
      new CustomEvent('clear', {bubbles: true, composed: true})
    );
    // Dispatch input and change events for consistency with native behavior
    this.dispatchEvent(
      new InputEvent('input', {bubbles: true, composed: true})
    );
    this.dispatchEvent(new Event('change', {bubbles: true, composed: true}));

    // Return focus to the input field
    this.inputElement?.focus();
  }

  private togglePasswordVisibility(e: Event) {
    // Prevent label click from triggering unwanted focus behavior
    e.stopPropagation();
    this.passwordVisible = !this.passwordVisible;
  }

  private getInputMode(): string {
    switch (this.type) {
      case HTMLInputTypeAttribute.Tel:
        return 'tel';
      case HTMLInputTypeAttribute.Email:
        return 'email';
      case HTMLInputTypeAttribute.Url:
        return 'url';
      case HTMLInputTypeAttribute.Search:
        return 'search';
      default:
        return 'text';
    }
  }

  private renderFooterText(
    text: string,
    isError: boolean
  ): TemplateResult | typeof nothing {
    if (!text) return nothing;
    return html`<div
      id="helper-text"
      class=${classMap({
        [isError ? 'error-text' : 'helper-text']: true,
        [`helper-placement-${this.helperPlacement}`]: true,
      })}
    >
      ${
        this.hasHelperIcon
          ? html`<div class="helper-icon">
              <slot name="helper-icon"></slot>
            </div>`
          : nothing
      }
      ${text}
    </div>`;
  }

  private fireChangeEvent(e: Event) {
    const target = e.target as HTMLInputElement;
    this.dispatchEvent(
      new CustomEvent('change', {detail: {value: target.value}})
    );
  }

  private get shouldUpdateValue(): boolean {
    if (this.rejectUpdates) return false;
    if (this.rejectUpdatesOnFocus && this.hasFocus) return false;
    if (this.rejectDuplicateUpdates && this.value === this.previousValue) {
      return false;
    }
    return true;
  }

  private get isEmpty(): boolean {
    const currentValue =
      !this.shouldUpdateValue && this.inputElement
        ? this.inputElement.value
        : this.value;
    return currentValue.trim().length === 0;
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (
      changedProperties.has('value') &&
      !this.shouldUpdateValue &&
      this.inputElement
    ) {
      this.value = this.inputElement.value;
    }
  }

  override updated() {
    if (
      this.rejectDuplicateUpdates &&
      this.value !== this.previousValue &&
      (this.previousInputElementValue !== this.value || !this.hasFocus)
    ) {
      this.previousValue = this.value;
    }
  }

  override render() {
    const hasHelperOrError =
      Boolean(this.helperText) || Boolean(this.error && this.errorText);
    const showClearButton =
      this.hasClearButton &&
      this.value.length > 0 &&
      !this.disabled &&
      !this.readonly;
    const isPasswordField = this.type === HTMLInputTypeAttribute.Password;
    const showPasswordToggle = isPasswordField && !this.disabled;
    const isClearButtonVisible = showClearButton && !showPasswordToggle;
    const effectiveType =
      isPasswordField && this.passwordVisible
        ? HTMLInputTypeAttribute.Text
        : this.type;

    // Determine trailing button state for padding adjustment
    const hasTrailingButton = showPasswordToggle || isClearButtonVisible;

    let value = this.value;

    if (!this.shouldUpdateValue && this.inputElement) {
      value = this.inputElement.value;
    }

    return html`
      <label
        class=${classMap({
          wrapper: true,
          [`align-${this.textAlign}`]: true,
          [`size-${this.size}`]: true,
          error: this.error,
          disabled: this.disabled,
          readonly: this.readonly,
          empty: this.isEmpty,
          helpertext: hasHelperOrError,
          haslabel: Boolean(this.label),
          'has-trailing-button': hasTrailingButton,
        })}
      >
        ${
          this.label
            ? html`<div
                class=${classMap({
                  'label-text-container': true,
                  [`label-placement-${this.labelPlacement}`]: true,
                })}
              >
                ${
                  this.hasLabelIcon
                    ? html`<div class="label-icon">
                        <slot name="label-icon"></slot>
                      </div>`
                    : nothing
                }
                <span class="label-text">${this.label}</span>
                ${
                  this.required
                    ? html`<div class="required-indicator"></div>`
                    : nothing
                }
              </div>`
            : nothing
        }

        <div class="horizontal-container">
          <div class="input-field-container">
            ${
              this.hasLeadingIcon
                ? html`<div class="leading-icon">
                    <slot name="leading-icon"></slot>
                  </div>`
                : nothing
            }
            <div class="label-container">
              <input
                type=${effectiveType}
                inputmode=${this.inputMode || this.getInputMode()}
                class="value-input"
                .value=${value}
                @focus=${this.onFocus}
                @blur=${this.onBlur}
                .placeholder=${this.placeholder}
                name=${ifDefined(this.name || undefined)}
                ?disabled=${this.disabled}
                ?readonly=${this.readonly}
                ?required=${this.required}
                maxlength=${ifDefined(this.maxlength)}
                minlength=${ifDefined(this.minlength)}
                aria-invalid=${this.error ? 'true' : 'false'}
                aria-describedby=${ifDefined(
                  hasHelperOrError ? 'helper-text' : undefined
                )}
                aria-label=${ifDefined(this.ariaLabel ?? undefined)}
                autocomplete="off"
                @input=${this.onInput}
                @change=${this.fireChangeEvent}
              />
            </div>
            ${
              showPasswordToggle
                ? html`<obc-icon-button
                    variant="flat"
                    class="trailing-icon-button"
                    @click=${this.togglePasswordVisibility}
                    aria-label=${
                      this.passwordVisible ? 'Hide password' : 'Show password'
                    }
                  >
                    ${
                      this.passwordVisible
                        ? html`<obi-visibility-on-google></obi-visibility-on-google>`
                        : html`<obi-visibility-off-google></obi-visibility-off-google>`
                    }
                  </obc-icon-button>`
                : nothing
            }
            ${
              isClearButtonVisible
                ? html`<obc-icon-button
                    variant="flat"
                    class="trailing-icon-button"
                    @click=${this.handleClear}
                    aria-label="Clear input"
                  >
                    <obi-close-google></obi-close-google>
                  </obc-icon-button>`
                : nothing
            }
          </div>
        </div>

        ${
          this.error && this.errorText
            ? this.renderFooterText(this.errorText, true)
            : this.renderFooterText(this.helperText, false)
        }
      </label>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-text-input-field': ObcTextInputField;
  }
}
