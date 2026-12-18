import {describe, expect, it} from 'vitest';
import {render} from 'vitest-browser-lit';
import {html} from 'lit';
import '../../main.css';
import './alert-list.js';
import type {ObcAlertList} from './alert-list.js';
import '../../components/alert-menu-item/alert-menu-item.js';
import '../../icons/icon-unacknowledged.js';

async function renderList(template: unknown) {
  const screen = render(template);
  const el = screen.container.querySelector('obc-alert-list') as ObcAlertList;
  await settle(el);
  return el;
}

/** The empty-state slots report what they show after the render that inserts them. */
async function settle(el: ObcAlertList) {
  await el.updateComplete;
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await el.updateComplete;
}

function emptyState(el: ObcAlertList) {
  const host = el.getBoundingClientRect();
  const part = (name: string) => el.shadowRoot!.querySelector(`.${name}`)!;
  const title = part('empty-title').getBoundingClientRect();
  return {
    height: host.height,
    titleOffCentre: title.top - host.top - (host.bottom - title.bottom),
    shows: (name: string) => getComputedStyle(part(name)).display !== 'none',
  };
}

describe('obc-alert-list', () => {
  it('tells its controllers when it is removed, as well as when it is added', async () => {
    const screen = render(html`<obc-alert-list></obc-alert-list>`);
    const el = screen.container.querySelector('obc-alert-list') as ObcAlertList;
    await el.updateComplete;
    const calls: string[] = [];
    el.addController({
      hostConnected: () => calls.push('connected'),
      hostDisconnected: () => calls.push('disconnected'),
    });

    el.remove();
    screen.container.append(el);
    expect(calls).toEqual(['connected', 'disconnected', 'connected']);
  });

  describe('empty state', () => {
    it.each([
      ['regular', 48],
      ['medium', 56],
      ['large', 72],
      ['xl', 96],
    ])(
      'is one %s touch target tall around a lone title, centred',
      async (sizeClass, touchTarget) => {
        const el = await renderList(html`
          <div class="obc-component-size-${sizeClass}">
            <obc-alert-list>
              <div slot="empty-title">No unacknowledged alerts</div>
            </obc-alert-list>
          </div>
        `);
        const state = emptyState(el);
        expect(state.height).toBe(touchTarget);
        expect(Math.abs(state.titleOffCentre)).toBeLessThan(1);
      }
    );

    it('is as tall as --obc-alert-list-empty-min-height asks, centred', async () => {
      const el = await renderList(html`
        <obc-alert-list style="--obc-alert-list-empty-min-height: 130px">
          <div slot="empty-title">No unacknowledged alerts</div>
        </obc-alert-list>
      `);
      const state = emptyState(el);
      expect(state.height).toBe(130);
      expect(Math.abs(state.titleOffCentre)).toBeLessThan(1);
    });

    it('fills a list that has a height of its own, centred', async () => {
      const el = await renderList(html`
        <obc-alert-list style="height: 300px">
          <div slot="empty-title">No unacknowledged alerts</div>
        </obc-alert-list>
      `);
      const state = emptyState(el);
      expect(state.height).toBe(300);
      expect(Math.abs(state.titleOffCentre)).toBeLessThan(1);
    });

    it('shows each part that has content', async () => {
      const el = await renderList(html`
        <obc-alert-list>
          <obi-unacknowledged slot="empty-icon"></obi-unacknowledged>
          <div slot="empty-title">No unacknowledged alerts</div>
          <div slot="empty-description">Go to the alert list.</div>
        </obc-alert-list>
      `);
      const state = emptyState(el);
      expect(['icon', 'empty-description'].map(state.shows)).toEqual([
        true,
        true,
      ]);
    });

    it('leaves out a part whose forwarded slot carries nothing', async () => {
      const outer = document.createElement('div');
      const root = outer.attachShadow({mode: 'open'});
      root.innerHTML = `
        <obc-alert-list>
          <slot name="title" slot="empty-title">No diagnostics</slot>
          <slot name="description" slot="empty-description"></slot>
        </obc-alert-list>`;
      const screen = render(html``);
      screen.container.append(outer);
      const el = root.querySelector('obc-alert-list') as ObcAlertList;
      await settle(el);

      const state = emptyState(el);
      expect(state.shows('empty-description')).toBe(false);
      expect(Math.abs(state.titleOffCentre)).toBeLessThan(1);
    });

    it('shows a part when content arrives, and leaves it out again when it goes', async () => {
      const el = await renderList(html`
        <obc-alert-list>
          <div slot="empty-title">No unacknowledged alerts</div>
        </obc-alert-list>
      `);
      expect(emptyState(el).shows('icon')).toBe(false);

      const icon = document.createElement('obi-unacknowledged');
      icon.slot = 'empty-icon';
      el.append(icon);
      await settle(el);
      expect(emptyState(el).shows('icon')).toBe(true);

      icon.remove();
      await settle(el);
      expect(emptyState(el).shows('icon')).toBe(false);
    });

    it('leaves out a part that lost its content while items were listed', async () => {
      const el = await renderList(html`
        <obc-alert-list>
          <obi-unacknowledged slot="empty-icon"></obi-unacknowledged>
          <div slot="empty-title">No unacknowledged alerts</div>
        </obc-alert-list>
      `);
      const item = document.createElement('obc-alert-menu-item');
      el.append(item);
      await settle(el);

      el.querySelector('[slot="empty-icon"]')!.remove();
      item.remove();
      await settle(el);
      expect(emptyState(el).shows('icon')).toBe(false);
    });
  });
});
