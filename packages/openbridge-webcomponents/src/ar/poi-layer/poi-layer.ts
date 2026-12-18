import {LitElement, PropertyValues, html, nothing, unsafeCSS} from 'lit';
import {property, query} from 'lit/decorators.js';
import {customElement} from '../../decorator.js';
import componentStyle from './poi-layer.css?inline';
import '../poi-group/poi-group.js';
import {PoiDataValue, PoiDataVisualRectPreference} from '../poi/poi-data.js';
import {Poi, isPoi, POI_ATTR} from '../poi/poi.js';
import {ObcPoiButtonType} from '../poi-button/poi-button.js';
import {
  buildAdjacencyMaps,
  buildClusters,
  type GroupingThresholds,
} from './poi-layer-grouping-utils.js';
import {updateCrossingModeState} from './poi-layer-crossing-utils.js';
import {getEffectivePoiX} from '../poi/poi-position.js';
import {easeInOutQuad} from '../poi-group/animation-utils.js';
import {
  getCssVarAsNumber,
  getTouchTargetSize,
  getVisualTargetSize,
} from '../poi/poi-css-vars.js';
import {
  applyPoiVisualState,
  clearPoiVisualState,
} from '../poi/poi-visual-state.js';

const EXIT_DELAY_MS_VAR = '--obc-poi-layer-exit-delay-ms';
const GROUP_REMOVAL_DELAY_MS_VAR = '--obc-poi-layer-group-removal-delay-ms';
const EXIT_LOCK_DURATION_MS_VAR = '--obc-poi-layer-exit-lock-duration-ms';
const POI_CROSSING_MIN_GAP_VAR = '--obc-poi-layer-crossing-min-gap';

interface PoiButtonGroupElement extends HTMLElement {
  expand?: boolean;
  collapsing?: boolean;
  updatePosition?: () => void;
  refreshExpandedLayout?: (preserveCenter?: boolean) => void;
  internalSwapping?: boolean;
}

export enum OverlapMode {
  Grouping = 'grouping',
  Crossing = 'crossing',
}

/**
 * `<obc-poi-layer>` - A POI layout container that resolves overlapping targets by grouping or crossing strategies.
 *
 * This component watches slotted POI targets, applies overlap state/visual rules, and coordinates automatic `obc-poi-group` creation when needed.
 * Use it as the main layer container when you want centralized overlap behavior plus layer height updates for parent layout systems.
 *
 * ### Features
 * - Overlap strategies: `overlapMode="grouping"` builds overlap clusters; `overlapMode="crossing"` continuously adjusts horizontal offsets to reduce crossings.
 * - Auto-group lifecycle: Creates/removes auto groups as shadow-internal chrome — the consumer's light DOM is never modified; members are placed via manual slot assignment. Reach the group elements through the `autoGroups` accessor.
 * - Manual group support: Respects existing `obc-poi-group` elements and can optionally join nearby targets while a group is expanded (`joinWhileExpanded`).
 * - Dynamic observation: Reacts to slot changes, target style/position mutations, and target size changes to recompute grouping and layer height.
 * - Layer diagnostics: `debug` shows a label overlay using `label`.
 * - Selection flag: `isSelected` reflects to attribute but has no direct runtime layout logic in this class.
 * - Group ordering option: `internalSwapping` is forwarded to groups to allow expanded ordering updates based on movement.
 *
 * ### Usage Guidelines
 * - Place `obc-poi-data` targets (and optional `obc-poi-group`) in the default slot.
 * - Choose `overlapMode` based on behavior:
 *   - `grouping`: best when overlaps should collapse into expandable clusters.
 *   - `crossing`: best when targets stay independent but should separate horizontally.
 * - Handle `layer-resize` only when using the layer standalone; inside `obc-poi-layer-stack` / `obc-poi-controller` the container handles height syncing. Example: `layer.addEventListener('layer-resize', (e) => { host.style.height = e.detail.height + 'px'; })`.
 * - After imperatively adding, removing, or moving POI children outside the layer's own observers, call the public `requestGroupingUpdate()` method to force a recompute; it is the supported hook for imperative DOM mutations.
 * - Set `--obc-poi-layer-min-height` when the layer starts empty, otherwise the layer collapses to 0px height until targets exist.
 * - Enable `joinWhileExpanded` only when targets should be able to join an already expanded auto-group.
 * - **TODO(designer):** Confirm intended user-visible behavior for `isSelected`, since it has no runtime layout logic in this class — it only reflects the attribute and notifies containers via `layer-selection-changed` (consumed by `obc-poi-layer-stack` to pick the selected layer).
 *
 * ### Slots
 * | Slot | Renders When... | Purpose |
 * | --- | --- | --- |
 * | default | Always | Hosts POI targets (`obc-poi-data*`) and optional manual `obc-poi-group` elements. |
 *
 * ### Events
 * - `layer-resize` - Fired when computed layer height changes. Detail: `{ height: number, label: string }`.
 * - `grouping-change` - Fired when grouping membership or front/behind/pre-group state changes. Detail: `{ clusters: Poi[][], front: Poi[], behind: Poi[], pregrouped: Poi[] }`. Subscribe to this instead of observing the layer's internal `data-*` attributes.
 *
 * ### CSS Custom Properties
 * | Property | Default | Purpose |
 * | --- | --- | --- |
 * | `--obc-poi-layer-overlap-enter` | `10px` | Max horizontal gap at which ungrouped targets start grouping. |
 * | `--obc-poi-layer-overlap-exit` | `18px` | Gap at which grouped targets leave their group. Clamped to at least the enter threshold; keep it larger than enter so jittery positions do not oscillate in and out of groups. |
 * | `--obc-poi-layer-overlap-pre` | `16px` | Gap at which targets get the pre-grouped visual state. |
 * | `--obc-poi-layer-overlap-behind` | `10px` | Gap at which the shortest target gets the behind visual state. |
 * | `--obc-poi-layer-exit-delay-ms` | `140` | Delay before exiting targets lose their exit visual state. |
 * | `--obc-poi-layer-group-removal-delay-ms` | `250` | Delay before a dissolved auto-group element is removed. |
 * | `--obc-poi-layer-exit-lock-duration-ms` | `500` | Duration a target is locked out of pre-group/behind states after leaving a group. |
 *
 * ### Best Practices
 * - Keep POI targets as direct descendants when possible to reduce grouping ambiguity.
 * - Targets may update `x`/`y` every animation frame; grouping stays stable as long as the horizontal gap between targets does not oscillate across the enter/exit band faster than the group lifecycle delays (~0.5s). Smooth noisy input coordinates or widen the enter/exit band to compensate.
 * - Avoid adding non-POI interactive wrappers inside the layer unless needed, as layer observers track POI-related descendants.
 *
 * ### Example
 * ```html
 * <obc-poi-layer label="Targets" overlapMode="grouping" debug>
 *   <obc-poi-data x="180" y="110"></obc-poi-data>
 *   <obc-poi-data x="205" y="90"></obc-poi-data>
 *   <obc-poi-data x="230" y="100"></obc-poi-data>
 * </obc-poi-layer>
 * ```
 *
 * @availableWhen joinWhileExpanded overlapMode==grouping
 * @availableWhen internalSwapping overlapMode==grouping
 * @slot - Default slot for POI targets and optional POI groups.
 * @fires {CustomEvent<{height:number,label:string}>} layer-resize - Fired when the layer height changes.
 * @fires {CustomEvent<{clusters:Poi[][],front:Poi[],behind:Poi[],pregrouped:Poi[]}>} grouping-change - Fired when grouping membership or overlap state changes. Bubbles and is composed.
 * @fires {Event} layer-selection-changed - Fired when the layer's `isSelected` state changes. Bubbles.
 * @experimental
 */
@customElement('obc-poi-layer')
export class ObcPoiLayer extends LitElement {
  /**
   * Manual slot assignment lets the layer place consumer-owned targets into
   * shadow-internal auto-group chrome (and back) without ever re-parenting
   * them: grouping only changes which internal slot a target is assigned to.
   */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    slotAssignment: 'manual',
  };

  @property({type: String}) label = '';
  @property({type: Boolean}) debug = false;
  @property({type: String}) overlapMode: OverlapMode = OverlapMode.Grouping;
  @property({type: Boolean, attribute: 'is-selected'})
  isSelected = false;
  @property({type: Boolean, attribute: 'join-while-expanded'})
  joinWhileExpanded = false;
  @property({type: Boolean, attribute: 'internal-swapping'})
  internalSwapping = false;

  @query('.wrapper') private wrapper?: HTMLElement;

  private resizeObserver?: ResizeObserver;
  private targetResizeObserver?: ResizeObserver;
  private lastHeight = 0;
  private isGrouping = false;
  private lastGroupingSignature = '';
  private groupingIds = new WeakMap<Poi, number>();
  private nextGroupingId = 1;
  private targetObservers = new Map<Poi, MutationObserver>();
  private targetSizeElements = new Map<Poi, HTMLElement>();
  private groupingRaf = 0;
  private heightRaf = 0;
  private groupRemovalTimers = new WeakMap<HTMLElement, number>();
  private exitLockTimers = new Map<HTMLElement, number>();
  private layerMutationObserver?: MutationObserver;
  private autoGroupCollapseTimeout = 0;
  private crossingModeRaf = 0;
  private cachedCrossingTargets: Poi[] = [];
  private crossingTargetsDirty = false;
  private crossingOrder: Poi[] = [];
  private crossingLastEffectiveX = new Map<Poi, number>();
  private previousPositions = new Map<Poi, number>();
  private lastOffsets = new Map<Poi, number>();
  private static readonly GROUP_LAYER_HOOK_ATTR = 'data-in-poi-layer';
  private handleSlotChange = () => {
    this.updateTargetObservers();
    this.scheduleGrouping();
    this.scheduleLayerHeightUpdate();
  };
  private handleCollapseFinished = () => {
    this.scheduleGrouping();
  };

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasUpdated) return;
    this.setupResizeObserver();
    this.setupTargetResizeObserver();
    this.setupLayerMutationObserver();
    this.updateTargetObservers();
    this.scheduleGrouping();
    this.scheduleLayerHeightUpdate();
    this.addLayerEventListeners();
    const slot = this.shadowRoot?.querySelector('slot');
    slot?.addEventListener('slotchange', this.handleSlotChange);
  }

  override firstUpdated() {
    this.crossingTargetsDirty = true;
    this.setupResizeObserver();
    this.setupTargetResizeObserver();
    this.setupLayerMutationObserver();
    this.updateTargetObservers();
    this.scheduleGrouping();
    this.scheduleLayerHeightUpdate();
    const slot = this.shadowRoot?.querySelector('slot');
    slot?.addEventListener('slotchange', this.handleSlotChange);
    requestAnimationFrame(() => {
      this.updateTargetObservers();
      this.scheduleLayerHeightUpdate();
    });
    this.addLayerEventListeners();
  }

  private handlePoiDataLayoutChange = () => {
    this.scheduleGrouping();
    this.scheduleLayerHeightUpdate();
  };

  private handleGroupExpand = (event: CustomEvent<{expand: boolean}>) => {
    const group = event.target as HTMLElement;
    if (!group?.tagName?.toLowerCase().includes('group')) return;
    if (group.hasAttribute('data-exiting')) return;

    const targets = this.getAllTargets();
    const groupedTargets = new Set<Poi>(this.getGroupTargets(group));
    if (groupedTargets.size === 0) return;

    if (event.detail.expand) {
      targets.forEach((target) => {
        if (!groupedTargets.has(target)) {
          const nextValue = this.resolveTargetValue(target, true);
          target.value = nextValue;
          if (nextValue === PoiDataValue.Overlapped) {
            this.applyStandaloneVisualState(target, true);
          } else {
            this.clearStandaloneVisualState(target);
          }
        }
      });
    }
  };

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeLayerEventListeners();
    const slot = this.shadowRoot?.querySelector('slot');
    slot?.removeEventListener('slotchange', this.handleSlotChange);
    this.resizeObserver?.disconnect();
    this.targetResizeObserver?.disconnect();
    this.layerMutationObserver?.disconnect();
    this.targetObservers.forEach((observer) => observer.disconnect());
    this.targetObservers.clear();
    this.targetSizeElements.clear();
    if (this.groupingRaf) {
      cancelAnimationFrame(this.groupingRaf);
      this.groupingRaf = 0;
    }
    if (this.crossingModeRaf) {
      cancelAnimationFrame(this.crossingModeRaf);
      this.crossingModeRaf = 0;
    }
    this.previousPositions.clear();
    if (this.heightRaf) {
      cancelAnimationFrame(this.heightRaf);
      this.heightRaf = 0;
    }
    this.exitLockTimers.forEach((timerId) => window.clearTimeout(timerId));
    this.exitLockTimers.clear();
    if (this.autoGroupCollapseTimeout) {
      window.clearTimeout(this.autoGroupCollapseTimeout);
      this.autoGroupCollapseTimeout = 0;
    }
    this.buttonOffsetXResetRaf.forEach((rafId) => cancelAnimationFrame(rafId));
    this.buttonOffsetXResetRaf.clear();
    this.lastOffsets.clear();
    this.crossingLastEffectiveX.clear();
  }

  private addLayerEventListeners() {
    this.addEventListener(
      'obc-poi-data-layout-change',
      this.handlePoiDataLayoutChange as EventListener
    );
    this.addEventListener('expand', this.handleGroupExpand as EventListener);
    this.addEventListener(
      'collapse-finished',
      this.handleCollapseFinished as EventListener
    );
  }

  private removeLayerEventListeners() {
    this.removeEventListener(
      'obc-poi-data-layout-change',
      this.handlePoiDataLayoutChange as EventListener
    );
    this.removeEventListener('expand', this.handleGroupExpand as EventListener);
    this.removeEventListener(
      'collapse-finished',
      this.handleCollapseFinished as EventListener
    );
  }

  private setupResizeObserver() {
    if (typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        this.updateLayerHeight(entry.contentRect.height);
      }
    });
    if (this.wrapper) {
      this.resizeObserver.observe(this.wrapper);
      this.updateLayerHeight(this.wrapper.getBoundingClientRect().height);
    }
  }

  private setupTargetResizeObserver() {
    if (typeof ResizeObserver === 'undefined') return;
    if (this.targetResizeObserver) return;
    this.targetResizeObserver = new ResizeObserver(() =>
      this.scheduleLayerHeightUpdate()
    );
  }

  private scheduleLayerHeightUpdate() {
    if (this.heightRaf) return;
    this.heightRaf = requestAnimationFrame(() => {
      this.heightRaf = 0;
      this.syncLayerHeight();
    });
  }

  private syncLayerHeight() {
    if (!this.isConnected) return;
    const minHeight = this.getLayerMinHeight();
    const heightFloor = this.getLayerHeightFloor(minHeight);
    const targets = this.getAllTargets();
    if (targets.length === 0) {
      const nextHeight = heightFloor;
      this.style.setProperty('--obc-poi-layer-height', `${nextHeight}px`);
      this.updateLayerHeight(nextHeight);
      return;
    }
    const rects = new Map<Poi, DOMRect>();
    targets.forEach((target) => rects.set(target, this.getTargetRect(target)));
    let maxHeight = 0;
    rects.forEach((rect) => {
      const height = rect?.height ?? 0;
      if (Number.isFinite(height)) {
        maxHeight = Math.max(maxHeight, height);
      }
    });
    const nextHeight = Math.max(maxHeight, heightFloor);
    if (nextHeight <= 0) {
      this.style.setProperty('--obc-poi-layer-height', '0px');
      this.updateLayerHeight(0);
      return;
    }
    const roundedHeight = Math.round(nextHeight);
    this.style.setProperty('--obc-poi-layer-height', `${roundedHeight}px`);
    this.updateLayerHeight(roundedHeight);
  }

  private getLayerMinHeight(): number {
    const minHeightRaw = getComputedStyle(this).minHeight;
    const minHeight = Number.parseFloat(minHeightRaw);
    return Number.isFinite(minHeight) ? minHeight : 0;
  }

  private getLayerHeightFloor(minHeight: number): number {
    if (!this.hasAttribute('data-stack-inactive')) {
      return minHeight;
    }

    return Math.max(minHeight, this.lastHeight);
  }

  private updateLayerHeight(nextHeight: number) {
    const roundedHeight = Math.round(nextHeight);
    if (roundedHeight === this.lastHeight) return;
    this.lastHeight = roundedHeight;
    this.dispatchEvent(
      new CustomEvent('layer-resize', {
        detail: {
          height: roundedHeight,
          label: this.label,
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  private updateTargetObservers() {
    const targets = this.getAllTargets();
    const targetSet = new Set(targets);

    this.targetObservers.forEach((observer, target) => {
      if (!targetSet.has(target)) {
        observer.disconnect();
        this.targetObservers.delete(target);
      }
    });

    targets.forEach((target) => {
      if (this.targetObservers.has(target)) return;
      const observer = new MutationObserver(() => {
        this.scheduleGrouping();
        this.scheduleLayerHeightUpdate();
      });
      observer.observe(target, {
        attributes: true,
        attributeFilter: ['style', 'y', 'button-y'],
      });
      this.targetObservers.set(target, observer);
    });
    this.updateTargetSizeObservers(targets, targetSet);
  }

  private updateTargetSizeObservers(targets: Poi[], targetSet: Set<Poi>) {
    if (!this.targetResizeObserver) return;
    this.targetSizeElements.forEach((element, target) => {
      if (!targetSet.has(target) || !element.isConnected) {
        this.targetResizeObserver?.unobserve(element);
        this.targetSizeElements.delete(target);
      }
    });
    targets.forEach((target) => {
      const sizeElement = this.getTargetSizeElement(target);
      if (!sizeElement) return;
      const existing = this.targetSizeElements.get(target);
      if (existing === sizeElement) return;
      if (existing) {
        this.targetResizeObserver?.unobserve(existing);
      }
      this.targetResizeObserver?.observe(sizeElement);
      this.targetSizeElements.set(target, sizeElement);
    });
  }

  private getTargetSizeElement(target: Poi): HTMLElement | null {
    return target.getVisualElement(PoiDataVisualRectPreference.Size);
  }

  private isPoiLayerRelevantNode(node: HTMLElement): boolean {
    if (isPoi(node) || node.tagName.toLowerCase() === 'obc-poi-group')
      return true;
    return !!node.querySelector(`[${POI_ATTR}], obc-poi-group`);
  }

  private setupLayerMutationObserver() {
    this.layerMutationObserver?.disconnect();
    this.layerMutationObserver = new MutationObserver((mutations) => {
      let childListChanged = false;
      let relevant = false;
      for (const mutation of mutations) {
        if (mutation.type !== 'childList') continue;
        childListChanged = true;
        const nodes = [...mutation.addedNodes, ...mutation.removedNodes];
        for (const node of nodes) {
          if (
            node instanceof HTMLElement &&
            this.isPoiLayerRelevantNode(node)
          ) {
            relevant = true;
            break;
          }
        }
        if (relevant) break;
      }
      if (childListChanged) {
        this.syncSlotAssignments();
      }
      if (relevant) {
        this.updateTargetObservers();
        this.scheduleGrouping();
        this.scheduleLayerHeightUpdate();
        this.crossingTargetsDirty = true;
      }
    });
    this.layerMutationObserver.observe(this, {childList: true, subtree: true});
  }

  public requestGroupingUpdate() {
    this.scheduleGrouping();
    this.scheduleLayerHeightUpdate();
  }

  /* ---------- Manual slot assignment ---------- */

  private getMainSlot(): HTMLSlotElement | null {
    return (
      (this.shadowRoot?.querySelector('slot.main') as HTMLSlotElement | null) ??
      null
    );
  }

  /**
   * Assign every light-DOM child that is not currently placed in an
   * auto-group member slot to the main slot. With `slotAssignment: 'manual'`
   * nothing renders unless explicitly assigned, so this runs after render,
   * on child-list mutations, and after every grouping change.
   */
  private syncSlotAssignments() {
    const mainSlot = this.getMainSlot();
    if (!mainSlot) return;
    const groupAssigned = new Set<Node>();
    this.getAutoGroups().forEach((group) => {
      const slot = this.getAutoGroupMemberSlot(group);
      slot?.assignedNodes().forEach((node) => groupAssigned.add(node));
    });
    const mainNodes = Array.from(this.childNodes).filter(
      (node): node is Element | Text =>
        !groupAssigned.has(node) &&
        (node instanceof Element || node instanceof Text)
    );
    mainSlot.assign(...mainNodes);
  }

  /**
   * Called by an auto-created `obc-poi-group` after it removed a target from
   * its member slot, so the target immediately re-renders through the main
   * slot instead of disappearing until the next grouping pass.
   * @internal
   */
  public releaseAssignedTarget(_target: Poi) {
    this.syncSlotAssignments();
    this.requestGroupingUpdate();
  }

  /**
   * The auto-created `obc-poi-group` elements currently managed by this
   * layer. Auto groups are shadow-internal chrome (they never appear in the
   * consumer's light DOM); use this accessor — typically after a
   * `grouping-change` event — to reach them, e.g. to expand a group
   * programmatically.
   */
  public get autoGroups(): HTMLElement[] {
    return this.getAutoGroups();
  }

  private getAutoGroups(): PoiButtonGroupElement[] {
    return Array.from(
      this.shadowRoot?.querySelectorAll('obc-poi-group[data-auto-group]') ?? []
    ) as PoiButtonGroupElement[];
  }

  private getAutoGroupMemberSlot(group: HTMLElement): HTMLSlotElement | null {
    return group.querySelector(
      ':scope > slot.auto-group-members'
    ) as HTMLSlotElement | null;
  }

  /** The auto group a target is currently assigned into, if any. */
  private getAutoGroupOf(target: Poi): HTMLElement | null {
    const slot = target.assignedSlot;
    if (slot?.classList.contains('auto-group-members')) {
      return slot.parentElement;
    }
    return null;
  }

  /**
   * Members of a group in either mode: slot-assigned (shadow auto groups) or
   * light-DOM children (consumer-managed manual groups).
   */
  private getGroupMembers(group: ParentNode): Poi[] {
    if (group instanceof HTMLElement) {
      const slot = this.getAutoGroupMemberSlot(group);
      if (slot) {
        return slot.assignedElements().filter((el): el is Poi => isPoi(el));
      }
    }
    return Array.from(group.querySelectorAll(`[${POI_ATTR}]`)).filter(
      (node): node is Poi => isPoi(node)
    );
  }

  private scheduleGrouping() {
    if (this.overlapMode === OverlapMode.Crossing) {
      this.scheduleCrossingMode();
      return;
    }
    if (this.groupingRaf) return;
    this.groupingRaf = requestAnimationFrame(() => {
      this.groupingRaf = 0;
      this.updateGrouping();
    });
  }

  private scheduleCrossingMode() {
    if (this.crossingModeRaf) return;
    this.crossingModeRaf = requestAnimationFrame(() => {
      try {
        this.crossingModeRaf = 0;
        const shouldContinue = this.updateCrossingMode();
        if (
          this.overlapMode === OverlapMode.Crossing &&
          this.isConnected &&
          shouldContinue
        ) {
          this.scheduleCrossingMode();
        }
      } catch (error) {
        console.error('[poi-layer] Error in crossing mode:', error);
        this.crossingModeRaf = 0;
      }
    });
  }

  private updateCrossingMode(): boolean {
    if (this.crossingTargetsDirty) {
      this.cachedCrossingTargets = this.getAllTargets();
      this.crossingTargetsDirty = false;
    }
    const targets = this.cachedCrossingTargets;
    const buttonWidth = getTouchTargetSize(this);
    const minGap = getCssVarAsNumber(
      this,
      POI_CROSSING_MIN_GAP_VAR,
      buttonWidth + 4
    );
    const next = updateCrossingModeState({
      targets,
      buttonWidth,
      minGap,
      previousPositions: this.previousPositions,
      lastOffsets: this.lastOffsets,
      crossingOrder: this.crossingOrder,
      crossingLastEffectiveX: this.crossingLastEffectiveX,
    });
    this.previousPositions = next.previousPositions;
    this.crossingOrder = next.crossingOrder;
    return next.shouldContinue;
  }

  private getGroupingId(target: Poi): number {
    let id = this.groupingIds.get(target);
    if (id === undefined) {
      id = this.nextGroupingId++;
      this.groupingIds.set(target, id);
    }
    return id;
  }

  private notifyGroupingChange(
    clusters: Poi[][],
    frontTargets: Set<Poi>,
    behindTargets: Set<Poi>,
    preGrouped: Set<Poi>
  ) {
    const idsOf = (targets: Iterable<Poi>) =>
      Array.from(targets, (target) => this.getGroupingId(target)).sort(
        (a, b) => a - b
      );
    const signature = JSON.stringify({
      clusters: clusters.map((cluster) => idsOf(cluster)).sort(),
      front: idsOf(frontTargets),
      behind: idsOf(behindTargets),
      pre: idsOf(preGrouped),
    });
    if (signature === this.lastGroupingSignature) return;
    this.lastGroupingSignature = signature;
    this.dispatchEvent(
      new CustomEvent('grouping-change', {
        detail: {
          clusters: clusters.map((cluster) => [...cluster]),
          front: [...frontTargets],
          behind: [...behindTargets],
          pregrouped: [...preGrouped],
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  private toggleGroupLayerHook(group: HTMLElement, hasTargets: boolean) {
    if (hasTargets) {
      group.setAttribute(ObcPoiLayer.GROUP_LAYER_HOOK_ATTR, '');
    } else {
      group.removeAttribute(ObcPoiLayer.GROUP_LAYER_HOOK_ATTR);
    }
  }

  private updateGrouping() {
    if (this.isGrouping) return;
    this.isGrouping = true;
    try {
      const manualGroups = (
        Array.from(
          this.querySelectorAll('obc-poi-group')
        ) as PoiButtonGroupElement[]
      ).filter((group) => !group.hasAttribute('data-auto-group'));
      const manualGroupedTargets = new Set<HTMLElement>();
      manualGroups.forEach((group) => {
        const groupTargets = this.getGroupTargets(group);
        this.toggleGroupLayerHook(group, groupTargets.length > 0);
        groupTargets.forEach((target) => manualGroupedTargets.add(target));
      });
      if (manualGroups.length > 0) {
        const anyExpanded = manualGroups.some(
          (group) => group.expand === true || group.collapsing === true
        );
        if (anyExpanded) {
          return;
        }
      }

      const targets = this.getAllTargets().filter(
        (target) =>
          !manualGroupedTargets.has(target) &&
          !target.hasAttribute('data-stack-returning')
      );

      const layerRect = this.getBoundingClientRect();
      const enterRaw = getComputedStyle(this).getPropertyValue(
        '--obc-poi-layer-overlap-enter'
      );
      const exitRaw = getComputedStyle(this).getPropertyValue(
        '--obc-poi-layer-overlap-exit'
      );
      const preRaw = getComputedStyle(this).getPropertyValue(
        '--obc-poi-layer-overlap-pre'
      );
      const behindRaw = getComputedStyle(this).getPropertyValue(
        '--obc-poi-layer-overlap-behind'
      );
      const parseThreshold = (raw: string, fallback: number): number => {
        const value = Number.parseFloat(raw);
        return Number.isFinite(value) ? value : fallback;
      };
      const enterThreshold = parseThreshold(enterRaw, 10);
      const exitThreshold = Math.max(
        parseThreshold(exitRaw, enterThreshold + 8),
        enterThreshold
      );
      const preThreshold = parseThreshold(preRaw, Math.max(enterThreshold, 16));
      const behindThreshold = parseThreshold(behindRaw, enterThreshold);

      const currentGroupByTarget = new Map<Poi, HTMLElement>();
      targets.forEach((target) => {
        const group = this.getAutoGroupOf(target);
        if (group) {
          currentGroupByTarget.set(target, group);
        }
      });

      const rects = new Map<Poi, DOMRect>();
      targets.forEach((target) => {
        rects.set(target, this.getTargetRectForGrouping(target, layerRect));
      });

      const thresholds: GroupingThresholds = {
        enterThreshold,
        exitThreshold,
        preThreshold,
        behindThreshold,
      };

      const {adjacency, behindAdjacency, preGrouped} = buildAdjacencyMaps(
        targets,
        rects,
        thresholds,
        currentGroupByTarget
      );

      const clusters = buildClusters(targets, adjacency);
      const behindClusters = buildClusters(targets, behindAdjacency);

      // Exiting groups are condemned: their members are already released and
      // a removal timer is running. Excluding them here keeps a new grouping
      // pass from re-disbanding them, which would reset the removal timer on
      // every pass and leak group chrome forever under continuous churn.
      const existingGroups = this.getAutoGroups().filter(
        (group) => !group.hasAttribute('data-exiting')
      );

      const frontTargets = new Set<Poi>();
      clusters.forEach((cluster) => {
        const front = this.getFrontTarget(cluster, rects);
        if (front) frontTargets.add(front);
      });

      const behindTargets = new Set<Poi>();
      behindClusters.forEach((cluster) => {
        const behind = this.getShortestTarget(cluster, rects);
        if (behind) behindTargets.add(behind);
      });

      const expandedAutoGroup = existingGroups.find(
        (group) => group.expand === true || group.collapsing === true
      );
      if (expandedAutoGroup) {
        const joined = this.joinWhileExpanded
          ? this.tryJoinExpandedGroup(
              expandedAutoGroup,
              targets,
              rects,
              enterThreshold
            )
          : null;
        if (joined) {
          // The geometric clusters predate the join; report the live groups.
          const liveClusters = existingGroups.map((group) =>
            this.getGroupMembers(group)
          );
          const liveFront = new Set<Poi>();
          liveClusters.forEach((cluster) => {
            const front = this.getFrontTarget(cluster, rects);
            if (front) liveFront.add(front);
          });
          behindTargets.delete(joined);
          preGrouped.delete(joined);
          this.notifyGroupingChange(
            liveClusters,
            liveFront,
            behindTargets,
            preGrouped
          );
        }
        return;
      }

      const remainingClusters = [...clusters];
      const keptGroups: HTMLElement[] = [];

      existingGroups.forEach((group) => {
        const children = this.getGroupMembers(group);
        const matchIndex = remainingClusters.findIndex(
          (cluster) =>
            cluster.length === children.length &&
            cluster.every((target) => children.includes(target))
        );
        if (matchIndex >= 0) {
          keptGroups.push(group);
          group.removeAttribute('data-exiting');
          group.setAttribute('data-visible', 'true');
          remainingClusters.splice(matchIndex, 1);
        } else {
          const front = this.getFrontTarget(children, rects);
          children.forEach((child) => {
            if (front && child === front) {
              child.setAttribute('data-front', 'true');
              child.setAttribute('data-front-exit', 'true');
            } else {
              child.removeAttribute('data-front');
            }
          });
          children.forEach((child) => {
            if (!front || child !== front) {
              child.setAttribute('data-exiting', 'true');
              this.startExitLock(child);
            } else {
              child.removeAttribute('data-exiting');
              child.removeAttribute('data-exit-lock');
            }
            child.removeAttribute('data-grouped');
            this.resetTarget(child);
          });
          group.removeAttribute('data-visible');
          group.setAttribute('data-exiting', 'true');
          // Release members back to the main slot — their DOM position never
          // changed, only the slot assignment does.
          this.getAutoGroupMemberSlot(group)?.assign();
          this.syncSlotAssignments();
          children.forEach((child) => {
            if (!front || child !== front) {
              child.getBoundingClientRect();
            }
          });
          const exitDelay = getCssVarAsNumber(this, EXIT_DELAY_MS_VAR, 140);
          window.setTimeout(() => {
            children.forEach((child) => {
              if (!front || child !== front) {
                child.removeAttribute('data-exiting');
              }
            });
          }, exitDelay);
          requestAnimationFrame(() => {
            this.scheduleGroupRemoval(group);
          });
        }
      });

      remainingClusters.forEach((cluster) => {
        const group = document.createElement('obc-poi-group');
        group.setAttribute('data-auto-group', 'true');
        group.setAttribute('data-position-mode', 'bottom');
        group.setAttribute('data-visible', 'true');
        (group as PoiButtonGroupElement).internalSwapping =
          !!this.internalSwapping;
        group.setAttribute(
          'position-vertical',
          `${this.getGroupPositionVertical(cluster, rects, layerRect, group)}px`
        );
        const memberSlot = document.createElement('slot');
        memberSlot.className = 'auto-group-members';
        group.appendChild(memberSlot);
        cluster.forEach((target) => {
          target.removeAttribute('data-grouped');
        });
        // The group lives in the layer's shadow root; members stay in the
        // consumer's light DOM and are slot-assigned into the group.
        this.wrapper?.appendChild(group);
        memberSlot.assign(...cluster);
        this.syncSlotAssignments();
        requestAnimationFrame(() => {
          cluster.forEach((target) =>
            target.setAttribute('data-grouped', 'true')
          );
        });
        keptGroups.push(group);
      });

      const groupedTargets = new Set<Poi>();
      keptGroups.forEach((group) => {
        this.getGroupMembers(group).forEach((child) => {
          groupedTargets.add(child);
        });
      });

      targets.forEach((target) => {
        if (!groupedTargets.has(target)) {
          const exitLocked = target.hasAttribute('data-exit-lock');
          target.removeAttribute('data-grouped');
          target.removeAttribute('data-joined-expanded');
          if (target.hasAttribute('data-front-exit')) {
            target.setAttribute('data-front', 'true');
            target.removeAttribute('data-pregrouped');
          } else if (frontTargets.has(target)) {
            target.setAttribute('data-front', 'true');
            target.removeAttribute('data-pregrouped');
          } else if (preGrouped.has(target) && !exitLocked) {
            target.removeAttribute('data-front');
            target.setAttribute('data-pregrouped', 'true');
          } else {
            target.removeAttribute('data-front');
            target.removeAttribute('data-pregrouped');
          }
          if (
            !exitLocked &&
            behindTargets.has(target) &&
            !frontTargets.has(target)
          ) {
            target.setAttribute('data-behind', 'true');
          } else {
            target.removeAttribute('data-behind');
          }
          if (exitLocked) {
            target.removeAttribute('data-pregrouped');
            target.removeAttribute('data-behind');
          }
          const isOverlapState = target.hasAttribute('data-behind');
          const nextValue = this.resolveTargetValue(target, isOverlapState);
          target.value = nextValue;
          if (nextValue === PoiDataValue.Overlapped) {
            this.applyStandaloneVisualState(target, true);
          } else {
            this.clearStandaloneVisualState(target);
          }
          this.resetTarget(target);
        } else {
          target.removeAttribute('data-behind');
          this.clearStandaloneVisualState(target);
        }
      });

      this.refreshGroupPositions(layerRect, rects);
      this.notifyGroupingChange(
        clusters,
        frontTargets,
        behindTargets,
        preGrouped
      );

      requestAnimationFrame(() => {
        targets.forEach((target) => target.removeAttribute('data-front-exit'));
      });

      this.scheduleLayerHeightUpdate();
    } finally {
      this.isGrouping = false;
    }
  }

  private tryJoinExpandedGroup(
    group: PoiButtonGroupElement,
    targets: Poi[],
    rects: Map<Poi, DOMRect>,
    enterThreshold: number
  ): Poi | null {
    const groupTargets = this.getGroupTargets(group);
    if (groupTargets.length === 0) return null;

    const groupTargetSet = new Set(groupTargets);
    const candidates = targets.filter(
      (target) =>
        !groupTargetSet.has(target) &&
        target.parentElement?.tagName.toLowerCase() !== 'obc-poi-group' &&
        this.getAutoGroupOf(target) === null
    );
    if (candidates.length === 0) return null;

    const useButtonRects = group.expand === true || group.collapsing === true;
    const groupCenters = groupTargets
      .map((target) =>
        useButtonRects ? this.getTargetRect(target) : rects.get(target)
      )
      .filter((rect): rect is DOMRect => !!rect)
      .map((rect) => rect.left + rect.width / 2);
    if (groupCenters.length === 0) return null;

    const leftMost = Math.min(...groupCenters);
    const rightMost = Math.max(...groupCenters);
    const groupCenter = (leftMost + rightMost) / 2;

    let bestCandidate: Poi | null = null;
    let bestGap = Number.POSITIVE_INFINITY;

    for (const candidate of candidates) {
      const candidateRect = useButtonRects
        ? this.getTargetRect(candidate)
        : rects.get(candidate);
      if (!candidateRect) continue;
      for (const member of groupTargets) {
        const memberRect = useButtonRects
          ? this.getTargetRect(member)
          : rects.get(member);
        if (!memberRect) continue;
        const overlapHeight =
          Math.min(candidateRect.bottom, memberRect.bottom) -
          Math.max(candidateRect.top, memberRect.top);
        if (overlapHeight <= 0) continue;
        const gap = Math.max(
          0,
          Math.max(candidateRect.left, memberRect.left) -
            Math.min(candidateRect.right, memberRect.right)
        );
        if (gap <= enterThreshold && gap < bestGap) {
          bestGap = gap;
          bestCandidate = candidate;
        }
      }
    }

    if (!bestCandidate) return null;

    bestCandidate.setAttribute('data-joined-expanded', 'true');

    const candidateRect = rects.get(bestCandidate);
    const candidateCenter =
      candidateRect?.left !== undefined
        ? candidateRect.left + candidateRect.width / 2
        : 0;
    const insertBefore = candidateCenter < groupCenter;

    const memberSlot =
      group instanceof HTMLElement ? this.getAutoGroupMemberSlot(group) : null;
    if (memberSlot) {
      const members = memberSlot
        .assignedElements()
        .filter((el) => el !== bestCandidate);
      memberSlot.assign(
        ...(insertBefore
          ? [bestCandidate, ...members]
          : [...members, bestCandidate])
      );
      this.syncSlotAssignments();
    } else if (insertBefore) {
      group.insertBefore(bestCandidate, groupTargets[0] ?? null);
    } else {
      group.appendChild(bestCandidate);
    }

    bestCandidate.setAttribute('data-grouped', 'true');
    bestCandidate.removeAttribute('data-behind');
    bestCandidate.removeAttribute('data-pregrouped');
    bestCandidate.value = this.resolveTargetValue(bestCandidate, false);
    this.clearStandaloneVisualState(bestCandidate);

    const touchRaw = getComputedStyle(group).getPropertyValue(
      '--maneuvering-components-poi-button-touch-target'
    );
    const touchSize = Number.parseFloat(touchRaw) || 0;
    if (touchSize > 0) {
      const touchTarget = `${touchSize}px`;
      bestCandidate.style.width = touchTarget;
      bestCandidate.style.minWidth = touchTarget;
      bestCandidate.style.height = touchTarget;
    }

    group.refreshExpandedLayout?.(true);
    return bestCandidate;
  }

  private applyStandaloneVisualState(target: Poi, overlap: boolean) {
    const isEnhanced = target.buttonType === ObcPoiButtonType.Enhanced;
    const size = getVisualTargetSize(this, isEnhanced, overlap);
    applyPoiVisualState(target, overlap, size);
  }

  private resolveTargetValue(target: Poi, overlap: boolean): PoiDataValue {
    if (overlap) {
      return PoiDataValue.Overlapped;
    }

    if (target.selected) {
      return PoiDataValue.Checked;
    }
    return PoiDataValue.Unchecked;
  }

  private clearStandaloneVisualState(target: HTMLElement) {
    clearPoiVisualState(target);
  }

  private refreshGroupPositions(
    layerRect?: DOMRect,
    rects?: Map<Poi, DOMRect>
  ) {
    const groups = [
      ...(Array.from(
        this.querySelectorAll('obc-poi-group')
      ) as PoiButtonGroupElement[]),
      ...this.getAutoGroups(),
    ];
    groups.forEach((group) => {
      const children = this.getGroupMembers(group);
      this.toggleGroupLayerHook(group, children.length > 0);
      const hasPositionAttr = group.hasAttribute('position-vertical');
      if (
        !group.hasAttribute('data-auto-group') &&
        !group.hasAttribute('data-position-mode')
      ) {
        group.setAttribute('data-position-mode', 'bottom');
      }
      const shouldSetPosition =
        group.hasAttribute('data-auto-group') || !hasPositionAttr;
      if (group.hasAttribute('data-auto-group')) {
        (group as PoiButtonGroupElement).internalSwapping =
          !!this.internalSwapping;
      }
      if (children.length > 0 && shouldSetPosition) {
        const layerBounds = layerRect ?? this.getBoundingClientRect();
        const rectMap =
          rects ??
          new Map(
            children.map((child) => [
              child,
              this.getTargetRectForGrouping(child, layerBounds),
            ])
          );
        group.setAttribute(
          'position-vertical',
          `${this.getGroupPositionVertical(children, rectMap, layerBounds, group)}px`
        );
      }
      group.updatePosition?.();
    });
  }

  private getGroupPositionVertical(
    targets: Poi[],
    rects: Map<Poi, DOMRect>,
    layerRect: DOMRect,
    group?: PoiButtonGroupElement
  ) {
    let maxBottom = Number.NEGATIVE_INFINITY;
    targets.forEach((target) => {
      const rect = rects.get(target) ?? target.getBoundingClientRect();
      maxBottom = Math.max(maxBottom, rect.bottom);
    });
    const baseBottom = maxBottom - layerRect.top;
    const isAutoGroup = group?.hasAttribute('data-auto-group') ?? false;
    const offsetRaw = getComputedStyle(this).getPropertyValue(
      '--obc-poi-layer-auto-group-offset-y'
    );
    let offset = Number.parseFloat(offsetRaw) || 0;
    if (isAutoGroup && this.closest('obc-poi-layer-stack')) {
      offset = 0;
    }
    return Math.round(baseBottom + offset);
  }

  private resetTarget(target: Poi) {
    if (typeof target.targetOffsetX === 'number') {
      target.setRuntimeHorizontalOffsets?.(target.buttonOffsetX, 0);
      if (!target.setRuntimeHorizontalOffsets) {
        target.targetOffsetX = 0;
      }
    }
    this.animateButtonOffsetXToZero(target);
    target.style.removeProperty('--obc-poi-target-offset-x');
    target.style.removeProperty('position');
    target.style.removeProperty('width');
    target.style.removeProperty('min-width');
    target.style.removeProperty('height');
    target.style.removeProperty('transform');
    target.style.removeProperty('--obc-poi-group-overlap-height');
    target.style.removeProperty('--obc-poi-group-overlap-shift');
  }

  private buttonOffsetXResetRaf = new Map<Poi, number>();

  private animateButtonOffsetXToZero(target: Poi) {
    const start = target.buttonOffsetX;
    if (!Number.isFinite(start) || Math.abs(start) < 0.5) {
      target.setRuntimeHorizontalOffsets?.(0, target.targetOffsetX);
      if (!target.setRuntimeHorizontalOffsets) {
        target.buttonOffsetX = 0;
      }
      return;
    }

    const existing = this.buttonOffsetXResetRaf.get(target);
    if (existing) {
      cancelAnimationFrame(existing);
    }

    const duration = 100;
    const startTime = performance.now();
    const step = (now: number) => {
      try {
        if (!target.isConnected) {
          this.buttonOffsetXResetRaf.delete(target);
          return;
        }
        const t = Math.min((now - startTime) / duration, 1);
        const eased = easeInOutQuad(t);
        const nextButtonOffsetX = start + (0 - start) * eased;
        target.setRuntimeHorizontalOffsets?.(
          nextButtonOffsetX,
          target.targetOffsetX
        );
        if (!target.setRuntimeHorizontalOffsets) {
          target.buttonOffsetX = nextButtonOffsetX;
        }
        if (t < 1) {
          this.buttonOffsetXResetRaf.set(target, requestAnimationFrame(step));
        } else {
          this.buttonOffsetXResetRaf.delete(target);
        }
      } catch (error) {
        console.error('[poi-layer] Error in button offset reset:', error);
        this.buttonOffsetXResetRaf.delete(target);
      }
    };

    this.buttonOffsetXResetRaf.set(target, requestAnimationFrame(step));
  }

  private scheduleGroupRemoval(group: HTMLElement) {
    const existing = this.groupRemovalTimers.get(group);
    if (existing) {
      window.clearTimeout(existing);
    }
    group.setAttribute('data-exiting', 'true');
    const removalDelay = getCssVarAsNumber(
      this,
      GROUP_REMOVAL_DELAY_MS_VAR,
      250
    );
    const timeoutId = window.setTimeout(() => {
      group.remove();
      this.groupRemovalTimers.delete(group);
    }, removalDelay);
    this.groupRemovalTimers.set(group, timeoutId);
  }

  private startExitLock(target: HTMLElement) {
    target.setAttribute('data-exit-lock', 'true');
    const existing = this.exitLockTimers.get(target);
    if (existing) window.clearTimeout(existing);
    const lockDuration = getCssVarAsNumber(
      this,
      EXIT_LOCK_DURATION_MS_VAR,
      500
    );
    const timeoutId = window.setTimeout(() => {
      target.removeAttribute('data-exit-lock');
      this.exitLockTimers.delete(target);
    }, lockDuration);
    this.exitLockTimers.set(target, timeoutId);
  }

  private getFrontTarget(targets: Poi[], rects?: Map<Poi, DOMRect>) {
    if (targets.length === 0) return null;
    let front = targets[0];
    let maxHeight = this.getTargetHeight(front, rects);
    targets.forEach((target) => {
      const height = this.getTargetHeight(target, rects);
      if (height > maxHeight) {
        maxHeight = height;
        front = target;
      }
    });
    return front;
  }

  private getTargetRect(target: HTMLElement): DOMRect {
    if (isPoi(target)) {
      return target.getVisualRect(PoiDataVisualRectPreference.Largest);
    }
    return target.getBoundingClientRect();
  }

  private getTargetRectForGrouping(
    target: HTMLElement,
    layerRect: DOMRect
  ): DOMRect {
    const rect = this.getTargetRect(target);
    const leftValue = getEffectivePoiX(target);
    if (!Number.isFinite(leftValue)) return rect;
    const width = rect.width || 0;
    const height = rect.height || 0;
    const left = layerRect.left + leftValue - width / 2;
    const top = layerRect.bottom - height;
    return new DOMRect(left, top, width, height);
  }

  private getTargetHeight(target: Poi, rects?: Map<Poi, DOMRect>): number {
    const targetY = Number.isFinite(target.y ?? NaN) ? (target.y ?? 0) : null;
    const yAttr = target.getAttribute('y');
    const yValue = Number.parseFloat(yAttr ?? '');
    const attrTargetY = !Number.isNaN(yValue) ? yValue : null;
    const buttonY =
      typeof target.buttonY === 'number' && Number.isFinite(target.buttonY)
        ? target.buttonY
        : null;
    const buttonYAttr = target.getAttribute('button-y');
    const buttonYValue = Number.parseFloat(buttonYAttr ?? '');
    const attrButtonY = !Number.isNaN(buttonYValue) ? buttonYValue : null;
    const logicalHeight = Math.max(
      targetY ?? 0,
      attrTargetY ?? 0,
      buttonY ?? 0,
      attrButtonY ?? 0
    );
    if (logicalHeight > 0) {
      return logicalHeight;
    }
    const rect = rects?.get(target) ?? this.getTargetRect(target);
    return rect.height;
  }

  private getShortestTarget(targets: Poi[], rects?: Map<Poi, DOMRect>) {
    if (targets.length === 0) return null;
    let shortest = targets[0];
    let minHeight = this.getTargetHeight(shortest, rects);
    targets.forEach((target) => {
      const height = this.getTargetHeight(target, rects);
      if (height < minHeight) {
        minHeight = height;
        shortest = target;
      }
    });
    return shortest;
  }

  private getAllTargets(): Poi[] {
    return Array.from(this.querySelectorAll(`[${POI_ATTR}]`)).filter(
      (node): node is Poi =>
        isPoi(node) && !node.hasAttribute('data-stack-selected')
    );
  }

  private getGroupTargets(group: ParentNode): Poi[] {
    return this.getGroupMembers(group);
  }

  override render() {
    return html`
      <div class="wrapper${this.debug ? ' debug' : ''}">
        ${
          this.debug
            ? html`<span class="debug-label">${this.label || 'Layer'}</span>`
            : nothing
        }
        <slot class="main"></slot>
      </div>
    `;
  }

  protected override updated(changedProperties: PropertyValues): void {
    if (changedProperties.has('isSelected')) {
      this.dispatchEvent(new Event('layer-selection-changed', {bubbles: true}));
    }
    this.syncSlotAssignments();
  }

  static override styles = unsafeCSS(componentStyle);
}

declare global {
  interface HTMLElementTagNameMap {
    'obc-poi-layer': ObcPoiLayer;
  }
}
