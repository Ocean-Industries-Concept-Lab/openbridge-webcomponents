import {describe, it, expect, afterEach} from 'vitest';
import {userEvent} from '@vitest/browser/context';
import './keyboard-full.js';
import {ObcKeyboardFull} from './keyboard-full.js';
import {deepActiveElement} from '../../internal/_test-utils.js';

describe('obc-keyboard-full', () => {
  const mounted: ObcKeyboardFull[] = [];

  afterEach(() => {
    while (mounted.length) {
      mounted.pop()!.remove();
    }
  });

  async function createKeyboard(
    props: Partial<
      Pick<
        ObcKeyboardFull,
        'showNumberRow' | 'value' | 'autofocus' | 'showTopBar'
      >
    > = {}
  ): Promise<ObcKeyboardFull> {
    const el = document.createElement('obc-keyboard-full');
    Object.assign(el, props);
    document.body.appendChild(el);
    mounted.push(el);
    await el.updateComplete;
    return el;
  }

  function keysInRow(el: ObcKeyboardFull, rowClass: string): HTMLElement[] {
    const row = el.shadowRoot!.querySelector(`.${rowClass}`);
    if (!row) throw new Error(`Row .${rowClass} not found`);
    return Array.from(row.querySelectorAll('obc-button'));
  }

  function letterKeys(el: ObcKeyboardFull): HTMLElement[] {
    return ['row-1', 'row-2', 'row-3'].flatMap((row) => keysInRow(el, row));
  }

  async function toggleCaps(el: ObcKeyboardFull): Promise<void> {
    const caps = el.shadowRoot!.querySelector(
      '.caps-button'
    ) as HTMLElement | null;
    if (!caps) throw new Error('CAPS button not found');
    caps.click();
    await el.updateComplete;
  }

  async function pressKey(el: ObcKeyboardFull, key: HTMLElement) {
    key.click();
    await el.updateComplete;
  }

  function fieldInput(el: ObcKeyboardFull): HTMLInputElement {
    const field = el.shadowRoot!.querySelector('obc-text-input-field')!;
    return field.shadowRoot!.querySelector('input')!;
  }

  describe('CAPS', () => {
    it('inserts lowercase while CAPS is off', async () => {
      const el = await createKeyboard();
      await pressKey(el, letterKeys(el)[0]);

      expect(el.value).toBe('q');
    });

    it('inserts uppercase while CAPS is on', async () => {
      const el = await createKeyboard();
      await toggleCaps(el);
      await pressKey(el, letterKeys(el)[0]);

      expect(el.value).toBe('Q');
    });

    // Regression: issue #1113 — CAPS was ignored whenever the number row was
    // shown, so keys rendered uppercase but inserted lowercase.
    it('inserts uppercase while CAPS is on and the number row is shown', async () => {
      const el = await createKeyboard({showNumberRow: true});
      await toggleCaps(el);
      await pressKey(el, letterKeys(el)[0]);

      expect(el.value).toBe('Q');
    });

    it('inserts lowercase while CAPS is off and the number row is shown', async () => {
      const el = await createKeyboard({showNumberRow: true});
      await pressKey(el, letterKeys(el)[0]);

      expect(el.value).toBe('q');
    });

    it.each([
      {showNumberRow: false, caps: false},
      {showNumberRow: false, caps: true},
      {showNumberRow: true, caps: false},
      {showNumberRow: true, caps: true},
    ])(
      'inserts exactly the character each key renders (showNumberRow=$showNumberRow, caps=$caps)',
      async ({showNumberRow, caps}) => {
        const keyCount = letterKeys(
          await createKeyboard({showNumberRow})
        ).length;

        for (let index = 0; index < keyCount; index++) {
          const el = await createKeyboard({showNumberRow});
          if (caps) await toggleCaps(el);
          const key = letterKeys(el)[index];
          const label = key.textContent!.trim();

          await pressKey(el, key);

          expect(el.value).toBe(label);
        }
      }
    );

    it('leaves number-row keys unchanged while CAPS is on', async () => {
      const el = await createKeyboard({showNumberRow: true});
      await toggleCaps(el);
      const key = keysInRow(el, 'row-numbers')[0];

      await pressKey(el, key);

      expect(el.value).toBe('1');
    });
  });

  describe('value-change', () => {
    it('reports the inserted uppercase character', async () => {
      const el = await createKeyboard({showNumberRow: true});
      await toggleCaps(el);
      const values: string[] = [];
      el.addEventListener('value-change', (e) =>
        values.push((e as CustomEvent<{value: string}>).detail.value)
      );

      await pressKey(el, letterKeys(el)[0]);

      expect(values).toEqual(['Q']);
    });
  });

  describe('caret', () => {
    async function select(el: ObcKeyboardFull, start: number, end: number) {
      fieldInput(el).focus();
      fieldInput(el).setSelectionRange(start, end);
    }

    /** A pointer press, mousedown included, which is where a key could take focus. */
    async function tapKey(el: ObcKeyboardFull, key: HTMLElement) {
      await userEvent.click(key);
      await el.updateComplete;
    }

    it('types over the selected text', async () => {
      const el = await createKeyboard({value: 'abcd'});
      await select(el, 1, 3);
      await tapKey(el, letterKeys(el)[0]);

      expect(el.value).toBe('aqd');
      expect(deepActiveElement()).toBe(fieldInput(el));
      expect(fieldInput(el).selectionStart).toBe(2);
      expect(fieldInput(el).selectionEnd).toBe(2);
    });

    it('removes the selected text on backspace', async () => {
      const el = await createKeyboard({value: 'abcd'});
      await select(el, 1, 3);
      const backspace = el.shadowRoot!.querySelector(
        '.delete-button'
      ) as HTMLElement;
      await tapKey(el, backspace);

      expect(el.value).toBe('ad');
      expect(deepActiveElement()).toBe(fieldInput(el));
      expect(fieldInput(el).selectionStart).toBe(1);
    });
  });

  describe('focus', () => {
    it('focuses its field when added with autofocus', async () => {
      const el = await createKeyboard({autofocus: true});
      await new Promise(requestAnimationFrame);
      expect(deepActiveElement()).toBe(fieldInput(el));
    });

    it('does not take focus without autofocus', async () => {
      const el = await createKeyboard();
      await new Promise(requestAnimationFrame);
      expect(deepActiveElement()).not.toBe(fieldInput(el));
    });

    it('focus() focuses the field', async () => {
      const el = await createKeyboard();
      el.focus();
      expect(deepActiveElement()).toBe(fieldInput(el));
    });

    it('asks for no OS keyboard', async () => {
      const el = await createKeyboard();
      expect(fieldInput(el).getAttribute('inputmode')).toBe('none');
    });
  });

  describe('labels', () => {
    it('names the field after its parameter name', async () => {
      const el = await createKeyboard();
      el.parameterName = 'Station name';
      await el.updateComplete;
      const field = el.shadowRoot!.querySelector('obc-text-input-field')!;
      const input = field.shadowRoot!.querySelector('input')!;
      expect(input.getAttribute('aria-label')).toBe('Station name');
    });

    it('names the close button Close unless closeLabel is set', async () => {
      const el = await createKeyboard({showTopBar: true});
      const close = () =>
        el.shadowRoot!.querySelector('.top-bar obc-icon-button')!;
      expect(el.closeLabel).toBe('');
      expect(close().getAttribute('aria-label')).toBe('Close');

      el.closeLabel = 'Lukk';
      await el.updateComplete;
      expect(close().getAttribute('aria-label')).toBe('Lukk');

      el.closeLabel = '';
      await el.updateComplete;
      expect(close().getAttribute('aria-label')).toBe('Close');
    });
  });
});
