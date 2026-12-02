import {describe, it, expect} from 'vitest';
import {render} from 'lit';
import {
  formatLinearLabel,
  linearTickInterval,
  watchfaceLinear,
} from './instrument-linear.js';
import {Priority} from '../../navigation-instruments/types.js';
import {resolveLinearAdvice} from './advice.js';
import {AdviceState, AdviceTrigger} from '../../svghelpers/advice.js';

describe('linearTickInterval', () => {
  // The default minSpacing of 16 is load-bearing: it is chosen so the helper
  // independently reproduces the intervals `obc-heave` hard-codes at its
  // natural 336-unit height, while giving the shorter 184-unit gauge inside
  // `obc-pitch-roll-heave` the sparser ladder the design calls for.
  it('reproduces the obc-heave secondary intervals at its natural height', () => {
    expect(linearTickInterval(336, 10)).toBe(1);
    expect(linearTickInterval(336, 5)).toBe(0.5);
  });

  it('thins the ladder on the compact pitch-roll-heave gauge', () => {
    expect(linearTickInterval(184, 10)).toBe(2);
    expect(linearTickInterval(184, 5)).toBe(1);
  });

  it('never returns a step whose spacing falls below minSpacing', () => {
    for (const height of [64, 92, 120, 184, 240, 336, 512]) {
      for (const range of [0.5, 1, 2, 5, 10, 25, 100]) {
        const step = linearTickInterval(height, range);
        expect(step).toBeGreaterThan(0);
        expect((step * height) / (2 * range)).toBeGreaterThanOrEqual(16);
      }
    }
  });

  it('picks the smallest qualifying step on the 1-2-5 ladder', () => {
    for (const height of [64, 184, 336]) {
      for (const range of [1, 5, 10, 60]) {
        const step = linearTickInterval(height, range);
        const smaller = step / (step.toString().startsWith('5') ? 2.5 : 2);
        expect((smaller * height) / (2 * range)).toBeLessThan(16);
      }
    }
  });

  it('returns 0 for degenerate inputs', () => {
    expect(linearTickInterval(0, 10)).toBe(0);
    expect(linearTickInterval(184, 0)).toBe(0);
    expect(linearTickInterval(Number.NaN, 10)).toBe(0);
    expect(linearTickInterval(184, Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('watchfaceLinear labels', () => {
  const gauge = (labels: boolean, labelFormatter?: (v: number) => string) =>
    watchfaceLinear(
      {height: 280, width: 72, scaleWidth: 24, minValue: -100, maxValue: 0},
      [],
      undefined,
      {container: 'white'},
      {hideContainer: true, off: false, priority: Priority.regular},
      {
        primaryTickmarkInterval: 25,
        secondaryTickmarkInterval: 5,
        labels,
        labelFormatter,
      },
      []
    );

  const texts = (parts: ReturnType<typeof watchfaceLinear>) => {
    const host = document.createElement('div');
    render(parts, host);
    return [...host.querySelectorAll('text.linear-label')].map((t) => ({
      text: t.textContent?.trim(),
      x: Number(t.getAttribute('x')),
      y: Number(t.getAttribute('y')),
    }));
  };

  it('rounds the floating-point noise of an accumulated ladder away by default', () => {
    expect(formatLinearLabel(0.1 + 0.1 + 0.1)).toBe('0.3');
    expect(formatLinearLabel(-0.30000000000000004)).toBe('-0.3');
    expect(formatLinearLabel(1000)).toBe('1000');
    const parts = watchfaceLinear(
      {height: 280, width: 72, scaleWidth: 24, minValue: -0.5, maxValue: 0},
      [],
      undefined,
      {container: 'white'},
      {hideContainer: true, off: false, priority: Priority.regular},
      {primaryTickmarkInterval: 0.1, labels: true},
      []
    );
    expect(texts(parts).map((l) => l.text)).toEqual([
      '0',
      '-0.1',
      '-0.2',
      '-0.3',
      '-0.4',
      '-0.5',
    ]);
  });

  it('draws nothing without the option', () => {
    expect(texts(gauge(false))).toEqual([]);
  });

  it('labels both ends and the primary ladder, top down, starting past the +x edge', () => {
    const labels = texts(gauge(true, (v) => String(-v)));
    expect(labels.map((l) => l.text)).toEqual(['0', '25', '50', '75', '100']);
    expect(labels.map((l) => l.y)).toEqual([-140, -70, 0, 70, 140]);
    expect(labels.every((l) => l.x === 72 / 2 + 4)).toBe(true);
  });

  // 6 * 0.1 is 0.6000000000000001: a tick on an end must not add a second label there.
  it('labels each end of a decimal scale once', () => {
    const decimal = (minValue: number, maxValue: number) =>
      texts(
        watchfaceLinear(
          {height: 280, width: 72, scaleWidth: 24, minValue, maxValue},
          [],
          undefined,
          {container: 'white'},
          {hideContainer: true, off: false, priority: Priority.regular},
          {primaryTickmarkInterval: 0.1, labels: true},
          []
        )
      ).map((l) => l.text);
    expect(decimal(0.6, 0.95)).toEqual(['0.95', '0.9', '0.8', '0.7', '0.6']);
    expect(decimal(-0.95, -0.6)).toEqual([
      '-0.6',
      '-0.7',
      '-0.8',
      '-0.9',
      '-0.95',
    ]);
    expect(decimal(0.6, 0.9)).toEqual(['0.9', '0.8', '0.7', '0.6']);
  });
});

describe('watchfaceLinear tick ladders', () => {
  const HEIGHT = 336;
  const tickYs = (
    minValue: number,
    maxValue: number,
    primaryTickmarkInterval = 50,
    secondaryTickmarkInterval = 10
  ) => {
    const host = document.createElement('div');
    render(
      watchfaceLinear(
        {height: HEIGHT, width: 72, scaleWidth: 24, minValue, maxValue},
        [],
        undefined,
        {container: 'white'},
        {hideContainer: true, off: false, priority: Priority.regular},
        {primaryTickmarkInterval, secondaryTickmarkInterval},
        []
      ),
      host
    );
    return [...host.querySelectorAll('line')]
      .map((line) => Number(line.getAttribute('y1')))
      .sort((a, b) => a - b);
  };

  it('keeps the ladder of a scale around zero as it was', () => {
    const ys = tickYs(-100, 100);
    expect(ys).toHaveLength(19);
    expect(ys[0]).toBe(-HEIGHT / 2 + (10 * HEIGHT) / 200);
    expect(ys[18]).toBe(HEIGHT / 2 - (10 * HEIGHT) / 200);
  });

  it('draws only the ticks a scale far above zero can show', () => {
    const ys = tickYs(1000, 1200);
    expect(ys).toHaveLength(20);
    expect(ys.every((y) => Math.abs(y) <= HEIGHT / 2)).toBe(true);
  });

  it('draws only the ticks a scale far below zero can show', () => {
    const ys = tickYs(-1200, -1000);
    expect(ys).toHaveLength(20);
    expect(ys.every((y) => Math.abs(y) <= HEIGHT / 2)).toBe(true);
  });

  // 0.07 / 0.01 is 7.000000000000001, which must not round up to the next tick.
  it('keeps a tick on the near end of a decimal scale above zero', () => {
    const ys = tickYs(0.07, 0.095, 0, 0.01);
    expect(ys).toHaveLength(3);
    expect(ys[2]).toBeCloseTo(HEIGHT / 2, 6);
  });

  it('keeps a tick on the near end of a decimal scale below zero', () => {
    const ys = tickYs(-0.095, -0.07, 0, 0.01);
    expect(ys).toHaveLength(3);
    expect(ys[0]).toBeCloseTo(-HEIGHT / 2, 6);
  });

  // A tick a billionth of a step short of the scale is outside it, not on its end.
  it('draws no tick when none falls on the scale', () => {
    expect(tickYs(1.0000000005, 1.000000001, 0, 1)).toEqual([]);
    expect(tickYs(-1.000000001, -1.0000000005, 0, 1)).toEqual([]);
  });

  it('starts at the next tick when the near end is between two', () => {
    expect(tickYs(0.071, 0.095, 0, 0.01)).toHaveLength(2);
    expect(tickYs(-0.095, -0.071, 0, 0.01)).toHaveLength(2);
  });
});

describe('resolveLinearAdvice', () => {
  const advices = [
    {min: 10, max: 20, category: 'caution'},
    {min: 40, max: 50, category: 'optimal'},
  ];

  it('triggers an advice the trend band reaches into', () => {
    const [caution, optimal] = resolveLinearAdvice(advices, 15, 30);
    expect(caution.state).toBe(AdviceState.triggered);
    expect(optimal.state).toBe(AdviceState.enabled);
  });

  it('applies the emphasis rules and the trigger mode', () => {
    const [caution, optimal] = resolveLinearAdvice(advices, 15, 30, {
      emphasis: true,
    });
    expect(caution.state).toBe(AdviceState.triggered);
    expect(optimal.state).toBe(AdviceState.hinted);
    // These scales have no setpoint, so that mode leaves nothing to hit.
    const [untouched] = resolveLinearAdvice(advices, 15, 30, {
      trigger: AdviceTrigger.setpoint,
    });
    expect(untouched.state).toBe(AdviceState.enabled);
  });
});
