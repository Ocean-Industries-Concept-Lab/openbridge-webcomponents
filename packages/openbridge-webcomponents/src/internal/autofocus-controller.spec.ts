import {afterEach, describe, expect, it} from 'vitest';
import {LitElement, html} from 'lit';
import {AutofocusController} from './autofocus-controller.js';
import {deepActiveElement} from './_test-utils.js';

type AutofocusHost = LitElement & {autofocus: boolean};

// Registered on first use rather than at module scope: the wrapper
// generators read every module-level element definition, specs included.
function autofocusHost(): AutofocusHost {
  const tag = 'test-autofocus-host';
  if (!customElements.get(tag)) {
    customElements.define(
      tag,
      class extends LitElement {
        static override properties = {autofocus: {type: Boolean}};
        override autofocus = false;
        protected readonly autofocusController = new AutofocusController(this);

        override focus(options?: FocusOptions) {
          this.shadowRoot?.querySelector('input')?.focus(options);
        }

        override render() {
          return html`<input />`;
        }
      }
    );
  }
  return document.createElement(tag) as AutofocusHost;
}

function innerInput(host: AutofocusHost) {
  return host.shadowRoot!.querySelector('input');
}

async function settle(host: AutofocusHost) {
  await host.updateComplete;
  await new Promise(requestAnimationFrame);
}

describe('AutofocusController', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('focuses a host added with autofocus', async () => {
    const host = autofocusHost();
    host.autofocus = true;
    document.body.append(host);
    await settle(host);
    expect(deepActiveElement()).toBe(innerInput(host));
  });

  it('leaves a host without autofocus alone', async () => {
    const host = autofocusHost();
    document.body.append(host);
    await settle(host);
    expect(deepActiveElement()).not.toBe(innerInput(host));
  });

  it('focuses again when the host is added back', async () => {
    const host = autofocusHost();
    host.autofocus = true;
    document.body.append(host);
    await settle(host);
    host.remove();
    (deepActiveElement() as HTMLElement | null)?.blur();
    expect(deepActiveElement()).not.toBe(innerInput(host));

    document.body.append(host);
    await settle(host);
    expect(deepActiveElement()).toBe(innerInput(host));
  });

  it('reads autofocus set after insertion but before the first update', async () => {
    const host = autofocusHost();
    document.body.append(host);
    host.autofocus = true;
    await settle(host);
    expect(deepActiveElement()).toBe(innerInput(host));
  });

  it('does nothing for a host removed before its first update', async () => {
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    const host = autofocusHost();
    host.autofocus = true;
    document.body.append(host);
    host.remove();
    await settle(host);
    expect(deepActiveElement()).toBe(outside);
  });
});
