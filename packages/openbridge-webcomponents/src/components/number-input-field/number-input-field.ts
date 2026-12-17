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
import componentStyle from './number-input-field.css?inline';
import {classMap} from 'lit/directives/class-map.js';
import {customElement} from '../../decorator.js';
import {
  formatNumberForDisplay,
  isAllowedIntermediateInput,
  NumberInputFormatOptions,
  parseNumberInput,
  removeGroupingFromDisplay,
  valuesEqual,
} from './number-input-format.js';

export type ObcNumberInputFieldInputEvent = CustomEvent<{value: number}>;
export type ObcNumberInputFieldChangeEvent = CustomEvent<{value: number}>;

export enum ObcNumberInputFieldTextAlign {
  Center = 'center',
  Right = 'right',
  RightUnitOutside = 'right-unit-outside',
}

export enum ObcNumberInputFieldSize {
  Regular = 'regular',
  Large = 'large',
}

export enum ObcNumberInputFieldPlacement {
  Left = 'left',
  Center = 'center',
  Right = 'right',
}

/**
 * `<obc-number-input-field>` – A specialized input field for numerical values with optional unit display.
 *
 * @availableWhen errorText error==true
 * @property rejectUpdatesOnFocus - If true, the input field will not update its value on focus
 * @property rejectUpdates - If true, the value will only be initially set, and not updated on change
 * @property rejectDuplicateUpdates - If true, the input field will not update its value if the value is the same as the previous value
 *   This is useful to avoid React re-rendering to reset the value.
 * @property name - Name attribute for form integration
 * @property maxlength - Maximum number of characters allowed
 * @property minlength - Minimum number of characters required
 * @availableWhen hasLabelIcon label!=''
 * @availableWhen labelPlacement label!=''
 * @availableWhen hasHelperIcon helperText!='' || (error==true && errorText!='')
 * @availableWhen helperPlacement helperText!='' || (error==true && errorText!='')
 * @property squared - Internal property for squared corners, used when input is used in stepper-box
 * @property displayOverride - Text shown instead of the formatted value, for a consumer that owns the string (the numeric keyboard). The field never clears it; set '' to show the value again.
 * @property validationPattern - Optional regex pattern. When set, any keystroke or paste whose resulting
 *   value does not match this pattern is blocked at the `beforeinput` stage.
 *   When unset, a permissive numeric filter (digits, sign, active separators,
 *   whitespace) is applied instead.
 * @property inputMode - Virtual keyboard the field asks for; "none" when the page draws its own. Unset keeps `decimal`.
 * @property ariaLabel - Accessible name of the input, mapped to the `aria-label` attribute, for a field without a visible label. `aria-labelledby` is not supported: ID references cannot cross the shadow boundary.
 * @slot leading-icon - Icon displayed before the input value (when `hasLeadingIcon` is true)
 * @slot label-icon - Icon displayed before the label text (when `hasLabelIcon` is true)
 * @slot helper-icon - Icon displayed before helper or error text (when `hasHelperIcon` is true)
 * @fires {CustomEvent<{value: number}>} input - When the numeric value changes during editing
 * @fires {CustomEvent<{value: number}>} change - When the value is committed on blur
 * @stable
 */
@customElement('obc-number-input-field')
export class ObcNumberInputField extends LitElement {
  @property({type: Number}) value = NaN;
  @property({type: String}) unit = '';
  @property({type: String}) placeholder = '';
  @property({type: String}) textAlign: ObcNumberInputFieldTextAlign =
    ObcNumberInputFieldTextAlign.Right;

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

  @property({type: String}) size: ObcNumberInputFieldSize =
    ObcNumberInputFieldSize.Regular;

  @property({type: Boolean}) hasLeadingIcon = false;
  @property({type: String}) helperText = '';

  @property({type: String}) label = '';
  @property({type: Boolean}) required = false;
  @property({type: Boolean}) hasLabelIcon = false;
  @property({type: String}) labelPlacement: ObcNumberInputFieldPlacement =
    ObcNumberInputFieldPlacement.Left;

  @property({type: Boolean}) hasHelperIcon = false;
  @property({type: String}) helperPlacement: ObcNumberInputFieldPlacement =
    ObcNumberInputFieldPlacement.Left;

  @property({type: Boolean}) squared = false;

  @property({type: String, attribute: false}) displayOverride = '';

  @property({type: String}) decimalSeparator?: string;
  @property({type: String}) groupSeparator?: string;
  @property({type: Number}) minFractionDigits = 0;
  @property({type: Number}) maxFractionDigits?: number | undefined;

  @property({type: String}) validationPattern = '';

  @property({type: String, attribute: 'inputmode'}) override inputMode = '';

  @property({type: String, attribute: 'aria-label'})
  override ariaLabel: string | null = null;

  @state() private hasFocus = false;
  @state() private displayText = '';
  @state() private previousValue = NaN;
  @state() private previousDisplayText = '';
  @state() private lastCommittedValue = NaN;

  private focusFromValueClick = false;

  @query('.value-input') private inputElement?: HTMLInputElement;

  /** Focus lands on the input inside, not on the host. */
  public override focus(options?: FocusOptions): void {
    this.inputElement?.focus(options);
  }

  get displayValue(): string {
    return this.displayText;
  }

  private getFormatOptions(): NumberInputFormatOptions {
    return {
      decimalSeparator: this.decimalSeparator,
      groupSeparator: this.groupSeparator,
      minFractionDigits: this.minFractionDigits,
      maxFractionDigits: this.maxFractionDigits,
    };
  }

  private formatValueForDisplay(value: number): string {
    return formatNumberForDisplay(value, this.getFormatOptions());
  }

  /** The value as the field shows it now: ungrouped while it is being edited. */
  private formatForState(): string {
    const formatted = this.formatValueForDisplay(this.value);
    return this.hasFocus && !this.readonly
      ? removeGroupingFromDisplay(formatted, this.getFormatOptions())
      : formatted;
  }

  private onInput(e: Event) {
    e.stopPropagation();
    const raw = (e.target as HTMLInputElement).value;
    this.displayText = raw;
    const parsed = parseNumberInput(raw);
    this.value = parsed;
    this.previousDisplayText = raw;
    this.dispatchInput();
  }

  private isProjectedValueAllowed(projected: string): boolean {
    if (this.validationPattern) {
      let regex: RegExp;
      try {
        // Anchor the consumer pattern so it must match the whole projected
        // value rather than any substring (e.g. `[0-9]` must not pass `a1`).
        regex = new RegExp(`^(?:${this.validationPattern})$`);
      } catch {
        // Invalid pattern: fall back to the numeric filter instead of
        // allowing arbitrary input.
        return isAllowedIntermediateInput(projected, this.getFormatOptions());
      }
      return regex.test(projected);
    }
    return isAllowedIntermediateInput(projected, this.getFormatOptions());
  }

  private onBeforeInput(e: InputEvent) {
    if (this.disabled || this.readonly) return;
    const input = e.target as HTMLInputElement;

    const incoming = e.data ?? e.dataTransfer?.getData('text/plain') ?? null;
    // Deletions, history, and formatting (`insertLineBreak`, `historyUndo`,
    // `deleteContentBackward`, etc.) have `data === null` and no transferable
    // text — always allow them.
    if (incoming === null) return;

    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const projected =
      input.value.slice(0, start) + incoming + input.value.slice(end);

    if (!this.isProjectedValueAllowed(projected)) {
      e.preventDefault();
    }
  }

  private onFocus() {
    this.hasFocus = true;
    const fromValueClick = this.focusFromValueClick;
    this.focusFromValueClick = false;
    // A read-only field has nothing to edit and a consumer's override is the
    // text to show, so neither switches to the ungrouped editing display.
    if (this.readonly || this.displayOverride) return;
    if (fromValueClick) {
      requestAnimationFrame(() => void this.ungroupKeepingSelection());
      return;
    }
    this.ungroupDisplay();
  }

  /**
   * Ungroups a value the user clicked into, once the browser has placed the
   * caret, and moves the caret with its digits. Ungrouping before that shifts
   * the text under the pointer and the caret lands beside the clicked digit.
   */
  private async ungroupKeepingSelection() {
    const input = this.inputElement;
    if (!input || !this.hasFocus || this.displayOverride) return;
    const grouped = input.value;
    const offsetWithoutGrouping = (offset: number | null) =>
      removeGroupingFromDisplay(
        grouped.slice(0, offset ?? grouped.length),
        this.getFormatOptions()
      ).length;
    const start = offsetWithoutGrouping(input.selectionStart);
    const end = offsetWithoutGrouping(input.selectionEnd);
    const direction = input.selectionDirection ?? undefined;
    this.ungroupDisplay();
    await this.updateComplete;
    input.setSelectionRange(start, end, direction);
  }

  private ungroupDisplay() {
    this.displayText = removeGroupingFromDisplay(
      this.displayText,
      this.getFormatOptions()
    );
  }

  private onBlur() {
    this.hasFocus = false;
    if (this.readonly) return;
    // A consumer's override is the text to show: the edit is still reported.
    if (!this.displayOverride) this.commitDisplay();
    if (!valuesEqual(this.value, this.lastCommittedValue)) {
      this.lastCommittedValue = this.value;
      this.dispatchChange();
    }
  }

  private commitDisplay() {
    const trimmed = this.displayText.trim();
    if (trimmed === '') {
      this.value = NaN;
      this.displayText = '';
      return;
    }

    const forCommit = trimmed.replace(/[.,]$/, '');
    const parsed = parseNumberInput(forCommit);

    if (Number.isFinite(parsed)) {
      this.value = parsed;
      this.displayText = this.formatValueForDisplay(parsed);
    } else {
      this.value = NaN;
    }
  }

  private dispatchInput() {
    this.dispatchEvent(
      new CustomEvent('input', {
        detail: {value: this.value},
      })
    );
  }

  private dispatchChange() {
    this.dispatchEvent(
      new CustomEvent('change', {
        detail: {value: this.value},
      })
    );
  }

  private get shouldUpdateValue(): boolean {
    if (this.rejectUpdates) return false;
    if (this.rejectUpdatesOnFocus && this.hasFocus) return false;
    if (
      this.rejectDuplicateUpdates &&
      valuesEqual(this.value, this.previousValue)
    ) {
      return false;
    }
    return true;
  }

  private getEffectiveDisplay(): string {
    if (this.displayOverride) {
      return this.displayOverride;
    }
    if (!this.shouldUpdateValue && this.inputElement) {
      return this.inputElement.value;
    }
    return this.displayText;
  }

  override firstUpdated() {
    if (!this.displayText && !this.displayOverride) {
      this.displayText = this.formatValueForDisplay(this.value);
    }
    this.lastCommittedValue = this.value;
  }

  private get isEmpty(): boolean {
    if (this.inputElement) {
      return this.inputElement.value.trim().length === 0;
    }
    return isNaN(this.value);
  }

  override willUpdate(changedProperties: PropertyValues) {
    const formatPropsChanged =
      changedProperties.has('decimalSeparator') ||
      changedProperties.has('groupSeparator') ||
      changedProperties.has('minFractionDigits') ||
      changedProperties.has('maxFractionDigits');

    if (changedProperties.has('value') && this.shouldUpdateValue) {
      if (!this.hasFocus) {
        this.displayText = this.formatValueForDisplay(this.value);
        this.lastCommittedValue = this.value;
      }
    } else if (formatPropsChanged && !this.hasFocus && this.shouldUpdateValue) {
      this.displayText = this.formatValueForDisplay(this.value);
    }

    // The text under the override follows it, so clearing the override while
    // editing shows the value and not the text the edit started from.
    if (changedProperties.has('displayOverride')) {
      this.displayText = this.displayOverride || this.formatForState();
    }

    if (
      changedProperties.has('value') &&
      !this.shouldUpdateValue &&
      this.inputElement
    ) {
      this.value = parseNumberInput(this.inputElement.value);
    }
  }

  override updated() {
    if (
      this.rejectDuplicateUpdates &&
      !valuesEqual(this.value, this.previousValue) &&
      (this.previousDisplayText !== this.displayText || !this.hasFocus)
    ) {
      this.previousValue = this.value;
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

  /**
   * Keeps focus where it is while the chrome around the value is clicked.
   * The wrapper is a `<label>`, so the click itself focuses the input; without
   * this the pointerdown would blur it first and commit an unfinished edit.
   * A click on the value itself is the browser's; it is only noted, so the
   * focus it causes ungroups the value without moving the caret.
   */
  private onPointerDown(e: PointerEvent) {
    if (this.disabled || this.readonly) return;
    if (e.target === this.inputElement) {
      this.focusFromValueClick = !this.hasFocus;
      return;
    }
    e.preventDefault();
  }

  override render() {
    const hasHelperOrError =
      Boolean(this.helperText) || Boolean(this.error && this.errorText);
    const unitInside =
      this.unit &&
      this.textAlign !== ObcNumberInputFieldTextAlign.RightUnitOutside;
    const unitOutside =
      this.unit &&
      this.textAlign === ObcNumberInputFieldTextAlign.RightUnitOutside;

    const display = this.getEffectiveDisplay();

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
          squared: this.squared,
        })}
        @pointerdown=${this.onPointerDown}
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
          <div class="input-field-container" part="input-field-container">
            ${
              this.hasLeadingIcon
                ? html`<div class="leading-icon">
                    <slot name="leading-icon"></slot>
                  </div>`
                : nothing
            }
            <div class="label-container">
              <input
                type="text"
                inputmode=${this.inputMode || 'decimal'}
                class="value-input"
                .value=${display}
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
                @beforeinput=${this.onBeforeInput}
                @input=${this.onInput}
              />
              ${
                unitInside
                  ? html`<span class="unit-text">${this.unit}</span>`
                  : nothing
              }
            </div>
          </div>
          ${
            unitOutside
              ? html`<span class="unit-text external">${this.unit}</span>`
              : nothing
          }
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
    'obc-number-input-field': ObcNumberInputField;
  }
}
