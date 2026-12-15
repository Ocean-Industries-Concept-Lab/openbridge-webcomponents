import {svg} from 'lit';

// TODO(designer): AI-made placeholders for outline glyphs the Figma icon file
// does not have yet. Replace each with its Figma export once published
// (docs/agents/generated-code.md § Placeholder alert-icon outlines).

/** Acknowledged level-low: square with an exclamation mark. */
export const lowAcknowledgedOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M4 2.5H20C20.8284 2.5 21.5 3.17157 21.5 4V20C21.5 20.8284 20.8284 21.5 20 21.5H4C3.17157 21.5 2.5 20.8284 2.5 20V4C2.5 3.17157 3.17157 2.5 4 2.5Z" stroke="var(--element-active-color)"/>
<path d="M13 13V7H11V13H13Z" fill="var(--element-active-color)"/>
<path d="M13 17V15H11V17H13Z" fill="var(--element-active-color)"/>
</svg>`;

/** Acknowledged level-critical: hexagon with an exclamation mark. */
export const criticalAcknowledgedOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M 22,12 L 17,20.66 L 7,20.66 L 2,12 L 7,3.34 L 17,3.34 Z" fill="none" stroke="var(--element-active-color)"/>
<path d="M13 13V7H11V13H13Z" fill="var(--element-active-color)"/>
<path d="M13 17V15H11V17H13Z" fill="var(--element-active-color)"/>
</svg>`;

/** Diagnostic: the six-armed asterisk drawn as a stroke, every state. */
export const diagnosticOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.5 2L13.5 2L13.5 9.4L19.91 5.7L21.41 8.3L15 12L21.41 15.7L19.91 18.3L13.5 14.6L13.5 22L10.5 22L10.5 14.6L4.09 18.3L2.59 15.7L9 12L2.59 8.3L4.09 5.7L10.5 9.4Z" fill="none" stroke="var(--element-active-color)" stroke-linejoin="round"/>
</svg>`;
