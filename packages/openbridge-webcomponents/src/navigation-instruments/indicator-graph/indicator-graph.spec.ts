import {describe, it, expect} from 'vitest';
import './indicator-graph.js';
import type {
  ObcIndicatorGraph,
  ObcIndicatorGraphLayout,
} from './indicator-graph.js';

async function mount(
  data: [number[], number[]],
  layout: ObcIndicatorGraphLayout = {}
) {
  const box = document.createElement('div');
  box.style.cssText = 'width: 200px; height: 100px;';
  const el = document.createElement('obc-indicator-graph') as ObcIndicatorGraph;
  el.data = data;
  el.layout = layout;
  box.appendChild(el);
  document.body.appendChild(box);
  await el.updateComplete;
  // The marks are placed one frame after the chart has its data.
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await el.updateComplete;
  const mark = (id: string) => {
    const node = el.shadowRoot!.querySelector<HTMLElement>(`#${id}`)!;
    return {
      shown: node.style.display === 'block',
      style: node.getAttribute('style') ?? '',
      transform: node.style.transform,
    };
  };
  return {
    dot: mark('dot'),
    zeroLine: mark('zero-line'),
    remove: () => box.remove(),
  };
}

const x = [0, 1, 2, 3];

describe('obc-indicator-graph marks', () => {
  it('rests the dot and the zero line on the baseline for an empty series', async () => {
    const graph = await mount([[], []]);
    for (const mark of [graph.dot, graph.zeroLine]) {
      expect(mark.shown).toBe(true);
      expect(mark.style).not.toContain('NaN');
      expect(mark.transform).toBe('translateY(0px)');
    }
    graph.remove();
  });

  it('keeps the dot and the zero line for a series that stays at zero', async () => {
    const graph = await mount([x, [0, 0, 0, 0]]);
    for (const mark of [graph.dot, graph.zeroLine]) {
      expect(mark.shown).toBe(true);
      expect(mark.style).not.toContain('NaN');
    }
    graph.remove();
  });

  it('keeps the dot for a flat series without a zero line', async () => {
    const graph = await mount([x, [5, 5, 5, 5]], {y: {showZeroLine: false}});
    expect(graph.dot.shown).toBe(true);
    expect(graph.dot.style).not.toContain('NaN');
    expect(graph.zeroLine.shown).toBe(false);
    graph.remove();
  });

  it('lifts the dot to the last value of a rising series', async () => {
    const graph = await mount([x, [1, 2, 3, 4]]);
    expect(graph.dot.shown).toBe(true);
    const lift = Number(
      /translateY\((-?[\d.]+)px\)/.exec(graph.dot.transform)?.[1]
    );
    expect(lift).toBeLessThan(0);
    expect(graph.zeroLine.shown).toBe(true);
    graph.remove();
  });
});
