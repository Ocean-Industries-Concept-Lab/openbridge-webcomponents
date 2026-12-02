import {describe, expect, it} from 'vitest';
import {render} from 'vitest-browser-lit';
import {html} from 'lit';
import './attitude.js';
import {AttitudeType, type ObcAttitude} from './attitude.js';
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
  it('turns the pointer with the horizon', async () => {
    const el = await mount({roll: 30});
    const pointer = el.shadowRoot!.querySelector('g.roll-pointer');
    expect(transformOf(pointer, 'rotate')).toEqual([-30]);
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

describe('obc-attitude — setpoint marker', () => {
  const marker = (el: ObcAttitude) =>
    el.shadowRoot!.querySelector<SVGGElement>('g.setpoint-marker');

  it('is absent until a setpoint is given', async () => {
    expect(marker(await mount({pitch: 10, roll: 5}))).toBeNull();
  });

  it('sits on the ladder at the pitch setpoint', async () => {
    const el = await mount({pitch: 10, pitchSetpoint: 15});
    expect(transformOf(marker(el), 'translate')).toEqual([0, -1.5 * RUNG]);
    // Five degrees above the current pitch: half a rung above the centre.
    const [, shift] = transformOf(marker(el)!.parentElement, 'translate');
    expect(shift - 1.5 * RUNG).toBe(-0.5 * RUNG);
  });

  it('tilts to the roll setpoint and stays at the current pitch', async () => {
    const el = await mount({pitch: 10, roll: 5, rollSetpoint: -20});
    expect(transformOf(marker(el), 'translate')).toEqual([0, -RUNG]);
    expect(transformOf(marker(el), 'rotate')).toEqual([-20]);
  });
});

describe('obc-attitude — direction lines', () => {
  it('draws them only when asked', async () => {
    const el = await mount();
    expect(el.shadowRoot!.querySelector('path.direction-lines')).toBeNull();
    el.showDirectionLines = true;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('path.direction-lines')).not.toBeNull();
  });

  it('keeps them while the horizon they start from is just off the face', async () => {
    const el = await mount({pitch: -30, showDirectionLines: true});
    expect(el.shadowRoot!.querySelector('line.horizon-line')).toBeNull();
    expect(el.shadowRoot!.querySelector('path.direction-lines')).not.toBeNull();
  });
});

describe('obc-attitude — speed and depth bars', () => {
  const pill = (el: ObcAttitude, name: string) =>
    el.shadowRoot!.querySelector(`g.gauge-${name} rect[rx="4"]`);

  it('has none in the regular type', async () => {
    const el = await mount();
    expect(el.shadowRoot!.querySelector('g.gauge-speed')).toBeNull();
    expect(el.shadowRoot!.querySelector('g.gauge-depth')).toBeNull();
  });

  it('narrows the roll scale to a quarter turn without labels', async () => {
    const watch = watchOf(await mount({type: AttitudeType.speedDepth}));
    expect(watch.areas.map((a) => [a.startAngle, a.endAngle])).toEqual([
      [-45, 45],
    ]);
    expect(watch.tickmarks.some((t) => t.text !== undefined)).toBe(false);
  });

  it('places each value on its own scale', async () => {
    const el = await mount({
      type: AttitudeType.speedDepth,
      speed: 50,
      depth: 150,
      minDepth: 0,
      maxDepth: 200,
    });
    // The pill is 8 tall and centred on the value; the scale is 336 tall.
    expect(Number(pill(el, 'speed')!.getAttribute('y'))).toBe(-84 - 4);
    expect(Number(pill(el, 'depth')!.getAttribute('y'))).toBe(-84 - 4);
  });

  it('holds a value beyond the range at the end of the scale', async () => {
    const el = await mount({type: AttitudeType.speedDepth, speed: 500});
    expect(Number(pill(el, 'speed')!.getAttribute('y'))).toBe(-168 - 4);
  });

  it('draws the zero line across the bar only when zero is on the scale', async () => {
    const fullWidth = (el: ObcAttitude, name: string) =>
      numbers(el, `g.gauge-${name} line[x1="-36"][x2="36"]`, 'y1');
    const el = await mount({
      type: AttitudeType.speedDepth,
      minDepth: 0,
      maxDepth: 200,
    });
    expect(fullWidth(el, 'speed')).toEqual([0]);
    expect(fullWidth(el, 'depth')).toEqual([]);
  });
});
