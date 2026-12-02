import {LitElement, html, nothing, unsafeCSS} from 'lit';
import {property, query} from 'lit/decorators.js';
import compentStyle from './navigation-item.css?inline';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import '../../icons/icon-arrow-flyout-google.js';
import {ObcNavigationMenuVariant} from '../navigation-menu/navigation-menu.js';
import {customElement} from '../../decorator.js';
import '../tree-navigation-item/tree-navigation-item.js';
import {
  TreeBranchType,
  TreeTerminalType,
  type TreeNavigationItemAlerts,
} from '../tree-navigation-item/tree-navigation-item.js';

export enum NavigationItemRole {
  Button = 'button',
  MenuItem = 'menuitem',
  MenuItemRadio = 'menuitemradio',
}

/**
 * `<obc-navigation-item>` – A navigation menu item component for use in navigation bars, side menus, or toolbars.
 *
 * Displays a selectable navigation option, optionally with an icon and support for different visual variants. Can be used as a link or as a button within navigation menus, supporting both single items and grouped menu structures.
 *
 * Appears as a horizontal or vertical item, with optional icon, label, and flyout indicator for nested or grouped navigation. Designed for use in navigation menus, toolbars, or any UI requiring a consistent, interactive navigation element.
 *
 * ## Features
 * - **Variants:**
 *   - `Full` (default): Standard navigation item with icon (optional), label, and optional flyout indicator for groups.
 *   - `IconOnly`: Displays only the icon, suitable for compact or icon-based navigation menus.
 *   - `IconOnlyLarge`: Larger icon-only variant for prominent navigation actions.
 *   - `Compact`: Smaller, vertically-stacked layout with icon and label, optimized for space-constrained menus.
 * - **Icon Support:**
 *   - Leading icon can be provided via the `icon` slot.
 *   - Icon presence is automatically detected and styled.
 * - **Label:**
 *   - Text label shown unless in icon-only variants.
 * - **Checked State:**
 *   - Indicates the currently selected or active navigation item.
 * - **Group Mode:**
 *   - When `group` is true, displays a flyout indicator (arrow) and supports group selection highlighting.
 * - **Link Support:**
 *   - Can be rendered as a link via the `href` property, or as a button if `href` is not set.
 * - **Accessibility:**
 *   - Uses semantic anchor element for navigation.
 *
 * ## Usage Guidelines
 * Use `obc-navigation-item` for interactive navigation options within menus, toolbars, or navigation drawers.
 * - Ideal for main or secondary navigation, especially where visual consistency and flexible layout are needed.
 * - Use the `Full` variant for standard navigation lists with both icon and label.
 * - Use `IconOnly` or `IconOnlyLarge` for toolbars or sidebars where space is limited or icon-only navigation is preferred.
 * - Use `Compact` for dense menus or when vertical stacking of icon and label is desired.
 * - Set `checked` to highlight the currently active or selected item.
 * - Use `group` and `groupSelected` to indicate grouped navigation and selection within groups.
 * - Provide an icon via the `icon` slot for visual context (e.g., `<obi-placeholder slot="icon"></obi-placeholder>).
 * - Use `href` to make the item a link; omit for button-like behavior.
 * - Use `::part(label)` CSS pseudo-element to style the label.
 *
 * **TODO(designer):** Clarify if there are recommended icon choices or label length constraints for each variant.
 *
 * ## Slots
 *
 * | Slot Name | Renders When... | Purpose |
 * |-----------|-----------------|---------|
 * | icon      | Always (optional) | Leading icon for the navigation item. Place an icon such as `<obi-placeholder slot="icon"></obi-placeholder>`. |
 *
 * ## Properties and Attributes
 * - `label` (string): The text label for the navigation item. Hidden in icon-only variants.
 * - `href` (string, optional): If set, the item is rendered as a link. If undefined, acts as a button.
 * - `checked` (boolean): Marks the item as selected/active.
 * - `variant` (string): Controls the visual style. One of `Full`, `IconOnly`, `IconOnlyLarge`, or `Compact`.
 * - `group` (boolean): Enables group mode, showing a flyout indicator and supporting group selection.
 * - `groupSelected` (boolean): Highlights the item as selected within a group.
 * - `hasIcon` (boolean): Whether the item has a leading icon.
 *
 * ## Events
 * - `click` – Fired when the navigation item is clicked (either as a link or button).
 *
 * ## Best Practices and Constraints
 * - Only use one navigation item as `checked` at a time within a menu to indicate the current location.
 * - For icon-only variants, ensure the icon clearly represents the navigation action.
 * - Use `group` for items that open submenus or represent grouped navigation.
 * - Avoid long labels in compact or icon-only variants to maintain layout integrity.
 * - For accessibility, provide meaningful labels and icons.
 *
 * ## Example:
 * ```
 * <obc-navigation-item
 *   label="Dashboard"
 *   href="/dashboard"
 *   checked
 *   variant="Full"
 * >
 *   <obi-placeholder slot="icon"></obi-placeholder>
 * </obc-navigation-item>
 * ```
 *
 * ## Keyboard
 * One item of the [APG Menu](https://www.w3.org/WAI/ARIA/apg/patterns/menu/)
 * pattern when `itemRole`, or the host's `role`, makes it a `menuitem` or a
 * `menuitemradio` with `aria-checked` mirroring `checked`: `Enter` and
 * `Space` activate it, and the arrow keys, `Home` and `End` belong to the
 * menu that owns it. Without a role it is a plain button or link.
 *
 * Left out: nothing the item itself owns; the menu lists what it leaves out.
 *
 * @property label - The text label displayed for the navigation item.
 * @property itemRole - Role of the item's control inside a composite widget, set by the parent:
 *   `menuitem`, or `menuitemradio` with `aria-checked` mirroring `checked`. The role belongs on
 *   the control, not on the host: a role on the host wraps a focusable control in another one.
 * @availableWhen itemRole treeMode==false
 * @property focusable - Whether the item is in the tab order. A menu that owns a roving tabindex,
 *   such as `obc-context-menu-input`, manages this (one item focusable at a time); a standalone item stays tabbable.
 *   Hidden in icon-only variants.
 * @availableWhen label treeMode==true || (variant!=IconOnly && variant!=IconOnlyLarge)
 * @availableWhen focusable treeMode==false
 * @property href - The URL to navigate to when the item is clicked.
 *   If set, the item is rendered as a link (`<a href="..." />`).
 *   If undefined, acts as a button.
 * @property checked - Whether the navigation item is currently selected/active.
 *   Use to indicate the current location or selection.
 * @property variant - Visual variant of the navigation item.
 *   One of `Full` (default), `IconOnly`, `IconOnlyLarge`, or `Compact`.
 *   Controls layout and visibility of icon/label.
 * @property group - Enables group mode for the item, displaying a flyout indicator and supporting group selection.
 *   Use for items that open submenus or represent grouped navigation.
 * @property groupSelected - Highlights the item as selected within a group.
 *   Only relevant when `group` is true.
 * @availableWhen groupSelected group==true
 * @property hasIcon - Whether the item has a leading icon.
 * @availableWhen hasTrailingIcon group==false || variant==IconOnly
 * @property treeMode - Set by `obc-navigation-menu` in its Tree variant — renders the row as a tree item.
 * @property treeBranches - Indentation columns for tree mode, assigned by `obc-navigation-menu`.
 * @availableWhen treeBranches treeMode==true
 * @property terminalType - Terminal type for the row in the Tree variant — one of `regular` (default),
 *   `aggregated-header`, or `group-header`. Has no effect in the flat variants.
 * @availableWhen terminalType treeMode==true
 * @property alerts - Per-severity alert counts shown as trailing badges, in the Tree variant
 *   only. Forwarded to the underlying `obc-tree-navigation-item`.
 * @availableWhen alerts treeMode==true
 * @slot icon - Leading icon slot (optional, shown if provided). Set `hasIcon` to `true` to show the icon.
 * @slot trailing-icon - Trailing icon slot (optional, shown if provided). Set `hasTrailingIcon` to `true` to show.
 * @fires click - Fired when the navigation item is clicked, either as a link or as a button.
 * @stable
 */

@customElement('obc-navigation-item')
export class ObcNavigationItem extends LitElement {
  @property({type: String}) label = 'Label';

  @property({type: Boolean, attribute: false}) focusable = true;

  @property({type: String, attribute: false}) itemRole?: NavigationItemRole;

  @property({type: String}) href: string | undefined;

  @property({type: Boolean}) checked = false;

  @property({type: String}) variant = ObcNavigationMenuVariant.Full;

  @property({type: Boolean}) group = false;

  @property({type: Boolean}) groupSelected = false;

  @property({type: Boolean, reflect: true}) hasIcon = false;

  @property({type: Boolean}) hasTrailingIcon = false;

  @property({type: Boolean}) treeMode = false;

  @property({type: Array}) treeBranches: TreeBranchType[] = [];

  @property({type: String}) terminalType: string = TreeTerminalType.regular;

  @property({type: Object}) alerts?: TreeNavigationItemAlerts;

  @query('a') private anchorElement?: HTMLAnchorElement;

  // In tree mode the row renders an `obc-tree-navigation-item` instead of an `<a>`.
  @query('obc-tree-navigation-item') private treeItemElement?: HTMLElement;

  private handleKeydown(event: KeyboardEvent) {
    const isMenuItem =
      this.getAttribute('role') === NavigationItemRole.MenuItem;
    if (this.href !== undefined && !isMenuItem) return;
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();
    this.anchorElement?.click();
  }

  public override focus(options?: FocusOptions): void {
    (this.treeItemElement ?? this.anchorElement)?.focus(options);
  }

  private getItemRole(): NavigationItemRole | undefined {
    if (this.itemRole !== undefined) return this.itemRole;
    const hostRole = this.getAttribute('role');
    if (hostRole === NavigationItemRole.MenuItem) {
      return NavigationItemRole.MenuItem;
    }
    if (hostRole === NavigationItemRole.MenuItemRadio) {
      return NavigationItemRole.MenuItemRadio;
    }

    return this.href === undefined ? NavigationItemRole.Button : undefined;
  }

  private getItemTabIndex(): number | undefined {
    if (!this.focusable) return -1;
    const hostTabIndex = this.getAttribute('tabindex');
    if (hostTabIndex !== null) {
      const parsedTabIndex = Number(hostTabIndex);
      return Number.isNaN(parsedTabIndex) ? undefined : parsedTabIndex;
    }

    return this.href === undefined ? 0 : undefined;
  }

  override render() {
    if (this.treeMode) {
      // Delegate the whole row to the tree item: it owns focus, keyboard
      // activation, the checked-inert behavior, and href navigation. Forward its
      // activation as this item's own `click` so selection wiring is unchanged.
      return html`
        <obc-tree-navigation-item
          class="tree"
          .label=${this.label}
          .branches=${this.treeBranches}
          ?checked=${this.checked}
          .hasLeadingIcon=${this.hasIcon}
          .href=${this.href}
          .terminalType=${this.terminalType}
          .alerts=${this.alerts}
        >
          ${
            this.hasIcon ? html`<slot name="icon" slot="icon"></slot>` : nothing
          }
        </obc-tree-navigation-item>
      `;
    }

    const showFlyout =
      this.group && this.variant !== ObcNavigationMenuVariant.IconOnly;
    const isCompact = this.variant === ObcNavigationMenuVariant.Compact;

    return html`
      <a
        class="${classMap({
          wrapper: true,
          checked: this.checked,
          'group-selected': this.groupSelected && this.group,
          'has-icon': this.hasIcon,
          [this.variant]: true,
        })}"
        href=${ifDefined(this.href)}
        @keydown=${this.handleKeydown}
        tabindex=${ifDefined(this.getItemTabIndex())}
        role=${ifDefined(this.getItemRole())}
        aria-checked=${ifDefined(
          this.getItemRole() === NavigationItemRole.MenuItemRadio
            ? this.checked
              ? 'true'
              : 'false'
            : undefined
        )}
      >
        <div class="visible-wrapper">
          ${
            this.hasIcon
              ? html`<slot name="icon" class="icon leading"></slot>`
              : nothing
          }
          ${
            ![
              ObcNavigationMenuVariant.IconOnly,
              ObcNavigationMenuVariant.IconOnlyLarge,
            ].includes(this.variant)
              ? html`
                  <span
                    part="label"
                    class=${classMap({
                      label: true,
                      'label-flyout': showFlyout && !isCompact,
                    })}
                  >
                    ${this.label}
                  </span>
                `
              : nothing
          }
          ${
            showFlyout
              ? html`
                  <div class="flyout-wrapper">
                    <obi-arrow-flyout-google
                      class="icon trailing"
                    ></obi-arrow-flyout-google>
                  </div>
                `
              : nothing
          }
          ${
            this.hasTrailingIcon && !showFlyout
              ? html`<slot name="trailing-icon" class="icon trailing"></slot>`
              : nothing
          }
        </div>
      </a>
    `;
  }

  static override styles = unsafeCSS(compentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-navigation-item': ObcNavigationItem;
  }
}
