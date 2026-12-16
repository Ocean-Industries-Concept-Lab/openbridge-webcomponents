import {customElement} from '../decorator.js';
import {ObiSetpointRight} from './icon-setpoint-right.js';

/**
 * `<obi-input-right>` is the name this icon had before it was renamed to
 * `<obi-setpoint-right>`, kept so markup from an earlier release keeps working.
 * It draws what `<obi-setpoint-right>` draws.
 *
 * @deprecated Use `obi-setpoint-right`.
 */
@customElement('obi-input-right')
export class ObiInputRight extends ObiSetpointRight {}

declare global {
  interface HTMLElementTagNameMap {
    'obi-input-right': ObiInputRight;
  }
}
