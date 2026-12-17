import {afterEach, describe, expect, it, vi} from 'vitest';
import {render} from 'vitest-browser-lit';
import {userEvent} from 'vitest/browser';
import {html, type TemplateResult} from 'lit';
import '../../main.css';
import './alert-button-experimental.js';
import {
  AlertPaletteColor,
  ObcAlertButtonExperimental,
  ObcAlertButtonType,
} from './alert-button-experimental.js';
import {FlashingSpeed} from '../../types.js';
import {deepActiveElement} from '../../internal/_test-utils.js';

async function setup(
  template: TemplateResult = html`<obc-alert-button-experimental
    .nAlerts=${3}
    .color=${AlertPaletteColor.Alarm}
    .flashingSpeed=${FlashingSpeed.Fast}
    counter
  ></obc-alert-button-experimental>`
) {
  const screen = render(template);
  const el = screen.container.querySelector(
    'obc-alert-button-experimental'
  ) as ObcAlertButtonExperimental;
  await el.updateComplete;
  return el;
}

function bellButtonOf(el: ObcAlertButtonExperimental): HTMLButtonElement {
  return el.shadowRoot!.querySelector('button.alert-button')!;
}

function silenceButtonOf(
  el: ObcAlertButtonExperimental
): HTMLButtonElement | null {
  return el.shadowRoot!.querySelector('button.silence-button');
}

function computedBackgroundOf(cssColor: string): string {
  const probe = document.createElement('div');
  probe.style.backgroundColor = cssColor;
  document.body.append(probe);
  const computed = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return computed;
}

describe('obc-alert-button-experimental', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fills the enhanced bell in its colour', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .color=${AlertPaletteColor.Warning}
        .type=${ObcAlertButtonType.Enhanced}
      ></obc-alert-button-experimental>`
    );
    const visibleWrapper = bellButtonOf(el).querySelector('.visible-wrapper')!;

    expect(getComputedStyle(visibleWrapper).backgroundColor).toBe(
      computedBackgroundOf('var(--warning-enabled-background-color)')
    );
  });

  it('draws an enhanced bell without alerts as a normal one, also with a colour', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${0}
        .color=${AlertPaletteColor.Alarm}
        .type=${ObcAlertButtonType.Enhanced}
      ></obc-alert-button-experimental>`
    );
    const visibleWrapper = bellButtonOf(el).querySelector('.visible-wrapper')!;

    expect(bellButtonOf(el).classList.contains('color-none')).toBe(true);
    expect(getComputedStyle(visibleWrapper).backgroundColor).toBe(
      computedBackgroundOf('var(--normal-enabled-background-color)')
    );
  });

  it('draws an enhanced bell without a colour as a normal one, in caution', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .type=${ObcAlertButtonType.Enhanced}
      ></obc-alert-button-experimental>`
    );

    expect(
      el.shadowRoot!.querySelector('obi-alerts-caution-twotone')
    ).not.toBeNull();
    expect(el.shadowRoot!.querySelector('obi-alerts-active')).toBeNull();
  });

  it('draws the two-tone bell of its colour', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .color=${AlertPaletteColor.Critical}
      ></obc-alert-button-experimental>`
    );

    expect(
      el.shadowRoot!.querySelector('obi-alerts-critical-twotone')
    ).not.toBeNull();
  });

  it('draws the idle bell and no count without alerts', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${0}
        .color=${AlertPaletteColor.Alarm}
        counter
      ></obc-alert-button-experimental>`
    );

    expect(el.shadowRoot!.querySelector('obi-alerts')).not.toBeNull();
    expect(el.shadowRoot!.querySelector('.count')).toBeNull();
  });

  it('flashes at the tempo it is given, and is steady at fixed', async () => {
    const el = await setup();
    expect(el.resolvedFlashingSpeed).toBe(FlashingSpeed.Fast);
    expect(el.getAnimations()).toHaveLength(1);

    el.flashingSpeed = FlashingSpeed.Fixed;
    await el.updateComplete;

    expect(el.resolvedFlashingSpeed).toBe(FlashingSpeed.Fixed);
    expect(el.getAnimations()).toHaveLength(0);
  });

  it('takes no tempo from the colour, and never flashes without one', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .color=${AlertPaletteColor.Alarm}
      ></obc-alert-button-experimental>`
    );
    expect(el.resolvedFlashingSpeed).toBe(FlashingSpeed.Fixed);

    el.color = undefined;
    el.flashingSpeed = FlashingSpeed.Fast;
    await el.updateComplete;

    expect(el.resolvedFlashingSpeed).toBe(FlashingSpeed.Fixed);
  });

  it('names the bell without a severity word', async () => {
    const el = await setup();

    expect(bellButtonOf(el).getAttribute('aria-label')).toBe('Alerts, 3');
    expect(el.shadowRoot!.querySelector('.announcement')!.textContent).toBe(
      'Alerts, 3'
    );
  });

  it('turns flat below the breakpoint and then hides the silence button', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .color=${AlertPaletteColor.Alarm}
        .flatMaxBreakpointPx=${window.innerWidth + 1}
        showSilenceButton
      ></obc-alert-button-experimental>`
    );

    expect(bellButtonOf(el).classList.contains('type-flat')).toBe(true);
    expect(silenceButtonOf(el)).toBeNull();
  });

  it('joins the bell to the silence button', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        showSilenceButton
      ></obc-alert-button-experimental>`
    );
    expect(
      bellButtonOf(el).classList.contains('joined-to-silence-button')
    ).toBe(true);
    expect(silenceButtonOf(el)!.getAttribute('aria-label')).toBe('Silence');

    el.showSilenceButton = false;
    await el.updateComplete;

    expect(
      bellButtonOf(el).classList.contains('joined-to-silence-button')
    ).toBe(false);
  });

  it('fires click-alert and click-silence, and keeps the native click inside', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        showSilenceButton
      ></obc-alert-button-experimental>`
    );
    const fired: string[] = [];
    el.addEventListener('click', () => fired.push('click'));
    el.addEventListener('click-alert', () => fired.push('click-alert'));
    el.addEventListener('click-silence', () => fired.push('click-silence'));

    bellButtonOf(el).click();
    silenceButtonOf(el)!.click();

    expect(fired).toEqual(['click-alert', 'click-silence']);
  });

  it('is two tab stops with the silence button, activated by Enter and Space', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        showSilenceButton
      ></obc-alert-button-experimental>`
    );
    const fired: string[] = [];
    el.addEventListener('click-alert', () => fired.push('click-alert'));
    el.addEventListener('click-silence', () => fired.push('click-silence'));

    await userEvent.tab();
    expect(deepActiveElement()).toBe(bellButtonOf(el));
    await userEvent.keyboard('{Enter}');
    await userEvent.tab();
    expect(deepActiveElement()).toBe(silenceButtonOf(el));
    await userEvent.keyboard(' ');

    expect(fired).toEqual(['click-alert', 'click-silence']);
  });

  it('forwards aria-label and aria-expanded to the bell, absent until set', async () => {
    const el = await setup();
    const button = bellButtonOf(el);
    expect(button.getAttribute('aria-label')).toBe('Alerts, 3');
    expect(button.hasAttribute('aria-expanded')).toBe(false);

    el.setAttribute('aria-label', 'Bridge alerts');
    el.setAttribute('aria-expanded', 'true');
    await el.updateComplete;

    expect(button.getAttribute('aria-label')).toBe('Bridge alerts');
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('still announces a change of count under an aria-label', async () => {
    const el = await setup();
    el.setAttribute('aria-label', 'Bridge alerts');
    el.nAlerts = 4;
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector('.announcement')!.textContent).toBe(
      'Alerts, 4'
    );
  });

  it('reads the window width again when it is connected', async () => {
    const el = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .flatMaxBreakpointPx=${window.innerWidth}
      ></obc-alert-button-experimental>`
    );
    expect(bellButtonOf(el).classList.contains('type-normal')).toBe(true);
    const parent = el.parentElement!;
    el.remove();

    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(
      el.flatMaxBreakpointPx - 1
    );
    parent.append(el);
    await el.updateComplete;

    expect(bellButtonOf(el).classList.contains('type-flat')).toBe(true);
  });
});
