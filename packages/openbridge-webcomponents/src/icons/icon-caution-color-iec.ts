import {customElement} from '../decorator.js';
import {ObiCautionAcknowledged} from './icon-caution-acknowledged.js';

/**
 * `<obi-caution-color-iec>` is the name this icon had before it was renamed to
 * `<obi-caution-acknowledged>`, kept so markup from an earlier release keeps working.
 * It draws what `<obi-caution-acknowledged>` draws.
 *
 * @deprecated Use `obi-caution-acknowledged`.
 */
@customElement('obi-caution-color-iec')
export class ObiCautionColorIec extends ObiCautionAcknowledged {}

declare global {
  interface HTMLElementTagNameMap {
    'obi-caution-color-iec': ObiCautionColorIec;
  }
}
