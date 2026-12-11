import {customElement} from '../decorator.js';
import {ObiSetpoint} from './icon-setpoint.js';

/**
 * `<obi-input-down>` is the name this icon had before it was renamed to
 * `<obi-setpoint>`, kept so markup from an earlier release keeps working.
 * It draws what `<obi-setpoint>` draws.
 *
 * @deprecated Use `obi-setpoint`.
 */
@customElement('obi-input-down')
export class ObiInputDown extends ObiSetpoint {}

declare global {
  interface HTMLElementTagNameMap {
    'obi-input-down': ObiInputDown;
  }
}
