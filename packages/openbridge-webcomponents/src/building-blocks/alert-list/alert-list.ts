import {PropertyValues} from 'lit';
import {property} from 'lit/decorators.js';
import {customElement} from '../../decorator.js';
import {ObcAlertListBase} from './alert-list-base.js';

/**
 * `<obc-alert-list>` – Scrolling list of alert items with an empty state.
 *
 * `filter` decides which items count: the empty state shows when none does,
 * and `getVisibleElements()` returns only those. Hiding the other items is
 * left to the consumer's CSS.
 *
 * The empty state is centred in the list's height. A list without a height
 * of its own is as tall as the empty state's content, and at least
 * `--obc-alert-list-empty-min-height`; an empty slot takes no room.
 *
 * @property filter - Predicate that picks the items the list counts as shown.
 * @slot - Default slot for the alert list items.
 * @slot empty-icon - Icon shown when the list is empty.
 * @slot empty-title - Title shown when the list is empty.
 * @slot empty-description - Description shown when the list is empty.
 * @cssprop [--obc-alert-list-empty-min-height=var(--global-size-spacing-touch-target-min)] - Least height of the empty state, which otherwise fills the list's height. Defaults to one touch target, which follows the size class; set it to the height of two rows to keep a list from shrinking when its last item goes.
 * @stable
 */
@customElement('obc-alert-list')
export class ObcAlertList extends ObcAlertListBase {
  @property({attribute: false}) filter: (item: HTMLElement) => boolean = () =>
    true;

  protected override matchesFilter(item: HTMLElement): boolean {
    return this.filter(item);
  }

  protected override filterChanged(changed: PropertyValues): boolean {
    return changed.has('filter');
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-alert-list': ObcAlertList;
  }
}
