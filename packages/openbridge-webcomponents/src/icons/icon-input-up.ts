import {customElement} from '../decorator.js';
import {ObiSetpointUp} from './icon-setpoint-up.js';

/**
 * `<obi-input-up>` is the name this icon had before it was renamed to
 * `<obi-setpoint-up>`, kept so markup from an earlier release keeps working.
 * It draws what `<obi-setpoint-up>` draws.
 *
 * @deprecated Use `obi-setpoint-up`.
 */
@customElement('obi-input-up')
export class ObiInputUp extends ObiSetpointUp {}

declare global {
  interface HTMLElementTagNameMap {
    'obi-input-up': ObiInputUp;
  }
}
