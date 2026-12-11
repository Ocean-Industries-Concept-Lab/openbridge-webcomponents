import {afterEach, describe, expect, it, vi} from 'vitest';
import {render} from 'vitest-browser-lit';
import {userEvent} from '@vitest/browser/context';
import {html} from 'lit';
import '../../main.css';
import './keyboard-numeric.js';
import type {
  ObcKeyboardNumeric,
  ObcKeyboardNumericValueEvent,
} from './keyboard-numeric.js';
import type {ObcNumberInputField} from '../number-input-field/number-input-field.js';
import {deepActiveElement} from '../../internal/_test-utils.js';

type Detail = ObcKeyboardNumericValueEvent['detail'];

interface SetupProps {
  value?: string;
  decimalSeparator?: string;
  placeholder?: string;
  hasCalculation?: boolean;
  has2Symbols?: boolean;
  autofocus?: boolean;
  hasTitleBar?: boolean;
}

/** Renders a keyboard with the `,` key unless a separator is given. */
async function setup(props: SetupProps = {}) {
  const changes: Detail[] = [];
  const dones: Detail[] = [];
  const decimalSeparator =
    'decimalSeparator' in props ? props.decimalSeparator : ',';
  const screen = render(
    html`<obc-keyboard-numeric
      .value=${props.value ?? ''}
      .decimalSeparator=${decimalSeparator}
      .placeholder=${props.placeholder}
      ?hasCalculation=${props.hasCalculation ?? false}
      ?has2Symbols=${props.has2Symbols ?? false}
      ?hasTitleBar=${props.hasTitleBar ?? false}
      .autofocus=${props.autofocus ?? false}
      @value-change=${(e: ObcKeyboardNumericValueEvent) =>
        changes.push(e.detail)}
      @done-click=${(e: ObcKeyboardNumericValueEvent) => dones.push(e.detail)}
    ></obc-keyboard-numeric>`
  );
  const el = screen.container.querySelector(
    'obc-keyboard-numeric'
  ) as ObcKeyboardNumeric;
  await settle(el);
  return {el, changes, dones};
}

function field(el: ObcKeyboardNumeric): ObcNumberInputField {
  return el.shadowRoot!.querySelector('obc-number-input-field')!;
}

function input(el: ObcKeyboardNumeric): HTMLInputElement {
  return field(el).shadowRoot!.querySelector('input')!;
}

async function settle(el: ObcKeyboardNumeric) {
  await el.updateComplete;
  await field(el).updateComplete;
}

const OPERATOR_NAMES: Record<string, string> = {
  '+': 'Plus',
  '=': 'Equals',
};

/** Clicks the keys whose labels are given, in order, as a pointer would. */
async function tap(el: ObcKeyboardNumeric, ...labels: string[]) {
  for (const label of labels) {
    const target =
      label in OPERATOR_NAMES
        ? el.shadowRoot!.querySelector(
            `obc-icon-button[aria-label="${OPERATOR_NAMES[label]}"]`
          )
        : Array.from(el.shadowRoot!.querySelectorAll('obc-button')).find(
            (button) => button.textContent?.trim() === label
          );
    if (!target) throw new Error(`No key labelled ${label}`);
    await userEvent.click(target as HTMLElement);
    await settle(el);
  }
}

function last<T>(items: T[]): T | undefined {
  return items[items.length - 1];
}

function decimalKey(el: ObcKeyboardNumeric): string {
  const keys = el.shadowRoot!.querySelectorAll('.key-button');
  return keys[keys.length - 1].textContent!.trim();
}

describe('obc-keyboard-numeric', () => {
  it('shows the keys as typed', async () => {
    const {el} = await setup();
    await tap(el, '0', '0', '4', '2');
    expect(input(el).value).toBe('0042');

    await tap(el, 'CLEAR');
    const steps: string[] = [];
    for (const label of ['1', ',', '5', '0']) {
      await tap(el, label);
      steps.push(input(el).value);
    }
    expect(steps).toEqual(['1', '1,', '1,5', '1,50']);

    await tap(el, 'CLEAR', '1', '3', '2', '0', '3', '9', '3', '0');
    expect(input(el).value).toBe('13203930');
  });

  it('keeps the typed text across focus and blur', async () => {
    const {el} = await setup();
    await tap(el, '1', ',', '5');
    input(el).focus();
    await settle(el);
    expect(input(el).value).toBe('1,5');

    input(el).blur();
    await settle(el);
    expect(input(el).value).toBe('1,5');
  });

  it('appends keys to typed text and empties on CLEAR', async () => {
    const {el} = await setup();
    input(el).focus();
    await userEvent.keyboard('12');
    await settle(el);
    await tap(el, '3');
    expect(input(el).value).toBe('123');

    await tap(el, 'CLEAR');
    expect(input(el).value).toBe('');
  });

  it('shows a value given with the other separator as is', async () => {
    const {el, changes, dones} = await setup({value: '85.5'});
    expect(input(el).value).toBe('85.5');

    await tap(el, ',');
    expect(input(el).value).toBe('85.5');
    expect(changes).toEqual([]);

    await tap(el, 'DONE');
    expect(last(dones)).toEqual({value: '85.5', numericValue: 85.5});
  });

  it('reports numericValue', async () => {
    const {el, changes, dones} = await setup();
    await tap(el, '1', '2', ',', '5');
    expect(last(changes)).toEqual({value: '12,5', numericValue: 12.5});
    await tap(el, 'DONE');
    expect(last(dones)).toEqual({value: '12,5', numericValue: 12.5});

    await tap(el, 'CLEAR');
    expect(last(changes)).toEqual({value: '', numericValue: NaN});
    await tap(el, '–', '3');
    expect(last(changes)).toEqual({value: '-3', numericValue: -3});

    await tap(el, 'CLEAR');
    el.hasCalculation = true;
    await settle(el);
    await tap(el, '1', '2', '+', '3');
    expect(last(changes)).toEqual({value: '12+3', numericValue: NaN});
    await tap(el, 'DONE');
    expect(last(dones)).toEqual({value: '15', numericValue: 15});
  });

  it('keeps a plain number as typed on DONE', async () => {
    const {el, dones} = await setup();
    await tap(el, '0', '0', '4', '2', 'DONE');
    expect(last(dones)).toEqual({value: '0042', numericValue: 42});
    expect(input(el).value).toBe('0042');
  });

  it('types a minus that Number() reads', async () => {
    const {el, dones} = await setup({decimalSeparator: '.'});
    await tap(el, '–', '3', '.', '5', 'DONE');
    expect(last(dones)).toEqual({value: '-3.5', numericValue: -3.5});
    expect(Number(last(dones)!.value)).toBe(-3.5);
    expect(input(el).value).toBe('-3.5');
  });

  it('reads leading zeros in an expression as decimal', async () => {
    const {el, dones} = await setup({hasCalculation: true});
    await tap(el, '0', '1', '0', '+', '1', 'DONE');
    expect(last(dones)).toEqual({value: '11', numericValue: 11});
  });

  it('calculates a value in parentheses on DONE', async () => {
    const {el, dones} = await setup({value: '(42)'});
    await tap(el, 'DONE');
    expect(last(dones)).toEqual({value: '42', numericValue: 42});
  });

  it('calculates a negated value in parentheses on DONE', async () => {
    const {el, dones} = await setup({value: '–(3)'});
    await tap(el, 'DONE');
    expect(last(dones)).toEqual({value: '-3', numericValue: -3});
  });

  it('types the decimal separator it is given', async () => {
    const {el} = await setup({decimalSeparator: '.', hasCalculation: true});
    expect(decimalKey(el)).toBe('.');
    expect(input(el).placeholder).toBe('00.0');
    await tap(el, '1', '.', '5');
    expect(input(el).value).toBe('1.5');
    await tap(el, '+', '1', '=');
    expect(input(el).value).toBe('2.5');

    el.decimalSeparator = ',';
    await settle(el);
    expect(decimalKey(el)).toBe(',');
    expect(input(el).placeholder).toBe('00,0');

    el.decimalSeparator = 'x';
    await settle(el);
    expect(decimalKey(el)).toBe('.');
  });

  describe('browser locale', () => {
    /** Gives the browser a locale with these separators. */
    function stubLocale(decimal: string, group: string) {
      vi.spyOn(Intl.NumberFormat.prototype, 'formatToParts').mockReturnValue([
        {type: 'integer', value: '12'},
        {type: 'group', value: group},
        {type: 'integer', value: '345'},
        {type: 'decimal', value: decimal},
        {type: 'fraction', value: '6'},
      ]);
    }

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('follows the browser locale when unset', async () => {
      stubLocale(',', '.');
      const {el} = await setup({decimalSeparator: undefined});
      expect(decimalKey(el)).toBe(',');
      expect(input(el).placeholder).toBe('00,0');
    });

    it('types a point when the locale uses neither', async () => {
      stubLocale('\u066b', '\u066c');
      const {el} = await setup({decimalSeparator: undefined});
      expect(decimalKey(el)).toBe('.');
      expect(input(el).placeholder).toBe('00.0');
    });

    it('treats an empty decimalSeparator as unset', async () => {
      stubLocale(',', '.');
      const {el} = await setup({decimalSeparator: ''});
      expect(decimalKey(el)).toBe(',');
    });
  });

  it('shows the placeholder it is given', async () => {
    const {el} = await setup({placeholder: '0'});
    expect(input(el).placeholder).toBe('0');

    el.placeholder = '';
    await settle(el);
    expect(input(el).placeholder).toBe('');
  });
});

describe('obc-keyboard-numeric caret', () => {
  function select(el: ObcKeyboardNumeric, start: number, end = start) {
    input(el).focus();
    input(el).setSelectionRange(start, end);
  }

  function selection(el: ObcKeyboardNumeric): [number | null, number | null] {
    return [input(el).selectionStart, input(el).selectionEnd];
  }

  it('types a key at the caret', async () => {
    const {el, changes} = await setup({value: '1234'});
    select(el, 2);
    await tap(el, '9');
    expect(last(changes)?.value).toBe('12934');
    expect(input(el).value).toBe('12934');
    expect(selection(el)).toEqual([3, 3]);
  });

  it('types over the selection', async () => {
    const {el, changes} = await setup({value: '1234'});
    select(el, 1, 3);
    await tap(el, '9');
    expect(last(changes)?.value).toBe('194');
    expect(selection(el)).toEqual([2, 2]);
  });

  it('types a calculation key at the caret', async () => {
    const {el, changes} = await setup({value: '1234', hasCalculation: true});
    select(el, 2);
    await tap(el, '+');
    expect(last(changes)?.value).toBe('12+34');
    expect(selection(el)).toEqual([3, 3]);
  });

  it('removes the character before the caret on DEL', async () => {
    const {el, changes} = await setup({value: '1234'});
    select(el, 2);
    await tap(el, 'DEL');
    expect(last(changes)?.value).toBe('134');
    expect(selection(el)).toEqual([1, 1]);
  });

  it('removes the selection on DEL', async () => {
    const {el, changes} = await setup({value: '1234'});
    select(el, 1, 3);
    await tap(el, 'DEL');
    expect(last(changes)?.value).toBe('14');
    expect(selection(el)).toEqual([1, 1]);
  });

  it('removes nothing on DEL at the start', async () => {
    const {el, changes} = await setup({value: '1234'});
    select(el, 0);
    await tap(el, 'DEL');
    expect(changes).toEqual([]);
    expect(input(el).value).toBe('1234');
  });

  it('holds a number to one separator wherever the caret is', async () => {
    const {el, changes} = await setup({value: '15,5+25'});
    select(el, 1);
    await tap(el, ',');
    expect(changes).toEqual([]);

    select(el, 6);
    await tap(el, ',');
    expect(last(changes)?.value).toBe('15,5+2,5');
  });

  it('types the minus sign only where a number starts', async () => {
    const {el, changes} = await setup({value: '15'});
    select(el, 1);
    await tap(el, '–');
    expect(changes).toEqual([]);

    select(el, 0);
    await tap(el, '–');
    expect(last(changes)?.value).toBe('-15');

    select(el, 0);
    await tap(el, '–');
    expect(input(el).value).toBe('-15');
  });

  it('checks validationPattern against the text the key would leave', async () => {
    const {el, changes} = await setup({value: '12'});
    el.validationPattern = '^[0-9]{0,3}$';
    await settle(el);
    select(el, 1);
    await tap(el, '9');
    expect(last(changes)?.value).toBe('192');

    select(el, 1);
    await tap(el, '9');
    expect(input(el).value).toBe('192');
  });

  it('falls back to the key rules when validationPattern is not a pattern', async () => {
    const {el, changes} = await setup();
    el.validationPattern = '[';
    await settle(el);
    await tap(el, '1', ',', ',');
    expect(last(changes)?.value).toBe('1,');
  });

  it('appends when the field does not have focus', async () => {
    const {el, changes} = await setup({value: '1234'});
    select(el, 2);
    input(el).blur();
    await tap(el, '9');
    expect(last(changes)?.value).toBe('12349');
  });
});

describe('obc-keyboard-numeric focus', () => {
  it('focuses its field when added with autofocus', async () => {
    const {el} = await setup({autofocus: true});
    await new Promise(requestAnimationFrame);
    expect(deepActiveElement()).toBe(input(el));
  });

  it('does not take focus without autofocus', async () => {
    const {el} = await setup();
    await new Promise(requestAnimationFrame);
    expect(deepActiveElement()).not.toBe(input(el));
  });

  it('focus() focuses the field', async () => {
    const {el} = await setup();
    el.focus();
    expect(deepActiveElement()).toBe(input(el));
  });

  it('asks for no OS keyboard', async () => {
    const {el} = await setup();
    expect(input(el).getAttribute('inputmode')).toBe('none');
  });

  it('keeps focus in the field when a key is tapped', async () => {
    const {el} = await setup({hasCalculation: true, has2Symbols: true});
    input(el).focus();
    await tap(el, '7');
    expect(deepActiveElement()).toBe(input(el));
    expect(input(el).value).toBe('7');

    for (const label of ['+', 'DEL', 'CLEAR', '#+=', '123', 'DONE']) {
      await tap(el, label);
      expect(deepActiveElement(), label).toBe(input(el));
    }
  });
});

describe('obc-keyboard-numeric labels', () => {
  it('names the field after its label', async () => {
    const {el} = await setup();
    el.label = 'Option code';
    await settle(el);
    expect(input(el).getAttribute('aria-label')).toBe('Option code');
  });

  it('names the close button Close unless closeLabel is set', async () => {
    const {el} = await setup({hasTitleBar: true});
    const close = () =>
      el.shadowRoot!.querySelector('.top-bar obc-icon-button')!;
    expect(el.closeLabel).toBe('');
    expect(close().getAttribute('aria-label')).toBe('Close');

    el.closeLabel = 'Lukk';
    await settle(el);
    expect(close().getAttribute('aria-label')).toBe('Lukk');

    el.closeLabel = '';
    await settle(el);
    expect(close().getAttribute('aria-label')).toBe('Close');
  });
});
