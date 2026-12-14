import {describe, expect, it} from 'vitest';
import {render} from 'vitest-browser-lit';
import {html} from 'lit';
import '../../main.css';
import './top-bar.js';
import type {ObcTopBar} from './top-bar.js';
import {containsDeep, tabStops} from '../../internal/_test-utils.js';

/**
 * The actions are consumer content, so the bar only has to place them: right
 * after the user button, ahead of the apps button and the clock, in every
 * mode, where every variant of the Figma top bar puts its custom slot.
 */
async function setup(attrs: {settings?: boolean; inactive?: boolean} = {}) {
  // The spec viewport is 414 px wide, under the 500 px at which the user
  // button gives way to the more button by default.
  const screen = render(
    html`<obc-top-bar
      appTitle="App"
      pageName="Page"
      showUserButton
      showAppsButton
      showClock
      .userButtonBreakpointPx=${0}
      ?settings=${attrs.settings ?? false}
      ?inactive=${attrs.inactive ?? false}
    >
      <button slot="diagnostics" id="diagnostics">diagnostics</button>
      <button slot="actions" id="action">action</button>
    </obc-top-bar>`
  );
  const el = screen.container.querySelector('obc-top-bar') as ObcTopBar;
  await el.updateComplete;
  const slot = el.shadowRoot!.querySelector<HTMLSlotElement>(
    'slot[name="actions"]'
  );
  return {el, slot};
}

function precedes(a: Node, b: Node): boolean {
  return Boolean(
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
  );
}

describe('obc-top-bar actions slot', () => {
  it('sits right after the user button, ahead of the apps button and the clock', async () => {
    const {el, slot} = await setup();
    const root = el.shadowRoot!;

    expect(slot).not.toBeNull();
    expect(slot!.assignedElements().map((e) => e.id)).toEqual(['action']);
    expect(
      slot!.previousElementSibling!.classList.contains('user-button')
    ).toBe(true);
    expect(precedes(slot!, root.querySelector('.apps-button')!)).toBe(true);
    expect(precedes(slot!, root.querySelector('slot[name="clock"]')!)).toBe(
      true
    );
  });

  it('is the tab stop after the user button', async () => {
    const {el} = await setup();
    const userButton = el.shadowRoot!.querySelector('.user-button')!;
    (document.getElementById('diagnostics') as HTMLElement).focus();

    const stops = await tabStops(2);

    expect(containsDeep(userButton, stops[0])).toBe(true);
    expect(stops[1]?.id).toBe('action');
  });

  it('is rendered in settings and inactive modes', async () => {
    expect((await setup({settings: true})).slot).not.toBeNull();
    expect((await setup({inactive: true})).slot).not.toBeNull();
  });

  it('keeps its width in a squeeze, where the texts give way first', async () => {
    // min-width: 0 so that nothing but the bar's own rule holds the width
    const screen = render(
      html`<div style="width: 240px">
        <obc-top-bar
          appTitle="A long application title"
          pageName="A long page name"
          showUserButton
          .userButtonBreakpointPx=${0}
        >
          <div
            slot="actions"
            id="wide"
            style="width: 120px; min-width: 0"
          ></div>
        </obc-top-bar>
      </div>`
    );
    await (screen.container.querySelector('obc-top-bar') as ObcTopBar)
      .updateComplete;

    expect(document.getElementById('wide')!.getBoundingClientRect().width).toBe(
      120
    );
  });
});
