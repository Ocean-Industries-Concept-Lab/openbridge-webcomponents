import {describe, it, expect} from 'vitest';
import './graph-mini.js';
import type {ObcGraphMini} from './graph-mini.js';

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
