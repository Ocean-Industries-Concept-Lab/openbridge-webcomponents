import {describe, expect, it} from 'vitest';
import {render} from 'vitest-browser-lit';
import {html} from 'lit';
import './attitude.js';
import type {ObcAttitude} from './attitude.js';
import type {ObcWatch} from '../watch/watch.js';
import '../../main.css';

/** One ladder rung, in SVG units; a rung is `pitchTickInterval` degrees. */
const RUNG = 64;

async function mount(props: Partial<ObcAttitude> = {}): Promise<ObcAttitude> {
  const screen = render(
    html`<div style="width: 512px; height: 512px">
      <obc-attitude></obc-attitude>
    </div>`
  );
  const el = screen.container.querySelector('obc-attitude') as ObcAttitude;
  Object.assign(el, props);
  await el.updateComplete;
  return el;
}

/** The numbers of one `name(a b)` function in a transform attribute. */
function transformOf(el: Element | null, name: string): number[] {
  const match = new RegExp(`${name}\\(([^)]*)\\)`).exec(
    el?.getAttribute('transform') ?? ''
  );
  return match
    ? match[1]
        .trim()
        .split(/[\s,]+/)
        .map(Number)
    : [];
}

function horizonOf(el: ObcAttitude): SVGGElement {
  return el.shadowRoot!.querySelector<SVGGElement>('g.horizon')!;
}

function numbers(el: ObcAttitude, selector: string, attr: string): number[] {
  return [...el.shadowRoot!.querySelectorAll(selector)]
    .map((node) => Number(node.getAttribute(attr)))
    .sort((a, b) => a - b);
}

/** Whether a ground band covers the point `dy` units below the face centre. */
function groundAt(el: ObcAttitude, dy: number): boolean {
  const [, shift] = transformOf(horizonOf(el), 'translate');
  const y = dy - shift;
  return [...el.shadowRoot!.querySelectorAll('rect.ground')].some((rect) => {
    const top = Number(rect.getAttribute('y'));
    return y >= top && y <= top + Number(rect.getAttribute('height'));
  });
}

function watchOf(el: ObcAttitude): ObcWatch {
  return el.shadowRoot!.querySelector('obc-watch') as ObcWatch;
}

describe('obc-attitude — the horizon follows pitch and roll', () => {
  it('sits level through the centre at zero pitch and roll', async () => {
    const horizon = horizonOf(await mount());
    expect(transformOf(horizon, 'rotate')).toEqual([0]);
    expect(transformOf(horizon, 'translate')).toEqual([0, 0]);
  });

  it('drops one rung per pitchTickInterval of positive pitch', async () => {
    const el = await mount({pitch: 10});
    expect(transformOf(horizonOf(el), 'translate')).toEqual([0, RUNG]);
    el.pitchTickInterval = 5;
    await el.updateComplete;
    expect(transformOf(horizonOf(el), 'translate')).toEqual([0, 2 * RUNG]);
  });

  it('tilts against the roll', async () => {
    const el = await mount({roll: 30});
    expect(transformOf(horizonOf(el), 'rotate')).toEqual([-30]);
  });

  it('keeps the ground below the centre when level', async () => {
    const el = await mount();
    expect(groundAt(el, 10)).toBe(true);
    expect(groundAt(el, -10)).toBe(false);
  });
});

describe('obc-attitude — pitch wraps over a full turn', () => {
  it('draws a full turn the same as no turn', async () => {
    const el = await mount({pitch: 370});
    expect(transformOf(horizonOf(el), 'translate')).toEqual([0, RUNG]);
  });

  it('shows the ground above the centre when pitched half a turn', async () => {
    const el = await mount({pitch: 180});
    expect(groundAt(el, -10)).toBe(true);
    expect(groundAt(el, 10)).toBe(false);
  });

  it('shows only sky when pointing straight up', async () => {
    const el = await mount({pitch: 90});
    expect(groundAt(el, -180)).toBe(false);
    expect(groundAt(el, 0)).toBe(false);
    expect(groundAt(el, 180)).toBe(false);
  });
});

describe('obc-attitude — pitch ladder', () => {
  /** Rung positions measured from the face centre, along the ladder. */
  const rungOffsets = (el: ObcAttitude) => {
    const [, shift] = transformOf(horizonOf(el), 'translate');
    return numbers(el, 'line.rung', 'y1').map((y) => y + shift);
  };

  it('treats an interval below a tenth of a degree as a tenth', async () => {
    const el = await mount({pitch: 100, pitchTickInterval: 1e-10});
    expect(transformOf(horizonOf(el), 'translate')).toEqual([0, 1000 * RUNG]);
    expect(numbers(el, 'line.rung', 'y1').length).toBeLessThanOrEqual(7);
  });

  it('mirrors the rungs around the inverted horizon for any interval', async () => {
    const offsets = rungOffsets(
      await mount({pitch: 180, pitchTickInterval: 7})
    );
    expect(offsets.length).toBeGreaterThan(0);
    offsets.forEach((offset, i) =>
      expect(offset).toBeCloseTo(-offsets[offsets.length - 1 - i], 6)
    );
  });

  it('does not shift the rungs as the pitch passes half a turn', async () => {
    const before = rungOffsets(
      await mount({pitch: 179.99, pitchTickInterval: 7})
    );
    const after = rungOffsets(
      await mount({pitch: 180.01, pitchTickInterval: 7})
    );
    expect(after).toHaveLength(before.length);
    after.forEach((offset, i) =>
      expect(Math.abs(offset - before[i])).toBeLessThan(1)
    );
  });

  it('draws a rung every 64 units and none on the horizon line', async () => {
    const el = await mount();
    const rungs = numbers(el, 'line.rung', 'y1');
    expect(rungs).toEqual([-2 * RUNG, -RUNG, RUNG, 2 * RUNG]);
  });

  it('keeps the rungs around the centre as the ladder slides', async () => {
    const el = await mount({pitch: 40});
    const rungs = numbers(el, 'line.rung', 'y1');
    expect(rungs).toEqual([
      -6 * RUNG,
      -5 * RUNG,
      -4 * RUNG,
      -3 * RUNG,
      -2 * RUNG,
    ]);
  });
});

describe('obc-attitude — roll scale and pointer', () => {
  it('keeps the pointer straight up while the vehicle rolls', async () => {
    const el = await mount({roll: 30});
    const pointer = el.shadowRoot!.querySelector('g.roll-pointer');
    expect(pointer).not.toBeNull();
    expect(pointer!.hasAttribute('transform')).toBe(false);
  });

  it('turns the roll scale with the horizon', async () => {
    const el = await mount({roll: 30});
    expect(watchOf(el).rotation).toBe(-30);
    expect(transformOf(horizonOf(el), 'rotate')).toEqual([-30]);
  });

  it('keeps the roll scale on the sky side once the pitch passes vertical', async () => {
    // Pitched over the top the vehicle is upside down: the sky is below.
    expect(watchOf(await mount({pitch: 80, roll: -15})).rotation).toBe(15);
    expect(watchOf(await mount({pitch: 172, roll: -15})).rotation).toBe(195);
    expect(watchOf(await mount({pitch: -172, roll: -15})).rotation).toBe(195);
  });

  it('turns the rest of the face edge with the roll scale', async () => {
    const el = await mount({roll: 30});
    const outline = el.shadowRoot!.querySelector('path.face-outline');
    expect(transformOf(outline, 'rotate')).toEqual([-30]);
  });

  it('spans the top half with unsigned roll labels', async () => {
    const watch = watchOf(await mount());
    expect(watch.areas.map((a) => [a.startAngle, a.endAngle])).toEqual([
      [-90, 90],
    ]);
    // Left of the top first: the watch counts those angles from 270 up.
    const signed = (angle: number) => (angle > 180 ? angle - 360 : angle);
    const labels = watch.tickmarks
      .filter((t) => t.text !== undefined)
      .sort((a, b) => signed(a.angle) - signed(b.angle))
      .map((t) => t.text);
    expect(labels).toEqual(['90', '45', '0', '45', '90']);
  });

  it('drops the labels when showLabels is off', async () => {
    const watch = watchOf(await mount({showLabels: false}));
    expect(watch.tickmarks.some((t) => t.text !== undefined)).toBe(false);
  });
});
