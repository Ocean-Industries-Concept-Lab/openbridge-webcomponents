import {svg} from 'lit';

// TODO(designer): AI-made placeholders for outline glyphs the Figma icon file
// does not have yet. Replace each with its Figma export once published
// (docs/agents/generated-code.md § Placeholder alert-icon outlines).

/** Empty alarm triangle: the blink-off layer of an outline alarm. */
export const alarmEmptyOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M21.9986 20.9996L12.0006 2.00026L2.00141 20.9996L21.9986 20.9996ZM11.1158 1.53427L1.11648 20.5339C0.765943 21.1999 1.24879 22 2.00128 22L21.9987 22C22.7512 22 23.234 21.1999 22.8835 20.5339L12.8854 1.53432C12.5105 0.821913 11.4907 0.821889 11.1158 1.53427Z" fill-rule="evenodd" clip-rule="evenodd" fill="var(--element-active-color)"/>
</svg>`;

/** Empty warning circle: the blink-off layer of an outline warning. */
export const warningEmptyOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21ZM12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill-rule="evenodd" clip-rule="evenodd" fill="var(--element-active-color)"/>
</svg>`;

/** Empty level-low square: the blink-off layer of an outline level-low. */
export const lowEmptyOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M4 2.5H20C20.8284 2.5 21.5 3.17157 21.5 4V20C21.5 20.8284 20.8284 21.5 20 21.5H4C3.17157 21.5 2.5 20.8284 2.5 20V4C2.5 3.17157 3.17157 2.5 4 2.5Z" stroke="var(--element-active-color)"/>
</svg>`;

/** Acknowledged warning: circle with an exclamation mark. */
export const warningAcknowledgedOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21ZM12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill-rule="evenodd" clip-rule="evenodd" fill="var(--element-active-color)"/>
<path d="M13 13V7H11V13H13Z" fill="var(--element-active-color)"/>
<path d="M13 17V15H11V17H13Z" fill="var(--element-active-color)"/>
</svg>`;

/** Acknowledged level-low: square with an exclamation mark. */
export const lowAcknowledgedOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M4 2.5H20C20.8284 2.5 21.5 3.17157 21.5 4V20C21.5 20.8284 20.8284 21.5 20 21.5H4C3.17157 21.5 2.5 20.8284 2.5 20V4C2.5 3.17157 3.17157 2.5 4 2.5Z" stroke="var(--element-active-color)"/>
<path d="M13 13V7H11V13H13Z" fill="var(--element-active-color)"/>
<path d="M13 17V15H11V17H13Z" fill="var(--element-active-color)"/>
</svg>`;

/** Caution: the smaller caution square with an exclamation mark, every state. */
export const cautionOutline = svg`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M4.8 3.5H19.2C19.918 3.5 20.5 4.08203 20.5 4.8V19.2C20.5 19.918 19.918 20.5 19.2 20.5H4.8C4.08203 20.5 3.5 19.918 3.5 19.2V4.8C3.5 4.08203 4.08203 3.5 4.8 3.5Z" stroke="var(--element-active-color)"/>
<path d="M11 14V6H13V14H11Z" fill="var(--element-active-color)"/>
<path d="M13 16H11V18H13V16Z" fill="var(--element-active-color)"/>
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
