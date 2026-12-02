import {describe, it, expect} from 'vitest';
import {graphMiniRange, type ObcGraphMini} from './graph-mini.js';

describe('graphMiniRange', () => {
  it('pads both ends by 10 % of the data span when no end is fixed', () => {
    expect(graphMiniRange(100, 110, undefined, undefined)).toEqual([99, 111]);
  });

  it('keeps both ends when both are fixed', () => {
    expect(graphMiniRange(100, 110, 0, 200)).toEqual([0, 200]);
  });

  it('pads the free bottom from the span up to a fixed top', () => {
    expect(graphMiniRange(100, 110, undefined, 200)).toEqual([90, 200]);
  });

  it('pads the free top from the span down to a fixed bottom', () => {
    expect(graphMiniRange(100, 110, 50, undefined)).toEqual([50, 116]);
  });

  it('keeps the bottom below a fixed top of zero', () => {
    const [bottom, top] = graphMiniRange(-20, -10, undefined, 0);
    expect(top).toBe(0);
    expect(bottom).toBeLessThan(-20);
  });
});

describe('obc-graph-mini', () => {
  it('positions the dot with a number while the series is empty', async () => {
    const el = document.createElement('obc-graph-mini') as ObcGraphMini;
    document.body.appendChild(el);
    await el.updateComplete;
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await el.updateComplete;
    const dot = el.shadowRoot!.querySelector<HTMLElement>('#dot')!;
    expect(dot.getAttribute('style')).not.toContain('NaN');
    el.remove();
  });
});
