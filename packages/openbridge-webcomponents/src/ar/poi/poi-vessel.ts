import {html} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../../decorator.js';
import '../poi-button/poi-button-vessel.js';
import '../../icons/icon-vessel-generic-default-filled.js';
import {PoiBase} from './poi-base.js';
import {
  ObcPoiObjectVesselType,
  ObcPoiObjectVesselStyle,
  ObcPoiObjectVesselState,
} from '../poi-object/poi-object-vessel.js';

export {
  ObcPoiObjectVesselType,
  ObcPoiObjectVesselStyle,
  ObcPoiObjectVesselState,
};

/**
 * `<obc-poi-vessel>` - Vessel marker variant with layout positioning and layer integration.
 *
 * Extends `PoiBase` to provide the "vessel" variant of the POI system.
 * Renders `<obc-poi>` with a slotted `<obc-poi-button-vessel>`.
 * See the "Coordinate Model" section in `PoiBase` (poi-base.ts) for how `x`, `y`, and `buttonY` position the marker.
 *
 * @availableWhen vesselInteractive vesselState!=overlapped && (vesselState!=null || value!=overlapped)
 * @slot - Icon content forwarded to the inner vessel object.
 * @slot turn-indicator - Optional turn indicator content for speed-rot type.
 * @slot speed-indicator - Optional speed indicator content for speed-rot type.
 * @slot header - Optional header content forwarded to the poi button.
 * @fires {CustomEvent<void>} obc-poi-data-layout-change - Fired when layout-driving properties change.
 * @experimental
 */
@customElement('obc-poi-vessel')
export class ObcPoiVessel extends PoiBase {
  @property({type: String, attribute: 'vessel-type'})
  vesselType: ObcPoiObjectVesselType = ObcPoiObjectVesselType.Regular;

  @property({type: String, attribute: 'vessel-style'})
  vesselStyle: ObcPoiObjectVesselStyle = ObcPoiObjectVesselStyle.Regular;

  @property({type: String, attribute: 'vessel-state'})
  vesselState: ObcPoiObjectVesselState | null = null;

  @property({type: Boolean, attribute: 'vessel-interactive'})
  vesselInteractive = false;

  protected override getVisualNodes() {
    return this.queryVisualNodes('obc-poi', 'obc-poi-button-vessel');
  }

  protected override renderButtonSlot() {
    return html`
      <obc-poi-button-vessel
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
        .vesselType=${this.vesselType}
        .vesselStyle=${this.vesselStyle}
        .vesselState=${this.vesselState}
        .vesselInteractive=${this.vesselInteractive}
      >
        <slot
          ><obi-vessel-generic-default-filled></obi-vessel-generic-default-filled
        ></slot>
        <slot name="turn-indicator" slot="turn-indicator"></slot>
        <slot name="speed-indicator" slot="speed-indicator"></slot>
        <slot name="header" slot="header"></slot>
      </obc-poi-button-vessel>
    `;
  }

  static override styles = PoiBase.styles;
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-poi-vessel': ObcPoiVessel;
  }
}
