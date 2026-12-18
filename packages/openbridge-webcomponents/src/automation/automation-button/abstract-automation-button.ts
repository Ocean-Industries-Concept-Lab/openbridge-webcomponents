import {
  ObcValveHandle,
  ValveHandleState,
  valveHandleIcon,
} from './valve-handle.js';
import {
  HTMLTemplateResult,
  LitElement,
  TemplateResult,
  html,
  nothing,
} from 'lit';
import {property, queryAssignedElements} from 'lit/decorators.js';
import '../automation-button/automation-button.js';
import {
  AutomationButtonDirection,
  AutomationButtonHandlePosition,
  AutomationButtonHandleSize,
  AutomationButtonOrientation,
  AutomationButtonPositioning,
  AutomationButtonReadoutPosition,
  AutomationButtonSelfActuationLine,
  AutomationButtonState,
  AutomationButtonVariant,
} from '../automation-button/automation-button.js';
import {
  AutomationButtonReadoutStack,
  AutomationButtonReadoutStackSize,
  AutomationButtonReadoutStackValue,
} from '../../components/automation-button-readout-stack/automation-button-readout-stack.js';
import {
  ObcAlertFrameThickness,
  ObcAlertFrameType,
  ObcAlertFrameMode,
} from '../../components/alert-frame/alert-frame.js';
import {AlertType} from '../../types.js';
import '../automation-badge/automation-badge.js';
import {ObcAutomationBadgeType} from '../automation-badge/automation-badge.js';
import {CircularProgressMode} from '../../building-blocks/circular-progress/circular-progress.js';
import {
  AutomationButtonBadgeKind,
  AutomationButtonBadgeLayout,
  currentBadgeLayout,
} from './badge-layout.js';
import {
  AutomationBadgeSymbolOverride,
  automationBadgeType,
  currentBadgeSymbolOverride,
} from './badge-symbols.js';
import {BadgeSettingsController} from './badge-settings-controller.js';

export enum AutomationButtonBadgeAlert {
  None = 'none',
  Silence = 'silence',
  Shelved = 'shelved',
  Caution = 'caution',
  Warning = 'warning',
  Alarm = 'alarm',
  LevelCritical = 'level-critical',
  LevelHigh = 'level-high',
  LevelMedium = 'level-medium',
  LevelLow = 'level-low',
  LevelDiagnostic = 'level-diagnostic',
}

export enum AutomationButtonBadgeInterlock {
  None = 'none',
  Interlock = 'interlock',
  InterlockInhibit = 'interlock-inhibit',
  Simulation = 'simulation',
}

export enum AutomationButtonBadgeControl {
  None = 'none',
  Local = 'local',
  LocalOnly = 'local-only',
  Manual = 'manual',
  ManualOnly = 'manual-only',
  Auto = 'auto',
}

export enum AutomationButtonBadgeCommandLocked {
  None = 'none',
  CommandLocked = 'command-locked',
  Simulation = 'simulation',
}

export interface AutomationButtonReadoutValue {
  value: number;
  fractionDigits?: number;
  nDigits?: number;
  unit: string;
}

type BadgeCorner = keyof AutomationButtonBadgeLayout;

/**
 * Base class for the automation device buttons.
 *
 * Renders an `<obc-automation-button>` with the shared surface every device
 * button needs: the readout stack and its status row, the alert frame, the
 * circular progress indicator, and the four badge corners with their slots and
 * enum-driven fallbacks. Which badge goes in which corner follows the badge
 * layout (`badge-layout.ts`): control top-left, alert top-right, interlock
 * bottom-left and command-locked bottom-right unless the app or `badgeLayout`
 * moves them.
 *
 * ## Usage Guidelines
 *
 * Not registered as a custom element. A subclass supplies the device
 * rendering through `icon`, `_on` and `_variant`, and may add rows to the
 * readout stack through `extraReadouts` or `readoutValues`. `ObcAbstractAutomationButtonSquared`
 * and `ObcAbstractAutomationButtonMotorized` extend it further;
 * `obc-analog-valve` and `obc-digital-valve` extend it directly.
 *
 * ### Alert frame slots
 *
 * With `alert` set the button is wrapped in an `<obc-alert-frame>`, which shows
 * a custom icon, label and timer depending on `alertFrameType`. The slots keep
 * their `<obc-automation-button>` names, reach the frame for every
 * `positioning`, and are renamed on the way down (`alert-icon` -> `icon`, and
 * likewise for label and timer).
 *
 * | Slot Name    | Renders When...                                              | Purpose                                                                 |
 * |--------------|--------------------------------------------------------------|-------------------------------------------------------------------------|
 * | alert-icon   | `alert` and `showAlertIcon` and `alertFrameType` in [`large-side-flip`, `bottom-flip`, `top-flip`] | Custom icon shown in the alert frame flap, in addition to the alert category icon. |
 * | alert-label  | `alert` and `alertFrameType` in [`bottom-flip`, `top-flip`]  | Label text shown in the alert frame flap.                               |
 * | alert-timer  | `alert` and `alertFrameType` in [`bottom-flip`, `top-flip`]  | Timer / clock shown in the alert frame flap.                            |
 *
 * @property static - Draws the device as present with its state unknown: a grey button, and the static icon where the device has one.
 * @availableWhen readoutPosition showReadoutStack==true
 * @availableWhen showStatus showReadoutStack==true
 * @availableWhen readoutSize showReadoutStack==true
 * @availableWhen tag showReadoutStack==true
 * @property readoutValues - Values rendered as extra rows in the readout stack, each with a unit and optional digit counts.
 * @availableWhen readoutValues showReadoutStack==true
 * @property activated - Enables the activated background color, used to indicate that the button is activated/selected.
 * @availableWhen alertFrameType alert==true
 * @availableWhen alertFrameThickness alert==true
 * @availableWhen alertFrameStatus alert==true
 * @availableWhen alertFrameMode alert==true
 * @availableWhen showAlertCategoryIcon alert==true && alertFrameType in [SmallSideFlip, LargeSideFlip, BottomFlip, TopFlip]
 * @availableWhen showAlertIcon alert==true && alertFrameType in [LargeSideFlip, BottomFlip, TopFlip]
 * @property badgeLayout - Which badge kind each corner shows, on top of the app-wide layout set with `setAutomationBadgeLayout()`. A corner left out keeps the app-wide badge, `null` leaves it empty, and a badge moved here leaves the corner it came from.
 * @property badgeSymbolOverride - Letters that replace badge symbols on this device, per badge property and value, on top of the app-wide ones set with `setAutomationBadgeSymbolOverride()`; for example `{commandLocked: {simulation: 's'}}`. `null` brings the symbol back.
 * @property progress - Shows a progress indicator, used to indicate that an user action is in progress
 * @availableWhen progressMode progress==true
 * @availableWhen progressValue progress==true && progressMode in [determinate, progressiveIndeterminate]
 * @slot alert-icon - Custom icon shown in the alert frame flap (requires `showAlertIcon` and a flap variant that supports an icon).
 * @slot alert-label - Label text shown in the alert frame flap (`bottom-flip`/`top-flip`).
 * @slot alert-timer - Timer / clock shown in the alert frame flap (`bottom-flip`/`top-flip`).
 * @slot badge-top-right - Custom badge in the top-right corner (overrides `badgeAlert`).
 * @slot badge-top-left - Custom badge in the top-left corner (overrides `badgeControl`).
 * @slot badge-bottom-left - Custom badge in the bottom-left corner (overrides `badgeInterlock`).
 * @slot badge-bottom-right - Custom badge in the bottom-right corner (overrides `badgeCommandLocked`).
 */
export class ObcAbstractAutomationButton extends LitElement {
  @property({type: Boolean, attribute: false}) showReadoutStack: boolean = true;
  @property({type: Boolean}) static: boolean = false;
  @property({type: String}) readoutPosition:
    AutomationButtonReadoutPosition | undefined = undefined;
  @property({type: Boolean, attribute: false}) showStatus: boolean = true;
  @property({type: Boolean, attribute: false}) showStatusIcon: boolean = false;
  @property({type: String}) readoutSize: AutomationButtonReadoutStackSize =
    AutomationButtonReadoutStackSize.regular;
  @property({type: String}) tag: string | null = null;
  @property({type: Array, attribute: false})
  readoutValues?: AutomationButtonReadoutValue[];

  @property({type: String}) positioning: AutomationButtonPositioning =
    AutomationButtonPositioning.point;
  @property({type: Boolean}) activated: boolean = false;
  @property({type: Boolean}) alert: boolean = false;
  @property({type: String}) alertFrameType: ObcAlertFrameType =
    ObcAlertFrameType.SmallSideFlip;
  @property({type: String}) alertFrameThickness: ObcAlertFrameThickness =
    ObcAlertFrameThickness.Small;
  @property({type: String}) alertFrameStatus: AlertType = AlertType.Alarm;
  @property({type: String}) alertFrameMode: ObcAlertFrameMode =
    ObcAlertFrameMode.ackedActive;
  @property({type: Boolean, attribute: false}) showAlertCategoryIcon: boolean =
    true;
  @property({type: Boolean}) showAlertIcon: boolean = false;
  @property({type: Boolean}) progress: boolean = false;
  @property({type: String}) progressMode: CircularProgressMode =
    CircularProgressMode.indeterminate;
  @property({type: Number}) progressValue: number = 0;

  @property({type: String}) badgeControl: AutomationButtonBadgeControl =
    AutomationButtonBadgeControl.None;
  @property({type: String})
  badgeCommandLocked: AutomationButtonBadgeCommandLocked =
    AutomationButtonBadgeCommandLocked.None;
  @property({type: String}) badgeInterlock: AutomationButtonBadgeInterlock =
    AutomationButtonBadgeInterlock.None;
  @property({type: String}) badgeAlert: AutomationButtonBadgeAlert =
    AutomationButtonBadgeAlert.None;
  @property({attribute: false}) badgeLayout:
    AutomationButtonBadgeLayout | undefined = undefined;
  @property({attribute: false}) badgeSymbolOverride:
    AutomationBadgeSymbolOverride | undefined = undefined;

  constructor() {
    super();
    // Registers itself on the host; nothing else holds it.
    new BadgeSettingsController(this);
  }

  get icon(): TemplateResult {
    throw new Error('Method "icon" must be implemented in subclass');
  }

  get _on(): boolean {
    throw new Error('Method "_on" must be implemented in subclass');
  }

  get _variant(): AutomationButtonVariant {
    // @ts-expect-error - property should be defined in subclass
    return this.variant as AutomationButtonVariant;
  }

  get _orientation(): AutomationButtonOrientation {
    return AutomationButtonOrientation.horizontal;
  }

  get _direction(): AutomationButtonDirection {
    if ('direction' in this) {
      return this.direction as AutomationButtonDirection;
    }
    return AutomationButtonDirection.forward;
  }

  get extraReadouts(): AutomationButtonReadoutStack[] {
    return [];
  }

  /** Name of a device that can render with no text of its own. */
  get _accessibleName(): string | null {
    return null;
  }

  /** Whether the button is drawn grey; a subclass can add states of its own that are drawn the same way. */
  get _static(): boolean {
    return this.static;
  }

  get _handlePosition(): AutomationButtonHandlePosition {
    return AutomationButtonHandlePosition.none;
  }

  get _handleSize(): AutomationButtonHandleSize {
    return AutomationButtonHandleSize.regular;
  }

  get _handle(): HTMLTemplateResult | false {
    return false;
  }

  /** The given handle on this device's side, in the colours of its state. */
  protected renderValveHandle(
    handle: ObcValveHandle
  ): HTMLTemplateResult | false {
    let state = this._on ? ValveHandleState.on : ValveHandleState.off;
    if (this._static) {
      state = ValveHandleState.static;
    }
    return valveHandleIcon(
      handle,
      this._handlePosition,
      state,
      this._handleSize
    );
  }

  get _selfActuationLine(): AutomationButtonSelfActuationLine {
    return AutomationButtonSelfActuationLine.none;
  }

  @queryAssignedElements({slot: 'badge-top-right'})
  badgeTopRight!: HTMLElement[];
  @queryAssignedElements({slot: 'badge-top-left'})
  badgeTopLeft!: HTMLElement[];
  @queryAssignedElements({slot: 'badge-bottom-left'})
  badgeBottomLeft!: HTMLElement[];
  @queryAssignedElements({slot: 'badge-bottom-right'})
  badgeBottomRight!: HTMLElement[];

  protected get _readoutPosition(): AutomationButtonReadoutPosition {
    if (this.readoutPosition) {
      return this.readoutPosition;
    }
    return this._isVertical
      ? AutomationButtonReadoutPosition.left
      : AutomationButtonReadoutPosition.bottom;
  }

  /** True when the device sits on a vertical pipe, which puts the default readout on the left. */
  protected get _isVertical(): boolean {
    return (
      this._orientation !== AutomationButtonOrientation.horizontal ||
      ('vertical' in this && Boolean(this.vertical))
    );
  }

  private getBadgeSpacer(
    badges: Record<BadgeCorner, ObcAutomationBadgeType | null>
  ): boolean {
    if (!this.showReadoutStack) {
      return false;
    }

    const topLeft = this.badgeTopLeft.length > 0 || badges.topLeft !== null;
    const topRight = this.badgeTopRight.length > 0 || badges.topRight !== null;
    const bottomLeft =
      this.badgeBottomLeft.length > 0 || badges.bottomLeft !== null;
    const bottomRight =
      this.badgeBottomRight.length > 0 || badges.bottomRight !== null;
    if (this._readoutPosition === AutomationButtonReadoutPosition.top) {
      return topRight || topLeft;
    } else if (
      this._readoutPosition === AutomationButtonReadoutPosition.bottom
    ) {
      return bottomLeft || bottomRight;
    } else if (this._readoutPosition === AutomationButtonReadoutPosition.left) {
      return topLeft || bottomLeft;
    } else if (
      this._readoutPosition === AutomationButtonReadoutPosition.right
    ) {
      return topRight || bottomRight;
    }
    return false;
  }

  private handleBadgeSlotChange() {
    this.requestUpdate();
  }

  private getBadgeType(
    kind: AutomationButtonBadgeKind | null,
    symbolOverride: AutomationBadgeSymbolOverride
  ): ObcAutomationBadgeType | null {
    switch (kind) {
      case AutomationButtonBadgeKind.Control:
        return automationBadgeType(
          'control',
          this.badgeControl,
          symbolOverride
        );
      case AutomationButtonBadgeKind.Alert:
        return automationBadgeType('alert', this.badgeAlert, symbolOverride);
      case AutomationButtonBadgeKind.Interlock:
        return automationBadgeType(
          'interlock',
          this.badgeInterlock,
          symbolOverride
        );
      case AutomationButtonBadgeKind.CommandLocked:
        return automationBadgeType(
          'commandLocked',
          this.badgeCommandLocked,
          symbolOverride
        );
      default:
        return null;
    }
  }

  override render() {
    const readoutValues: AutomationButtonReadoutStackValue[] = (
      this.readoutValues ?? []
    ).map((value) => ({
      type: 'value',
      value: value.value,
      nDigits: value.nDigits ?? 0,
      fractionDigits: value.fractionDigits ?? 0,
      unit: value.unit,
      direction: 'none',
      icon: 'none',
    }));
    const readouts: AutomationButtonReadoutStack[] = [
      ...this.extraReadouts,
      ...readoutValues,
    ];
    const layout = currentBadgeLayout(this.badgeLayout);
    const symbolOverride = currentBadgeSymbolOverride(this.badgeSymbolOverride);
    const badges = {
      topLeft: this.getBadgeType(layout.topLeft, symbolOverride),
      topRight: this.getBadgeType(layout.topRight, symbolOverride),
      bottomLeft: this.getBadgeType(layout.bottomLeft, symbolOverride),
      bottomRight: this.getBadgeType(layout.bottomRight, symbolOverride),
    };

    return html`<obc-automation-button
      .state=${
        this._on ? AutomationButtonState.open : AutomationButtonState.closed
      }
      .readouts=${readouts}
      .tag=${this.tag}
      .accessibleName=${this._accessibleName}
      .showReadoutStack=${this.showReadoutStack}
      .readoutPosition=${this._readoutPosition}
      .readoutSize=${this.readoutSize}
      ?alert=${this.alert}
      .alertFrameType=${this.alertFrameType}
      .alertFrameThickness=${this.alertFrameThickness}
      .alertFrameStatus=${this.alertFrameStatus}
      .alertFrameMode=${this.alertFrameMode}
      .showAlertCategoryIcon=${this.showAlertCategoryIcon}
      .showAlertIcon=${this.showAlertIcon}
      ?progress=${this.progress}
      .progressMode=${this.progressMode}
      .progressValue=${this.progressValue}
      .variant=${this._variant}
      .direction=${this._direction}
      .orientation=${this._orientation}
      .hasBadgeSpacer=${this.getBadgeSpacer(badges)}
      .handlePosition=${this._handlePosition}
      .static=${this._static}
      .handleSize=${this._handleSize}
      .positioning=${this.positioning}
      .selfActuationLine=${this._selfActuationLine}
      ?activated=${this.activated}
    >
      ${this.icon}
      <slot name="alert-icon" slot="alert-icon"></slot>
      <slot name="alert-label" slot="alert-label"></slot>
      <slot name="alert-timer" slot="alert-timer"></slot>
      <slot
        name="badge-top-right"
        slot="badge-top-right"
        @slotchange=${this.handleBadgeSlotChange}
      >
        ${
          badges.topRight
            ? html`<obc-automation-badge
                .type=${badges.topRight}
              ></obc-automation-badge>`
            : nothing
        }
      </slot>
      <slot
        name="badge-top-left"
        slot="badge-top-left"
        @slotchange=${this.handleBadgeSlotChange}
      >
        ${
          badges.topLeft
            ? html`<obc-automation-badge
                .type=${badges.topLeft}
              ></obc-automation-badge>`
            : nothing
        }
      </slot>
      <slot
        name="badge-bottom-left"
        slot="badge-bottom-left"
        @slotchange=${this.handleBadgeSlotChange}
      >
        ${
          badges.bottomLeft
            ? html`<obc-automation-badge
                .type=${badges.bottomLeft}
              ></obc-automation-badge>`
            : nothing
        }
      </slot>
      <slot
        name="badge-bottom-right"
        slot="badge-bottom-right"
        @slotchange=${this.handleBadgeSlotChange}
      >
        ${
          badges.bottomRight
            ? html`<obc-automation-badge
                .type=${badges.bottomRight}
              ></obc-automation-badge>`
            : nothing
        }
      </slot>
      ${this._handle !== false ? this._handle : nothing}
    </obc-automation-button>`;
  }
}
