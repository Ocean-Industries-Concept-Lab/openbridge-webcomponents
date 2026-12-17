import {describe, expect, it} from 'vitest';
import {render} from 'vitest-browser-lit';
import {html} from 'lit';
import '../../main.css';
import './alert-counter-item-experimental.js';
import '../../icons/icon-timer-2.js';
import {
  AlertPaletteColor,
  ObcAlertCounterGlyph,
  ObcAlertCounterItemExperimental,
  type ObcAlertCounterEntry,
} from './alert-counter-item-experimental.js';
import type {ObcBadge} from '../badge/badge.js';

async function setup(entries: ObcAlertCounterEntry[]) {
  const screen = render(
    html`<obc-alert-counter-item-experimental
      .entries=${entries}
    ></obc-alert-counter-item-experimental>`
  );
  const el = screen.container.querySelector(
    'obc-alert-counter-item-experimental'
  ) as ObcAlertCounterItemExperimental;
  await el.updateComplete;
  return el;
}

function badgesOf(el: ObcAlertCounterItemExperimental): ObcBadge[] {
  return [...el.shadowRoot!.querySelectorAll<ObcBadge>('obc-badge')];
}

function computedColorOf(cssColor: string): string {
  const probe = document.createElement('div');
  probe.style.color = cssColor;
  document.body.append(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  return computed;
}

function spacesBetweenNeighbouringBadges(
  el: ObcAlertCounterItemExperimental
): number[] {
  const boxes = badgesOf(el).map((badge) => badge.getBoundingClientRect());
  return boxes
    .slice(1)
    .map((box, index) => Math.round(box.left - boxes[index].right));
}

describe('obc-alert-counter-item-experimental', () => {
  it('spaces the filled badges apart and sets the flat ones edge to edge', async () => {
    const el = await setup([
      {
        count: 2,
        label: 'Alarm',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Alarm,
      },
      {
        count: 4,
        label: 'Warning',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Warning,
      },
      {
        count: 5,
        label: 'Shelved',
        glyph: html`<obi-timer-2></obi-timer-2>`,
      },
      {
        count: 6,
        label: 'Caution',
        glyph: ObcAlertCounterGlyph.Square,
        color: AlertPaletteColor.Caution,
      },
    ]);

    expect(spacesBetweenNeighbouringBadges(el)).toEqual([4, 4, 0]);
  });

  it('shows the entries in the order given, counts of 0 included', async () => {
    const el = await setup([
      {
        count: 0,
        label: 'Caution',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Caution,
      },
      {
        count: 2,
        label: 'Alarm',
        glyph: ObcAlertCounterGlyph.Badge,
        color: AlertPaletteColor.Alarm,
      },
    ]);

    expect(badgesOf(el).map((badge) => [badge.type, badge.number])).toEqual([
      ['caution', 0],
      ['alarm', 2],
    ]);
  });

  it('fills a badge in the colour of each palette colour, neutral without one', async () => {
    const colors = [...Object.values(AlertPaletteColor), undefined];
    const el = await setup(
      colors.map((color) => ({
        count: 1,
        label: 'Any',
        glyph: ObcAlertCounterGlyph.Badge,
        color,
      }))
    );

    expect(badgesOf(el).map((badge) => [badge.type, badge.variant])).toEqual([
      ['alarm', 'default'],
      ['warning', 'default'],
      ['caution', 'default'],
      ['level-critical', 'default'],
      ['level-diagnostic', 'default'],
      ['regular', 'default'],
    ]);
  });

  it('draws a shape in the entry colour beside the count, whatever the shape', async () => {
    const el = await setup([
      {
        count: 4,
        label: 'High',
        glyph: ObcAlertCounterGlyph.Triangle,
        color: AlertPaletteColor.Warning,
      },
    ]);
    const [badge] = badgesOf(el);
    const triangle = el.shadowRoot!.querySelector('.shape-triangle path')!;

    expect([badge.type, badge.variant, badge.showIcon, badge.number]).toEqual([
      'regular',
      'flat',
      true,
      4,
    ]);
    expect(getComputedStyle(triangle).fill).toBe(
      computedColorOf('var(--alert-warning-color)')
    );
  });

  it('draws a template glyph as it is', async () => {
    const el = await setup([
      {count: 5, label: 'Shelved', glyph: html`<obi-timer-2></obi-timer-2>`},
    ]);

    expect(
      el.shadowRoot!.querySelector('[slot="badge-icon"] > obi-timer-2')
    ).not.toBeNull();
  });

  it('is announced as one image labelled with the counts', async () => {
    const el = await setup([
      {
        count: 2,
        label: 'Critical',
        glyph: ObcAlertCounterGlyph.Hexagon,
        color: AlertPaletteColor.Critical,
      },
      {count: 0, label: 'Shelved', glyph: html`<obi-timer-2></obi-timer-2>`},
    ]);
    const row = el.shadowRoot!.querySelector('.row')!;

    expect(row.getAttribute('role')).toBe('img');
    expect(row.getAttribute('aria-label')).toBe('2 Critical, 0 Shelved');
  });

  it('renders nothing without entries', async () => {
    const el = await setup([]);

    expect(el.shadowRoot!.querySelector('.row')).toBeNull();
  });
});
