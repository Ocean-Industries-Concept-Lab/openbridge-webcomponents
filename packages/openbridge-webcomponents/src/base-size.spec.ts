import {expect, it} from 'vitest';
import './main.css';

// The pattern list is written out twice: import.meta.glob only takes literals.
const sources = import.meta.glob<string>(
  [
    './**/*.ts',
    '!./**/*.stories.ts',
    '!./**/*.spec.ts',
    '!./icons/**',
    '!./generated/**',
  ],
  {query: '?raw', import: 'default'}
);
const modules = import.meta.glob([
  './**/*.ts',
  '!./**/*.stories.ts',
  '!./**/*.spec.ts',
  '!./icons/**',
  '!./generated/**',
]);

interface Tagged {
  path: string;
  tag: string;
  width: number;
  height: number;
  /** `@base-center`: the box is centred on the point the element draws around. */
  anchored: boolean;
}

const settle = async (el: HTMLElement) => {
  const frame = () =>
    new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  await (el as HTMLElement & {updateComplete?: Promise<unknown>})
    .updateComplete;
  await frame();
  await frame();
  await new Promise((resolve) => setTimeout(resolve, 60));
  await frame();
};

async function mount(tag: string, boxStyle: string) {
  const box = document.createElement('div');
  box.style.cssText = `position: absolute; left: 0; top: 0; ${boxStyle}`;
  const el = document.createElement(tag);
  box.appendChild(el);
  document.body.appendChild(box);
  await settle(el);
  const rect = el.getBoundingClientRect();
  const result = {
    width: rect.width,
    height: rect.height,
    scrollWidth: box.scrollWidth,
    scrollHeight: box.scrollHeight,
  };
  box.remove();
  return result;
}

const near = (a: number, b: number) => Math.abs(a - b) <= 1;

const ROOM = 800;
const LONG_SIDE = 384;
const INDICATOR = 48;

// Tagged before the convention; these scale but keep the size they had.
const KEEPS_EARLIER_SIZE = new Set([
  'obc-heat-exchanger',
  'obc-heat-pump',
  'obc-hydraulic-separator',
]);

/**
 * `@base-width` / `@base-height` say which box an element needs when nothing
 * else sizes it (docs/agents/jsdoc.md). An element with a size of its own must
 * measure its tags, and one that keeps a shape must have tags of that shape.
 * One that takes any box is held to the convention only: nothing measurable
 * tells a 384 × 128 strip from a 384 × 192 one. One with no box at all has to
 * say `@base-center`, and its size is taken on trust.
 */
it('every @base-width / @base-height pair matches the bare element', async () => {
  document.documentElement.setAttribute('data-obc-theme', 'day');
  const tagged: Tagged[] = [];
  const problems: string[] = [];

  for (const [path, load] of Object.entries(sources)) {
    const text = await load();
    if (!/@base-(width|height|center)/.test(text)) {
      continue;
    }
    const width = text.match(/^ \* @base-width: (\d+)px$/m);
    const height = text.match(/^ \* @base-height: (\d+)px$/m);
    const tag = text.match(/@customElement\(\s*'([^']+)'/);
    if (!width || !height || !tag) {
      problems.push(`${path}: write both tags as "@base-width: 48px"`);
      continue;
    }
    const anchor = text.match(/^ \* @base-center.*$/m)?.[0];
    if (anchor && !/^ \* @base-center(-horizontal|-vertical)?$/.test(anchor)) {
      problems.push(`${path}: "${anchor.slice(3)}" is not an anchor tag`);
    }
    tagged.push({
      path,
      tag: tag[1],
      width: Number(width[1]),
      height: Number(height[1]),
      anchored: /^ \* @base-center$/m.test(text),
    });
  }

  for (const t of tagged) {
    await modules[t.path]();
    const says = `${t.width}x${t.height}`;
    const alone = await mount(t.tag, 'display: inline-block;');
    const roomy = await mount(t.tag, `width: ${ROOM}px; height: ${ROOM}px;`);

    if (roomy.width === 0 || roomy.height === 0) {
      if (!t.anchored) {
        problems.push(
          `${t.tag}: has no box (it draws around a point), so it needs @base-center`
        );
      }
      continue;
    }

    const ownWidth = alone.width > 0 && near(alone.width, roomy.width);
    const ownHeight = alone.height > 0 && near(alone.height, roomy.height);
    if (ownWidth || ownHeight) {
      if (!near(alone.width, t.width) || !near(alone.height, t.height)) {
        problems.push(
          `${t.tag}: tagged ${says}, measures ${alone.width}x${alone.height}`
        );
      }
      continue;
    }

    if (!near(roomy.width, ROOM) || !near(roomy.height, ROOM)) {
      const scale =
        Math.max(t.width, t.height) / Math.max(roomy.width, roomy.height);
      const width = roomy.width * scale;
      const height = roomy.height * scale;
      if (!near(width, t.width) || !near(height, t.height)) {
        problems.push(
          `${t.tag}: tagged ${says}, keeps the shape ` +
            `${Math.round(width)}x${Math.round(height)}`
        );
      }
    }

    const indicator = t.width === INDICATOR && t.height === INDICATOR;
    if (
      Math.max(t.width, t.height) !== LONG_SIDE &&
      !indicator &&
      !KEEPS_EARLIER_SIZE.has(t.tag)
    ) {
      problems.push(
        `${t.tag}: tagged ${says}; an element that scales gets ` +
          `${LONG_SIDE} on its long side, or ${INDICATOR}x${INDICATOR} as an indicator`
      );
    }

    const boxed = await mount(
      t.tag,
      `width: ${t.width}px; height: ${t.height}px; overflow: auto;`
    );
    if (
      boxed.width > t.width + 1 ||
      boxed.height > t.height + 1 ||
      boxed.scrollWidth > t.width + 1 ||
      boxed.scrollHeight > t.height + 1
    ) {
      problems.push(
        `${t.tag}: does not fit its ${says} box ` +
          `(host ${boxed.width}x${boxed.height}, content ${boxed.scrollWidth}x${boxed.scrollHeight})`
      );
    }
  }

  expect(tagged.length).toBeGreaterThan(50);
  expect(problems).toEqual([]);
}, 180_000);
