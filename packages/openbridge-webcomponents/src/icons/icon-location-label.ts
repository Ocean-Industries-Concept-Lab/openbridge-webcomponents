import {customElement} from '../decorator.js';
import {ObiLocationIndex} from './icon-location-index.js';

/**
 * `<obi-location-label>` is the name this icon had before it was renamed to
 * `<obi-location-index>`, kept so markup from an earlier release keeps working.
 * It draws what `<obi-location-index>` draws.
 *
 * @deprecated Use `obi-location-index`.
 */
@customElement('obi-location-label')
export class ObiLocationLabel extends ObiLocationIndex {}

declare global {
  interface HTMLElementTagNameMap {
    'obi-location-label': ObiLocationLabel;
  }
}
