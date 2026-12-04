import {LitElement, html, nothing, unsafeCSS} from 'lit';
import {property, query, state} from 'lit/decorators.js';
import {localized, msg} from '@lit/localize';
import {customElement} from '../../decorator.js';
import componentStyle from './keyboard-numeric.css?inline';

import '../icon-button/icon-button.js';
import '../../icons/icon-close-google.js';
import '../../icons/icon-backspace-google.js';
import '../button/button.js';
import '../../icons/icon-up-iec.js';
import '../../icons/icon-down-iec.js';
import '../../icons/icon-multiply.js';
import '../../icons/icon-divide.js';
import '../../icons/icon-equal.js';
import '../number-input-field/number-input-field.js';
import {
  ObcNumberInputField,
  ObcNumberInputFieldTextAlign,
  ObcNumberInputFieldSize,
  ObcNumberInputFieldInputEvent,
} from '../number-input-field/number-input-field.js';
import {
  getLocaleNumberSeparators,
  parseNumberInput,
} from '../number-input-field/number-input-format.js';
import {AutofocusController} from '../../internal/autofocus-controller.js';
import {preventFocusLoss} from '../../internal/events.js';
import {
  backspaceAt,
  caretRange,
  typeAt,
  type CaretEdit,
  type CaretRange,
} from '../../internal/caret.js';

export enum ObcKeyboardNumericType {
  Floating = 'floating',
  Flat = 'flat',
}

export enum ObcKeyboardNumericContent {
  Numbers = 'numbers',
  Symbols = 'symbols',
}

/**
 * Event fired when the value changes or DONE is pressed: the text as typed,
 * and the number it reads as (`NaN` when empty or an expression not yet
 * calculated).
 * @event
 */
export type ObcKeyboardNumericValueEvent = CustomEvent<{
  value: string;
  numericValue: number;
}>;

// Stands in for the decimal key, which types the active separator.
const DECIMAL_KEY = 'decimal';

// The minus key is drawn as a dash and types the `-` that Number() reads.
const MINUS_KEY = '–';

// Key layouts
const NUMBER_KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  [MINUS_KEY, '0', DECIMAL_KEY],
];

const SYMBOL_KEYS = [
  ['!', '@', '#'],
  ['$', '%', '&'],
  ['(', ')', '/'],
  [MINUS_KEY, '0', DECIMAL_KEY],
];

// All allowed characters for validation
const ALLOWED_CHARS = [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '–',
  '-',
  ',',
  '.',
  '+',
  '×',
  '÷',
  '=',
  '!',
  '@',
  '#',
  '$',
  '%',
  '&',
  '(',
  ')',
  '/',
];

const OPERATORS = ['+', '-', '–', '×', '÷', '*', '/'];
const OPERATOR_PATTERN = /[+\-–×÷*/]/;
const SIGNS = ['-', '–', '+'];

const ALLOWED_CHARS_PATTERN = `^[${ALLOWED_CHARS.map((c) =>
  c.replace(/[-.*+?^${}()|[\]\\]/g, '\\$&')
).join('')}]*$`;

/**
 * `<obc-keyboard-numeric>` – An on-screen numeric keyboard with optional calculation and symbol modes.
 *
 * The field shows the value exactly as typed: leading zeros, the decimal
 * separator and no digit grouping. `value-change` and `done-click` carry the
 * text and the number it reads as. A key press leaves focus in the field, and
 * the field asks the device for no on-screen keyboard of its own
 * (`inputmode="none"`); a physical keyboard still types into it. While the
 * field has focus a key types at its caret or over its selection, and DEL
 * removes the selection or the character before the caret; without focus
 * both work at the end.
 *
 * ## Usage Guidelines
 *
 * - For a code such as an option code, set `placeholder=""`,
 *   `inputFieldTextAlign="center"` and an anchored `validationPattern`
 *   such as `^[0-9]*$`. The field shows every digit, so it does not suit
 *   a PIN.
 * - For whole numbers, set `placeholder="0"`.
 * - DONE and `=` calculate an expression; a plain number stays as typed.
 *
 * @property hasTitleBar - Shows the top bar with label and close button (only applicable for floating type)
 * @availableWhen hasTitleBar type==Floating
 * @property label - Label displayed in the top bar, and the field's accessible name
 * @property value - Current input value
 * @property hasCalculation - Shows the calculation row with +, -, ×, ÷, = buttons
 * @property has2Symbols - Shows the #+= / 123 toggle button to switch between numbers and symbols
 * @property helperText - Helper text content displayed below the input field
 * @property hasLeadingIcon - Shows a leading icon slot in the input field
 * @property unit - Unit text (%, kg, °C, etc.)
 * @property inputFieldTextAlign - Text alignment in input field
 * @property validationPattern - Optional regex pattern for validation (applies to both keyboard and direct input)
 * @property closeLabel - Accessible name of the close button, which shows only an icon; "Close" when left empty.
 * @property placeholder - Text shown while the field is empty. Unset shows `00,0` or `00.0`, after the decimal separator; `""` shows none.
 * @property decimalSeparator - Character the decimal key types, `,` or `.`. Unset or empty follows the browser locale; any other value types `.`. Pin it when `validationPattern` accepts only one of the two.
 * @property autofocus - Focuses the field each time the keyboard is added to the page, without scrolling. A keyboard that stays on the page and is only shown again needs a call to `focus()` instead.
 * @slot leading-icon - Custom leading icon shown inside the input field (rendered when `hasLeadingIcon` is true).
 * @fires {CustomEvent<void>} close-click - Fired when the close button (or Escape) dismisses the keyboard.
 * @fires {ObcKeyboardNumericValueEvent} value-change - Fired whenever the value changes, with the text as typed and `numericValue`, the number it reads as (`NaN` when empty or an expression not yet calculated).
 * @fires {ObcKeyboardNumericValueEvent} done-click - Fired when the DONE button (or Enter) is pressed, after an expression is calculated. A plain number stays as typed: read `numericValue` for the number.
 * @beta
 */
@customElement('obc-keyboard-numeric')
@localized()
export class ObcKeyboardNumeric extends LitElement {
  @property({type: String}) type: ObcKeyboardNumericType =
    ObcKeyboardNumericType.Floating;

  @property({type: Boolean}) hasTitleBar = false;

  @property({type: String}) label = 'Parameter name';

  @property({type: String}) closeLabel = '';

  @property({type: String}) value = '';

  @property({type: Boolean}) hasCalculation = false;

  @property({type: Boolean}) has2Symbols = false;

  @property({type: String}) helperText = '';

  @property({type: Boolean}) hasLeadingIcon = false;

  @property({type: String}) unit = '';

  @property({type: String}) inputFieldTextAlign: ObcNumberInputFieldTextAlign =
    ObcNumberInputFieldTextAlign.Right;

  @property({type: String}) validationPattern = '';

  @property({type: String}) placeholder?: string;

  @property({type: String}) decimalSeparator?: string;

  @property({type: Boolean}) override autofocus = false;

  @state() private content: ObcKeyboardNumericContent =
    ObcKeyboardNumericContent.Numbers;

  @query('obc-number-input-field') private inputField?: ObcNumberInputField;

  protected readonly autofocusController = new AutofocusController(this);

  /** Focus lands on the field, not on the host. */
  public override focus(options?: FocusOptions): void {
    this.inputField?.focus(options);
  }

  // The field renders after the keyboard; autofocus waits for both.
  protected override async getUpdateComplete(): Promise<boolean> {
    const result = await super.getUpdateComplete();
    await this.inputField?.updateComplete;
    return result;
  }

  private get activeDecimalSeparator(): string {
    const separator =
      this.decimalSeparator || getLocaleNumberSeparators().decimalSeparator;
    return separator === ',' ? ',' : '.';
  }

  private get effectiveValidationPattern(): string {
    if (!this.validationPattern) {
      return ALLOWED_CHARS_PATTERN;
    }
    return `^(?=${ALLOWED_CHARS_PATTERN})(?=${this.validationPattern}).*$`;
  }

  /** The field's native input while it has focus: only then is its caret the user's. */
  private get focusedInput(): HTMLInputElement | null {
    if (this.shadowRoot?.activeElement !== this.inputField) return null;
    return this.inputField?.shadowRoot?.querySelector('input') ?? null;
  }

  /** Where a key types: the field's caret or selection, else the end. */
  private get caret(): CaretRange {
    return caretRange(this.focusedInput, this.value.length);
  }

  /** Whether a key may type `char` over `range`. */
  private canType(char: string, range: CaretRange): boolean {
    if (this.validationPattern) {
      try {
        const regex = new RegExp(this.validationPattern);
        return regex.test(typeAt(this.value, range, char).value);
      } catch {
        // Not a pattern: the key rules below apply, as the field falls back to its own.
      }
    }

    if (!ALLOWED_CHARS.includes(char)) {
      return false;
    }

    const before = this.value.slice(0, range.start);
    const after = this.value.slice(range.end);

    // Only one decimal separator per number segment
    if (char === ',' || char === '.') {
      const number =
        (before.split(OPERATOR_PATTERN).pop() ?? '') +
        after.split(OPERATOR_PATTERN)[0];
      return !number.includes(',') && !number.includes('.');
    }

    // A sign starts a number: at the beginning or after an operator.
    if (SIGNS.includes(char)) {
      return (
        this.value === '0' ||
        ((before === '' || OPERATORS.includes(before.slice(-1))) &&
          !SIGNS.includes(after.charAt(0)))
      );
    }

    return true;
  }

  /** Applies a key's edit and leaves the caret where typing would. */
  private async applyEdit(edit: CaretEdit) {
    const input = this.focusedInput;
    this.value = edit.value;
    this.dispatchValueChange();
    if (!input) return;
    await this.updateComplete;
    input.setSelectionRange(edit.caret, edit.caret);
  }

  private handleCloseClick() {
    this.dispatchEvent(
      new CustomEvent('close-click', {bubbles: true, composed: true})
    );
  }

  private handleKeyPress(key: string) {
    const range = this.caret;
    if (!this.canType(key, range)) return;
    // A sign typed on a lone 0 replaces it.
    const edit =
      SIGNS.includes(key) && this.value === '0'
        ? {value: key, caret: key.length}
        : typeAt(this.value, range, key);
    void this.applyEdit(edit);
  }

  private handleCalculationKey(key: string) {
    if (key === '=') {
      this.evaluateExpression();
    } else {
      void this.applyEdit(typeAt(this.value, this.caret, key));
    }
  }

  private evaluateExpression() {
    // A plain number stays as typed; evaluating it would read 0042 as octal.
    if (/^[+\-–]?[\d.,]*$/.test(this.value)) return;

    try {
      const expression = this.value
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/–/g, '-')
        .replace(/,/g, '.')
        // Leading zeros would make 010 an octal 8.
        .replace(/(^|[^\d.])0+(?=\d)/g, '$1');

      if (!/^[\d+\-*/().]+$/.test(expression)) {
        return;
      }

      const result = new Function(`return (${expression})`)();

      if (typeof result === 'number' && isFinite(result)) {
        const rounded = Math.round(result * 1000000) / 1000000;
        this.value = String(rounded).replace('.', this.activeDecimalSeparator);
        this.dispatchValueChange();
      }
    } catch {
      // If evaluation fails, keep the current value
    }
  }

  private handleBackspace() {
    const edit = backspaceAt(this.value, this.caret);
    if (edit.value !== this.value) void this.applyEdit(edit);
  }

  private handleClear() {
    this.value = '';
    this.dispatchValueChange();
  }

  private handleToggleContent() {
    this.content =
      this.content === ObcKeyboardNumericContent.Numbers
        ? ObcKeyboardNumericContent.Symbols
        : ObcKeyboardNumericContent.Numbers;
  }

  private handleDone() {
    this.evaluateExpression();
    this.dispatchEvent(
      new CustomEvent('done-click', {
        detail: this.valueDetail(),
        bubbles: true,
        composed: true,
      })
    );
  }

  private dispatchValueChange() {
    this.dispatchEvent(
      new CustomEvent('value-change', {
        detail: this.valueDetail(),
        bubbles: true,
        composed: true,
      })
    );
  }

  private valueDetail(): ObcKeyboardNumericValueEvent['detail'] {
    return {value: this.value, numericValue: parseNumberInput(this.value)};
  }

  private handleInput(e: ObcNumberInputFieldInputEvent) {
    const input = e.target as ObcNumberInputField;
    const newValue = input.displayValue;

    this.value = newValue;
    this.dispatchValueChange();
  }

  private handleInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.handleDone();
    }
  }

  // The keypad is an overlay: Escape dismisses it from the value field and
  // from any focused key alike.
  private handleKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    this.handleCloseClick();
  }

  private renderCalculationRow() {
    if (!this.hasCalculation) return nothing;

    return html`
      <div class="calculation-container">
        <obc-icon-button
          class="calculation-button"
          @mousedown=${preventFocusLoss}
          aria-label=${msg('Plus')}
          @click=${() => this.handleCalculationKey('+')}
        >
          <obi-up-iec></obi-up-iec>
        </obc-icon-button>
        <obc-icon-button
          class="calculation-button"
          @mousedown=${preventFocusLoss}
          aria-label=${msg('Minus')}
          @click=${() => this.handleCalculationKey('-')}
        >
          <obi-down-iec></obi-down-iec>
        </obc-icon-button>
        <obc-icon-button
          class="calculation-button"
          @mousedown=${preventFocusLoss}
          aria-label=${msg('Multiply')}
          @click=${() => this.handleCalculationKey('×')}
        >
          <obi-multiply></obi-multiply>
        </obc-icon-button>
        <obc-icon-button
          class="calculation-button"
          @mousedown=${preventFocusLoss}
          aria-label=${msg('Divide')}
          @click=${() => this.handleCalculationKey('÷')}
        >
          <obi-divide></obi-divide>
        </obc-icon-button>
        <obc-icon-button
          class="calculation-button"
          @mousedown=${preventFocusLoss}
          aria-label=${msg('Equals')}
          @click=${() => this.handleCalculationKey('=')}
        >
          <obi-equal></obi-equal>
        </obc-icon-button>
      </div>
    `;
  }

  private renderKeyboard() {
    const keys =
      this.content === ObcKeyboardNumericContent.Numbers
        ? NUMBER_KEYS
        : SYMBOL_KEYS;
    const decimalSeparator = this.activeDecimalSeparator;

    return html`
      <div class="keys-container">
        ${keys.map(
          (row) => html`
            <div class="row">
              ${row.map((key) => {
                const label = key === DECIMAL_KEY ? decimalSeparator : key;
                const typed = key === MINUS_KEY ? '-' : label;
                return html`
                  <obc-button
                    class="key-button"
                    variant="normal"
                    @mousedown=${preventFocusLoss}
                    @click=${() => this.handleKeyPress(typed)}
                  >
                    ${label}
                  </obc-button>
                `;
              })}
            </div>
          `
        )}
      </div>
    `;
  }

  private renderInputField() {
    return html`
      <obc-number-input-field
        class="input-field"
        inputmode="none"
        .ariaLabel=${this.label || null}
        .value=${parseNumberInput(this.value)}
        .displayOverride=${this.value}
        .unit=${this.unit}
        .textAlign=${this.inputFieldTextAlign}
        .size=${ObcNumberInputFieldSize.Large}
        .helperText=${this.helperText}
        .validationPattern=${this.effectiveValidationPattern}
        ?hasLeadingIcon=${this.hasLeadingIcon}
        .placeholder=${this.placeholder ?? `00${this.activeDecimalSeparator}0`}
        @input=${this.handleInput}
        @keydown=${this.handleInputKeydown}
      >
        <slot name="leading-icon" slot="leading-icon"></slot>
      </obc-number-input-field>
    `;
  }

  protected override render() {
    const showTitleBar =
      this.hasTitleBar && this.type === ObcKeyboardNumericType.Floating;

    return html`
      <div class="wrapper type-${this.type}" @keydown=${this.handleKeydown}>
        ${
          showTitleBar
            ? html`
                <div class="top-bar">
                  <div class="parameter-name">${this.label}</div>
                  <obc-icon-button
                    variant="flat"
                    aria-label=${this.closeLabel || msg('Close')}
                    @click=${this.handleCloseClick}
                  >
                    <obi-close-google></obi-close-google>
                  </obc-icon-button>
                </div>
              `
            : nothing
        }

        <div class="container-content">
          ${this.renderInputField()}

          <div class="key-container">
            ${this.renderCalculationRow()}

            <div class="input-container">
              ${this.renderKeyboard()}

              <div class="action-container">
                <div class="function-buttons-container">
                  <obc-button
                    class="action-button"
                    @mousedown=${preventFocusLoss}
                    @click=${this.handleBackspace}
                    showLeadingIcon
                  >
                    <obi-backspace-google
                      slot="leading-icon"
                    ></obi-backspace-google
                    >${msg('DEL')}
                  </obc-button>
                  <obc-button
                    class="action-button clear"
                    @mousedown=${preventFocusLoss}
                    @click=${this.handleClear}
                  >
                    ${msg('CLEAR')}
                  </obc-button>
                  ${
                    this.has2Symbols
                      ? html`
                          <obc-button
                            class="action-button symbols"
                            variant="normal"
                            @mousedown=${preventFocusLoss}
                            @click=${this.handleToggleContent}
                          >
                            ${
                              this.content === ObcKeyboardNumericContent.Numbers
                                ? '#+='
                                : '123'
                            }
                          </obc-button>
                        `
                      : nothing
                  }
                </div>
                <obc-button
                  class="action-button done"
                  variant="raised"
                  @mousedown=${preventFocusLoss}
                  @click=${this.handleDone}
                >
                  ${msg('DONE')}
                </obc-button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-keyboard-numeric': ObcKeyboardNumeric;
  }
}
