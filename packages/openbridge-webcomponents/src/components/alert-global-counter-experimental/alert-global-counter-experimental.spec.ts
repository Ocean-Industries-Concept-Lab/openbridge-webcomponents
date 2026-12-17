import {afterEach, describe, expect, it, vi} from 'vitest';
import {render} from 'vitest-browser-lit';
import {userEvent} from 'vitest/browser';
import {html, type TemplateResult} from 'lit';
import '../../main.css';
import './alert-global-counter-experimental.js';
import {
  AlertPaletteColor,
  ObcAlertCounterGlyph,
  ObcAlertGlobalCounterExperimental,
  type ObcAlertCounterEntry,
} from './alert-global-counter-experimental.js';
import type {ObcAlertCounterItemExperimental} from '../alert-counter-item-experimental/alert-counter-item-experimental.js';
import {deepActiveElement} from '../../internal/_test-utils.js';

const entries: ObcAlertCounterEntry[] = [
  {
    count: 2,
    label: 'Alarm',
    glyph: ObcAlertCounterGlyph.Badge,
    color: AlertPaletteColor.Alarm,
  },
  {
    count: 0,
    label: 'Warning',
    glyph: ObcAlertCounterGlyph.Circle,
    color: AlertPaletteColor.Warning,
  },
];

async function setup(
  template: TemplateResult = html`<obc-alert-global-counter-experimental
    .entries=${entries}
    .nAlerts=${12}
    showSilenceButton
  ></obc-alert-global-counter-experimental>`
) {
  const screen = render(template);
  const el = screen.container.querySelector(
    'obc-alert-global-counter-experimental'
  ) as ObcAlertGlobalCounterExperimental;
  await el.updateComplete;
  return el;
}

function counterButtonOf(
  el: ObcAlertGlobalCounterExperimental
): HTMLButtonElement {
  return el.shadowRoot!.querySelector('button.alert-button')!;
}

function silenceButtonOf(
  el: ObcAlertGlobalCounterExperimental
): HTMLButtonElement | null {
  return el.shadowRoot!.querySelector('button.silence-button');
}

describe('obc-alert-global-counter-experimental', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('puts the counts, the bell and the total in one button', async () => {
    const el = await setup();
    const button = counterButtonOf(el);
    const counter = button.querySelector(
      'obc-alert-counter-item-experimental'
    ) as ObcAlertCounterItemExperimental;

    expect(counter.entries).toBe(entries);
    expect(button.querySelector('obi-alerts-active')).not.toBeNull();
    expect(button.querySelector('.count')!.textContent).toBe('12');
  });

  it('shows the idle bell and a total of 0 without alerts', async () => {
    const el = await setup(
      html`<obc-alert-global-counter-experimental
        .nAlerts=${0}
      ></obc-alert-global-counter-experimental>`
    );
    const button = counterButtonOf(el);

    expect(button.querySelector('obi-alerts')).not.toBeNull();
    expect(button.querySelector('.count')!.textContent).toBe('0');
  });

  it('names the button with the total and every count', async () => {
    const el = await setup();
    const name = 'Alerts, 12, 2 Alarm, 0 Warning';

    expect(counterButtonOf(el).getAttribute('aria-label')).toBe(name);
    expect(el.shadowRoot!.querySelector('.announcement')!.textContent).toBe(
      name
    );
  });

  it('forwards aria-label and aria-expanded to the counter button, absent until set', async () => {
    const el = await setup();
    const button = counterButtonOf(el);
    expect(button.hasAttribute('aria-expanded')).toBe(false);

    el.setAttribute('aria-label', 'Bridge alerts');
    el.setAttribute('aria-expanded', 'false');
    await el.updateComplete;

    expect(button.getAttribute('aria-label')).toBe('Bridge alerts');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('still announces a change of counts under an aria-label', async () => {
    const el = await setup();
    el.setAttribute('aria-label', 'Bridge alerts');
    el.nAlerts = 13;
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector('.announcement')!.textContent).toBe(
      'Alerts, 13, 2 Alarm, 0 Warning'
    );
  });

  it('joins the counter button to the silence button, and hides it below the breakpoint', async () => {
    const el = await setup();
    expect(
      counterButtonOf(el).classList.contains('joined-to-silence-button')
    ).toBe(true);
    expect(silenceButtonOf(el)!.getAttribute('aria-label')).toBe('Silence');

    el.silenceButtonMinBreakpointPx = window.innerWidth + 1;
    await el.updateComplete;

    expect(silenceButtonOf(el)).toBeNull();
    expect(
      counterButtonOf(el).classList.contains('joined-to-silence-button')
    ).toBe(false);
  });

  it('disables only the silence button', async () => {
    const el = await setup(
      html`<obc-alert-global-counter-experimental
        .nAlerts=${12}
        showSilenceButton
        silenceButtonDisabled
      ></obc-alert-global-counter-experimental>`
    );

    expect(silenceButtonOf(el)!.disabled).toBe(true);
    expect(counterButtonOf(el).disabled).toBe(false);
  });

  it('is two tab stops, activated by Enter and Space', async () => {
    const el = await setup();
    const fired: string[] = [];
    el.addEventListener('click-alert', () => fired.push('click-alert'));
    el.addEventListener('click-silence', () => fired.push('click-silence'));

    await userEvent.tab();
    expect(deepActiveElement()).toBe(counterButtonOf(el));
    await userEvent.keyboard('{Enter}');
    await userEvent.tab();
    expect(deepActiveElement()).toBe(silenceButtonOf(el));
    await userEvent.keyboard(' ');

    expect(fired).toEqual(['click-alert', 'click-silence']);
  });

  it('fires click-alert and click-silence, and keeps the native click inside', async () => {
    const el = await setup();
    const fired: string[] = [];
    el.addEventListener('click', () => fired.push('click'));
    el.addEventListener('click-alert', () => fired.push('click-alert'));
    el.addEventListener('click-silence', () => fired.push('click-silence'));

    counterButtonOf(el).click();
    silenceButtonOf(el)!.click();

    expect(fired).toEqual(['click-alert', 'click-silence']);
  });

  it('never flashes', async () => {
    const el = await setup();

    expect(el.getAnimations()).toHaveLength(0);
    expect(el.shadowRoot!.querySelector('.blink')).toBeNull();
  });
});
