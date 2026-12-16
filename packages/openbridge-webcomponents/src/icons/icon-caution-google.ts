import {customElement} from '../decorator.js';
import {ObiCaution} from './icon-caution.js';

/**
 * `<obi-caution-google>` is the name this icon had before it was renamed to
 * `<obi-caution>`, kept so markup from an earlier release keeps working.
 * It draws what `<obi-caution>` draws.
 *
 * @deprecated Use `obi-caution`.
 */
@customElement('obi-caution-google')
export class ObiCautionGoogle extends ObiCaution {}

declare global {
  interface HTMLElementTagNameMap {
    'obi-caution-google': ObiCautionGoogle;
  }
}
