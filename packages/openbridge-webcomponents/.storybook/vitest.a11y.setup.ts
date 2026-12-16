import {beforeEach} from 'vitest';

const style = document.createElement('style');
style.textContent = `
  *, *::before, *::after {
    animation-duration: 0s !important;
    animation-delay: 0s !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }
`;
document.head.appendChild(style);

// Chart components measure label widths once, at creation, so a story that
// renders before Noto Sans loads lays out differently.
beforeEach(async () => {
  await Promise.all(
    Array.from(document.fonts, (fontFace) =>
      fontFace.load().catch(() => undefined)
    )
  );
  await document.fonts.ready;
});
