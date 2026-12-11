import {describe, it, expect} from 'vitest';
import {paddedRange} from './graph-shared.js';

describe('paddedRange', () => {
  it('pads both ends by 10 % of the data span when no end is fixed', () => {
    expect(paddedRange(100, 110, undefined, undefined)).toEqual([99, 111]);
  });

  it('keeps both ends when both are fixed', () => {
    expect(paddedRange(100, 110, 0, 200)).toEqual([0, 200]);
  });

  it('pads the free bottom from the span up to a fixed top', () => {
    expect(paddedRange(100, 110, undefined, 200)).toEqual([90, 200]);
  });

  it('pads the free top from the span down to a fixed bottom', () => {
    expect(paddedRange(100, 110, 50, undefined)).toEqual([50, 116]);
  });

  it('keeps the bottom below a fixed top of zero', () => {
    const [bottom, top] = paddedRange(-20, -10, undefined, 0);
    expect(top).toBe(0);
    expect(bottom).toBeLessThan(-20);
  });

  it('never puts the bottom above a fixed top that lies below the data', () => {
    for (const top of [50, 0, -5]) {
      const [bottom, max] = paddedRange(100, 110, undefined, top);
      expect(max).toBe(top);
      expect(bottom).toBeLessThanOrEqual(top);
    }
  });

  it('keeps a range for flat data that sits on a fixed end', () => {
    expect(paddedRange(100, 100, undefined, 100)).toEqual([90, 100]);
    expect(paddedRange(50, 50, 50, undefined)).toEqual([50, 55]);
    expect(paddedRange(-10, -10, undefined, -10)).toEqual([-11, -10]);
  });

  it('leaves flat data with no fixed end without a span', () => {
    expect(paddedRange(5, 5, undefined, undefined)).toEqual([5, 5]);
  });

  it('never puts the top below a fixed bottom that lies above the data', () => {
    const [min, top] = paddedRange(100, 110, 200, undefined);
    expect(min).toBe(200);
    expect(top).toBeGreaterThanOrEqual(200);
  });
});
