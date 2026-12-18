import {html} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../../decorator.js';
import '../poi-button/poi-button-aton.js';
import '../../icons/icon-beacon-general-east.js';
import {PoiBase} from './poi-base.js';
import {ObcPoiObjectState} from '../poi-object/poi-object.js';
import {
  ObcPoiObjectAtonType,
  ObcPoiObjectAtonStyle,
} from '../poi-object/poi-object-aton.js';

export {ObcPoiObjectAtonType, ObcPoiObjectAtonStyle};
export {ObcPoiObjectState as ObcPoiObjectAtonState};

/**
 * `<obc-poi-aton>` - AtoN marker variant with layout positioning and layer integration.
 *
 * Extends `PoiBase` to provide the "aton" variant of the POI system.
 * Renders `<obc-poi>` with a slotted `<obc-poi-button-aton>`.
 * See the "Coordinate Model" section in `PoiBase` (poi-base.ts) for how `x`, `y`, and `buttonY` position the marker.
 *
 * @availableWhen atonInteractive atonState!=overlapped && (atonState!=null || value!=overlapped)
 * @slot - Icon content forwarded to the inner aton diamond.
 * @slot header - Optional header content forwarded to the poi button.
 * @fires {CustomEvent<void>} obc-poi-data-layout-change - Fired when layout-driving properties change.
 * @experimental
 */
@customElement('obc-poi-aton')
export class ObcPoiAton extends PoiBase {
  @property({type: String, attribute: 'aton-type'})
  atonType: ObcPoiObjectAtonType = ObcPoiObjectAtonType.AtoN;

  @property({type: String, attribute: 'aton-style'})
  atonStyle: ObcPoiObjectAtonStyle = ObcPoiObjectAtonStyle.Regular;

  @property({type: String, attribute: 'aton-state'})
  atonState: ObcPoiObjectState | null = null;

  @property({type: Boolean, attribute: 'aton-interactive'})
  atonInteractive = false;

  protected override getVisualNodes() {
    return this.queryVisualNodes('obc-poi', 'obc-poi-button-aton');
  }

  protected override renderButtonSlot() {
    return html`
      <obc-poi-button-aton
        slot="button"
        .relativeDirection=${this.relativeDirection}
        .selected=${this.selected}
        .hasHeader=${this.hasHeader}
        .headerContent=${this.headerContent}
        .state=${this.resolvedPoiState}
        .value=${this.value}
        .overlapOpaque=${this.overlapOpaque}
        .type=${this.buttonType}
        .data=${this.data}
        .atonType=${this.atonType}
        .atonStyle=${this.atonStyle}
        .atonState=${this.atonState}
        .atonInteractive=${this.atonInteractive}
      >
        <slot><obi-beacon-general-east></obi-beacon-general-east></slot>
        <slot name="header" slot="header"></slot>
      </obc-poi-button-aton>
    `;
  }

  static override styles = PoiBase.styles;
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-poi-aton': ObcPoiAton;
  }
}
