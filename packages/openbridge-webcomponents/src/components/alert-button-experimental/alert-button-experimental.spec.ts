import {afterEach, describe, expect, it, vi} from 'vitest';
import {render} from 'vitest-browser-lit';
import {html, type TemplateResult} from 'lit';
import './alert-button-experimental.js';
import {
  ObcAlertButtonColor,
  ObcAlertButtonExperimental,
  ObcAlertButtonType,
} from './alert-button-experimental.js';
import type {ObcAlertButtonItem} from '../alert-button-item/alert-button-item.js';
import {FlashingSpeed} from '../../types.js';

async function setup(
  template: TemplateResult = html`<obc-alert-button-experimental
    .nAlerts=${3}
    .color=${ObcAlertButtonColor.Alarm}
    .flashingSpeed=${FlashingSpeed.Fast}
    counter
  ></obc-alert-button-experimental>`
) {
  const screen = render(template);
  const el = screen.container.querySelector(
    'obc-alert-button-experimental'
  ) as ObcAlertButtonExperimental;
  await el.updateComplete;
  const item = el.shadowRoot!.querySelector(
    'obc-alert-button-item'
  ) as ObcAlertButtonItem;
  await item.updateComplete;
  return {el, item};
}

async function settle(
  el: ObcAlertButtonExperimental,
  item: ObcAlertButtonItem
) {
  await el.updateComplete;
  await item.updateComplete;
}

function innerButtonOf(item: ObcAlertButtonItem): HTMLButtonElement {
  return item.shadowRoot!.querySelector('button.alert-button')!;
}

describe('obc-alert-button-experimental', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes the colour on to its item and leaves the alert type unset', async () => {
    const {item} = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .color=${ObcAlertButtonColor.Critical}
        .type=${ObcAlertButtonType.Enhanced}
        counter
        large
      ></obc-alert-button-experimental>`
    );

    expect([
      item.color,
      item.alertType,
      item.type,
      item.nAlerts,
      item.counter,
      item.fillHeight,
    ]).toEqual([
      ObcAlertButtonColor.Critical,
      undefined,
      ObcAlertButtonType.Enhanced,
      3,
      true,
      true,
    ]);
    expect(innerButtonOf(item).classList.contains('color-critical')).toBe(true);
  });

  it('draws the two-tone bell of its colour', async () => {
    const {item} = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .color=${ObcAlertButtonColor.Critical}
      ></obc-alert-button-experimental>`
    );

    expect(
      item.shadowRoot!.querySelector('obi-alerts-critical-twotone')
    ).not.toBeNull();
  });

  it('flashes at the tempo it is given, and is steady at fixed', async () => {
    const {el, item} = await setup();
    expect(item.resolvedFlashingSpeed).toBe(FlashingSpeed.Fast);
    expect(item.getAnimations()).toHaveLength(1);

    el.flashingSpeed = FlashingSpeed.Fixed;
    await settle(el, item);

    expect(item.resolvedFlashingSpeed).toBe(FlashingSpeed.Fixed);
    expect(item.getAnimations()).toHaveLength(0);
  });

  it('takes no tempo from the colour', async () => {
    const {item} = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .color=${ObcAlertButtonColor.Alarm}
      ></obc-alert-button-experimental>`
    );

    expect(item.resolvedFlashingSpeed).toBe(FlashingSpeed.Fixed);
  });

  it('names the bell without a severity word', async () => {
    const {item} = await setup();

    expect(innerButtonOf(item).getAttribute('aria-label')).toBe('Alerts, 3');
  });

  it('turns flat below the breakpoint and then hides the silence button', async () => {
    const {item, el} = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .color=${ObcAlertButtonColor.Alarm}
        .flatMaxBreakpointPx=${window.innerWidth + 1}
        showSilenceButton
      ></obc-alert-button-experimental>`
    );

    expect(item.type).toBe(ObcAlertButtonType.Flat);
    expect(el.shadowRoot!.querySelector('.silence-button')).toBeNull();
  });

  it('joins the bell to the silence button', async () => {
    const {el, item} = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        showSilenceButton
      ></obc-alert-button-experimental>`
    );
    expect(item.hasAttribute('data-group-item-not-last')).toBe(true);
    expect(
      el
        .shadowRoot!.querySelector('.silence-button')!
        .getAttribute('aria-label')
    ).toBe('Silence');

    el.showSilenceButton = false;
    await el.updateComplete;

    expect(item.hasAttribute('data-group-item-not-last')).toBe(false);
  });

  it('fires click-alert and click-silence', async () => {
    const {el, item} = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        showSilenceButton
      ></obc-alert-button-experimental>`
    );
    const fired: string[] = [];
    el.addEventListener('click-alert', () => fired.push('click-alert'));
    el.addEventListener('click-silence', () => fired.push('click-silence'));

    innerButtonOf(item).click();
    el.shadowRoot!.querySelector<HTMLButtonElement>('.silence-button')!.click();

    expect(fired).toEqual(['click-alert', 'click-silence']);
  });

  it('forwards aria-label and aria-expanded to the bell, absent until set', async () => {
    const {el, item} = await setup();
    const button = innerButtonOf(item);
    expect(button.getAttribute('aria-label')).toBe('Alerts, 3');
    expect(button.hasAttribute('aria-expanded')).toBe(false);

    el.setAttribute('aria-label', 'Bridge alerts');
    el.setAttribute('aria-expanded', 'true');
    await settle(el, item);

    expect(button.getAttribute('aria-label')).toBe('Bridge alerts');
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('reads the window width again when it is connected', async () => {
    const {el, item} = await setup(
      html`<obc-alert-button-experimental
        .nAlerts=${3}
        .flatMaxBreakpointPx=${window.innerWidth}
      ></obc-alert-button-experimental>`
    );
    expect(item.type).toBe(ObcAlertButtonType.Normal);
    const parent = el.parentElement!;
    el.remove();

    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(
      el.flatMaxBreakpointPx - 1
    );
    parent.append(el);
    await settle(el, item);

    expect(item.type).toBe(ObcAlertButtonType.Flat);
  });
});
