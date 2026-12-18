---
paths:
  - "packages/openbridge-webcomponents/src/automation/**"
---

<!-- GENERATED FILE — DO NOT EDIT.
     Source: docs/agents/automation-components.md
     Regenerate: npm run agents:sync -w packages/openbridge-webcomponents -->

# Automation Components Instructions

These instructions apply to all automation schematic components: motorized devices (pump, motor, fan), valves, electrical components, line/pipe elements, tanks, readouts, and badges.

## Base Class Hierarchy

Choose the correct base class when creating a new automation device:

| Use case                      | Base class                                   | State properties                                                                                                                            |
| ----------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Motorized device (on + speed) | `ObcAbstractAutomationButtonMotorized`       | `turnedOn` (`on` is a deprecated alias), `speed` + `speedUnit` (default `%`) + `speedMaxDigits` (default 3); `speedInPercent` is deprecated |
| Binary on/off device          | `ObcAbstractAutomationButtonSquared`         | `turnedOn` (`on` is a deprecated alias)                                                                                                     |
| Analog device with value      | `ObcAbstractAutomationButton` + custom logic | `open`, `value` (0–100)                                                                                                                     |
| Position selector (shuffle)   | `ObcShuffleButtonBase`                       | `selectedPosition`, `vertical`; fires `position-selected` (see § Shuffle selectors)                                                         |
| HVAC tile (specialty tank)    | `ObcAbstractSpecialtyTank`                   | `medium`, `static`, `showIcon`, `tag`; tank-style `positioning`, `clickable`, `activated`, badges, alert                                    |
| Pure display (no button)      | `LitElement` directly                        | N/A                                                                                                                                         |

All button-based components share `ObcAbstractAutomationButton` as root, which provides: positioning, readout stacks, badges, alert frames, tags, and label direction.

> **Exception:** `obc-automation-tank` extends `LitElement` directly (not the abstract base) because its layout shell is fundamentally different (multi-cell readout/tag/halo grid, optional embedded `obc-gauge-trend`). It re-implements the alert-frame pattern locally — the shared properties and slots of § Alert frame properties — and overlays the `<obc-alert-frame>` inside its `.halo` wrapper so the ring hugs the bordered tank area only. The tank also adds `aria-live="polite" aria-atomic="true"` on its `.root` to announce slotted alert labels; the abstract base does not (yet) do this.

> **Device-named gauge presets:** `obc-gauge-generator` and
> `obc-gauge-motors-and-pumps` subclass `obc-gauge-proportional` (a navigation
> instrument) to bake a device icon and type axis — like the tank exception,
> they live in `src/automation/` but render on the watch stack;
> `docs/agents/watch-radial-instruments.md` owns their rendering rules.
> `obc-gauge-valve` is a direct `obc-watch` consumer in `src/automation/` for
> the same reason.

## Icon Rendering Pattern

Automation device icons use a **dual-slot** approach — both `icon` (primary color) and `icon-silhouette` (background shadow) must be rendered:

```ts
override get icon() {
  return html`
    <obi-pump-on usecsscolor slot="icon"></obi-pump-on>
    <obi-pump-on usecsscolor slot="icon-silhouette"></obi-pump-on>
  `;
}
```

Rules:

- Always include the `usecsscolor` attribute so CSS variable color overrides work
- Provide both horizontal and vertical icon variants when `this.vertical` is true
- Apply rotation via a wrapper `div` with `style="transform: rotate(90deg)"`, not on the icon itself
- Switch between on/off icon variants based on `this.turnedOn`
- A two-state device (`ObcAbstractAutomationButtonSquared`) keeps a `SquaredDeviceIcons` table per `alternativeIcon` and renders it with `renderDeviceIcon()`, which shows the `static` icon when `static` is set. Leave `static` out of an entry only when the icons file has no static symbol, and say so in a `TODO(designer)`

## State and Readout Getters

Subclasses expose state through getters that the base class reads during render:

```ts
get _on(): boolean { return this.turnedOn; }

override get extraReadouts(): AutomationButtonReadoutStack[] {
  return this.turnedOn
    ? [{type: 'state-on', value: 'On', hasIcon: this.showStatusIcon}]
    : [];
}
```

- `_on` maps the component's state to the base class's `open`/`closed` AutomationButtonState
- `extraReadouts` provides state-derived readout entries (On/Off, speed percentage, etc.)
- A state row (`On`, `Off`, `Open`, `Closed`) takes `hasIcon` from the base
  class's `showStatusIcon`, so the on/off symbol is hidden unless the
  application asks for it; `obc-gauge-valve` carries the same property
- Do not set readouts as properties — compute them from state
- The deprecated `on` is a plain field with no default that `willUpdate` copies
  into `turnedOn` whenever it is set. Keep it that way: the generated Vue
  wrapper writes every prop's value from element creation back on its second
  render, so a getter/setter alias would write `false` over `turnedOn`, and a
  `!changed.has('turnedOn')` guard would drop `<obc-pump on>` on the first
  render (`turned-on.spec.ts`)

## Enums

- **Variant enums are component-specific** — `MotorizedVariant`, `SquaredVariant`, `DigitalValveVariant`, etc. are NOT interchangeable
- Alternative icon enums (`FilterAlternativeIcon`, `LogicAlternativeIcon`, etc.) select between icon variants within one component
- Global enums shared across automation: `LineMedium`, `LineType`, `AutomationButtonDirection`, `AutomationButtonPositioning`, `AutomationButtonReadoutPosition`

## Line Components

Line/pipe components (`horizontal-line`, `vertical-line`, `corner-line`, etc.) render inline SVG with dynamic dimensions:

- Width/height calculated as `length * 24 + 1` (one grid unit = 24px)
- Use `lineWidth(lineType)` and `lineColor(medium)` helpers from `src/automation/index.ts`
- Stroke widths vary significantly by LineType: fluid=4, electric=2, air=10, connector=1
- viewBox must account for stroke width to prevent clipping

## Analog Valve SVG

Analog valves render inline dynamic SVG (not icon swapping):

- Handle rotation: `-(1 - value / 100) * 90` degrees
- Fill visualization uses clipPath that extends based on value percentage
- Use CSS variables for stroke/fill colors, not hard-coded values

## Shuffle selectors (hydraulic valves)

`obc-hydraulic-valve-4-3` and `obc-hydraulic-valve-x-2` extend `ObcShuffleButtonBase` (`src/automation/shuffle-button/`); `obc-hydraulic-check-valve` is display-only and reuses the same CSS for a single static slot. They are not anchored automation buttons: no `crossDecorator`, no badges, no readouts.

- **The box is 2n−1 slots.** The selected thumb always occupies the fixed center slot and the other thumbs keep their logical order on either side, so the host never changes size with the selection. `shuffle-layout.ts` holds the pure math; `shuffle-layout.spec.ts` pins it.
- **Selection is controlled.** A click or arrow key only fires `position-selected`; `selectedPosition` moves when the application sets it, so the symbol never shows a position the device has not reached. Stories wire the event back to the property so the control feels live.
- **Keyboard is the APG radio group pattern** — one tab stop on the selected thumb, arrow keys with wrap-around. The departures are listed in the base class JSDoc.
- **The base is a concrete class, not `abstract`.** The wrapper generators wrap every `LitElement` subclass and need a concrete constructor, like `ObcAbstractAutomationButton`.
- **`PositionSelectedDetail` is declared in each concrete component.** The wrapper generators resolve event types in the component's own module; importing it from the base leaves the Vue wrapper without an import.
- **`vertical` rotates the symbols −90°** so they follow a vertical flow path; the track and thumb geometry transpose.
- **Colors** come from the automation pipe/device tokens; sizes from the global touch/visual target tokens, so the components scale with `obc-component-size-*`.

## Tank rendering

`obc-automation-tank` is one interactive element with a nested layout, and most
of its invariants are invisible in the template.

- **The halo carries the surround.** The flat mixin paints border and
  background on the inner `.halo` through `visibleWrapperClass`, so hover,
  pressed and focus hug only the bordered area. Non-compact puts badges,
  readout and tag in a `.grid` inside the tank frame; compact is a fixed-size
  column flex where empty badge and tag cells collapse with `hidden` so the
  frame absorbs the space; static drops the separate readout cell and centres
  the readout inside the frame. The alert-frame overlay is the last child of
  `.halo`, so the ring covers every cell whatever collapsed.
- **Three root shapes, and only one of them is opaque.** `static` renders
  `<div role="img">` named by its tag — a device whose state is unknown.
  `clickable="false"` renders a plain `<div>` with **no** `role="img"` and no
  `aria-label`: it still shows live data, and either would collapse the
  readout into one name and hide the percent, value and tag. The default is a
  `<button>`. Same reasoning as the non-clickable branch of
  `obc-readout-list-item`. `aria-live="polite"` with `aria-atomic` stays on all
  three so an `alert` label is announced regardless of interactivity.
- **`activated` and `clickable` both go through the mixin.** The `activated`
  class sits on the interactive `.root` so the mixin paints `.halo` exactly as
  it paints hover and pressed; `.clickable` selects between the six-state flat
  variant and the `noClick` one that paints only the resting state. A `static`
  tank never counts as clickable. Same shape as `obc-elevated-card`'s
  `.not-clickable` split.
- **Static shows capacity, not percent.** A static tank means "present, state
  unknown", so a percent reading would be a claim it cannot make; the trend
  icon is dropped for the same reason. Consumers override the whole cell
  through the `readout` slot, or pass text through `max-value` / `unit`.
- **Bar mode renders the shared SVG bar**, the renderer gauge-trend uses for
  its side bar, so advice overlays behave the same in all three chart modes.
  The inner bar is always portrait — only the outer wrapper flips with
  `orientation` — and it mirrors gauge-trend's `fixedAspectRatio` with
  `scaleReferenceSize=384`, so fixed-pixel SVG primitives keep one on-screen
  size everywhere. Because `xMidYMid meet` scales the viewBox uniformly,
  `barThickness` is expressed in viewBox units, and the cross-axis size is
  picked as `cellWidth * 384 / cellHeight` so width-fit and height-fit match
  and no horizontal gutter appears. The advice column beside the bar is
  pixels, so its reserve is converted with the cell's own scale
  (`fixedAspectRatioScale`) before it comes off that cross-axis size.
- **Graph mode forwards the measured cell size** as gauge-trend's width and
  height, which it reads as an aspect-ratio reference; its own ResizeObserver
  then takes the wrapper's `clientWidth` and derives the height. Rendering
  waits for both measurements — a zero divides in the aspect-ratio maths on
  first paint.
- **The graph icon is the two-layer silhouette** used by
  `obc-automation-button`: a back layer painting an inherited SVG `stroke`
  halo and a front layer painting the fill through `color`. The icon follows
  `type` — energy-battery for a battery tank, the generic tank otherwise.
- **The atmospheric cap is one path scaled two ways** — 14px tall with 12px
  corners, 10px compact with 7px corners — with the curve Y-values scaled
  proportionally from the 18/12-tall Figma reference so the corners stay
  continuous. Horizontal reuses the vertical path inside
  `<g transform="translate(0 H) rotate(-90)">` with the viewBox swapped, and
  mirrors the cap end with CSS `scale`. Its stroke draws the curve and the
  outer edge only: the seam with `.middle` is a 1px CSS `border-top` so it
  pixel-snaps like the pressurized cap's border, where an SVG stroke would
  render thinner and blurrier.
- **`priority` is never forwarded imperatively.** Children take it through
  template bindings and propagate it in their own `updated()`. What the tank's
  `updated()` does re-attach is the chart-cell observer: that element is
  recreated when `chartMode` moves between bar and graph, and appears or
  disappears with `static` and `compact`.

## Specialty tanks (HVAC tiles)

`obc-heat-pump`, `obc-hydraulic-separator` and `obc-heat-exchanger` extend `ObcAbstractSpecialtyTank` (`src/automation/specialty-tank/`). Each subclass supplies four getters — `equipmentIcon`, `equipmentName`, `frame` (`rounded` box or `pressurized` silhouette with 8px domed caps) and `splitMode` (`vertical`, `horizontal`, `diagonal`) — and its own `:host` footprint CSS (152×96 for the heat pump, 56×142 for the other two).

- **The shell is the compact tank's.** Halo with the state-container padding, badge row, tank frame, tag; empty badge and tag cells collapse via `hidden` so the frame absorbs the space. `positioning` (`TankPositioning`, shared with the tank through `automation-tank/tank-positioning.ts`), `clickable`, `activated`, `static`, the four badge enums and the alert-frame API behave exactly as on `obc-automation-tank`, including the three root shapes (`<button>`, `<div>`, `<div role="img">`).
- **`medium` mirrors the Figma `has Medium` property** — `regular` is one grey area, `graphic` two grey halves, `medium` hot/cold halves; the fourth value, Static, is the `static` property. The "divider" is a 4px gap between two bordered halves, not a painted bar. Colours: `--instrument-frame-secondary-color` / `--border-outline-color` when grey, `--base-red-200` + `--base-red-300` and `--base-blue-200` + `--base-blue-300` when medium.
- **The diagonal split is one unit-viewBox SVG** with `preserveAspectRatio="none"` and non-scaling strokes, so borders and the gap keep their pixel widths at every aspect ratio. Keep it that way — a stretched viewBox with scaling strokes distorts them.
- **Stories share `specialty-tank-story-meta.ts`**; add a story there so all three tiles get it.

## Handles and readout position

A valve can carry a handle or actuator next to its symbol: `obc-digital-valve` and `obc-analog-valve` through `handle`, the pressure valves with a fixed pneumatic one. The art is in `automation-button/valve-handle.ts`, drawn for the `top` side; `obc-automation-button` turns it to `handlePosition`.

- **The colours follow the state:** `on`, `off`, or `static` when `static` is set. `renderValveHandle()` on the abstract base picks it, so a subclass only names the handle.
- **The room for a handle comes from one place** (`handleSpace` in `automation-button.ts`): flat symbols hold it in the touch target, on the readout's side the badge spacer holds it, and elsewhere the button box grows around it. A point button keeps the symbol on the anchor in all three.
- **`handleSize`** lives on the subclasses that have a handle. `small` puts the stem's end on the symbol's centre, as the design draws it on a bare symbol.
- **The handle's side follows the pipe:** the digital valve reads `flowDirection`, the analog valve `vertical`; top on a horizontal pipe, right on a vertical one, and `invertHandlePosition` takes the opposite side. The three-way valves have no handle yet: their free side is the readout's (#1418).
- **The default readout is below the symbol, or to its left on a vertical pipe** (`_isVertical`). Three-way valves put it on the side without a port.
- **The directional valves show no state row:** they act on their own, so the system has no open or closed state to report. Without a tag their button takes its name from `equipmentName`.
- **The handle line colours come from the palette export:** `--automation-symbol-off-line-color` and `--automation-symbol-static-line-color`, and `--on-line-color` for the on state, the short name the plugin gives `Color/Automation/Symbol/On-line-color` ([`figma-refresh.md`](../../docs/agents/figma-refresh.md) § Open).

## Alert frame properties

The abstract button base, `obc-automation-tank`, the specialty-tank base and `obc-transmitter` take one alert-frame API under the same names: the gate (`alert`, or `hasAlert` on the transmitter), `alertFrameType`, `alertFrameThickness`, `alertFrameStatus`, `alertFrameMode`, `showAlertCategoryIcon` and `showAlertIcon`, and the `alert-icon`, `alert-label` and `alert-timer` slots for the frame's flap, which the abstract button base does not forward yet. `obc-accordion-card` takes the same set behind `hasAlert`.

- A property added to one member goes to all of them, with its `@availableWhen` line and its story control; a member without it cannot show that state.
- The default `alertFrameType` follows the component: `small-side-flip` on the buttons and tanks, `regular` on the transmitter and the accordion card, whose frame wraps the whole element.
- Story controls come from `argTypesAlertFrame` (`components/alert-frame/alert-frame-storybook-helpers.ts`), which the abstract-button helpers spread.

## Storybook Conventions

- Use shared argTypes helpers: `argTypesAbstractAutomationButton`, `argTypesAbstractAutomationButtonMotorized`, `argTypesAbstractAutomationButtonPassiveSquare`
- Spread them into story meta: `argTypes: { ...argTypesAbstractAutomationButtonMotorized }`
- Use the `crossDecorator` for automation device stories
- Standard story exports: `OnVertical`, `OnHorizontal`, `OffVertical`, `OffHorizontal` for state × orientation combinations
- Title path: `'Automation/Automation Devices/{ComponentName}'`

## Badge Positioning

The abstract base exposes four **enum-driven** badge properties (defined in `abstract-automation-button.ts`) that render an `<obc-automation-badge>` in a corner slot. Each defaults to `None` (no badge); a non-`None` value resolves to a specific `ObcAutomationBadgeType`. The legacy `badge-top-*` / `badge-bottom-*` slots still work and override the enum default for backward compatibility.

| Property             | Enum                                 | Values                                                                                                                                       | Default corner |
| -------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `badgeControl`       | `AutomationButtonBadgeControl`       | `none`, `local`, `local-only`, `manual`, `manual-only`, `auto`                                                                               | top-left       |
| `badgeAlert`         | `AutomationButtonBadgeAlert`         | `none`, `silence`, `shelved`, `caution`, `warning`, `alarm`, `level-critical`, `level-high`, `level-medium`, `level-low`, `level-diagnostic` | top-right      |
| `badgeInterlock`     | `AutomationButtonBadgeInterlock`     | `none`, `interlock`, `interlock-inhibit`, `simulation`                                                                                       | bottom-left    |
| `badgeCommandLocked` | `AutomationButtonBadgeCommandLocked` | `none`, `command-locked`, `simulation`                                                                                                       | bottom-right   |

Badge spacer logic is computed from readout position and which badges are present (enum-resolved or slotted). Do not hard-code spacer visibility.

**The corners follow a badge layout** (`automation-button/badge-layout.ts`): a map from corner (`topLeft`, `topRight`, `bottomLeft`, `bottomRight`) to `AutomationButtonBadgeKind`. The app sets one for every device with `setAutomationBadgeLayout()`; a device's `badgeLayout` property changes single corners on top of it. A corner left out inherits, `null` empties it, and a kind moved to a new corner leaves the one it came from, so a badge never shows twice. The slots stay named by corner, so a slotted badge overrides whatever the layout puts there. A story that sets the global layout resets it in its `beforeEach` cleanup, or it leaks into the next snapshot.

`obc-automation-badge` also draws one capital letter (`letter-a` to `letter-z`) as text in the body font, sized to the outlines of the design; no badge enum has a letter value; a device shows one in place of a symbol through the symbol override below.

**A letter can replace a badge symbol** (`automation-button/badge-symbols.ts`): a map from badge property (`control`, `alert`, `interlock`, `commandLocked`) to a map from enum value to a letter, for example `{commandLocked: {simulation: 's'}}`. The app sets one for every device with `setAutomationBadgeSymbolOverride()`; a device's `badgeSymbolOverride` property adds or replaces letters value by value on top of it, and `null` brings the symbol back. The letter is drawn by the `letter-<x>` badge types, either case accepted; a `none` value never gets a badge. The buttons, `obc-automation-tank` and the specialty tanks all take the property and the global setter, and all map their enums through `automationBadgeType()` in the same module — add a new enum value there, not in a device. A story that sets the global override resets it in its `beforeEach` cleanup.

**Both app-wide values are `GlobalSetting`s** (`internal/global-setting.ts`, shared with the alert standard), and `BadgeSettingsController` (`automation-button/badge-settings-controller.ts`) holds a controller for each, so a device re-renders when either changes and comes back current after a change made while it was detached.

`obc-automation-tank` mirrors the same four properties and the same enum imports, but rendering happens inside its own `.badges` cell — the corner-slot model does not apply there. When adding a new button-based device, spread `argTypesAbstractAutomationButton` (or one of its variant-specific re-exports) into the story meta so the four select controls are exposed in Storybook (see `analog-valve.stories.ts` for the canonical pattern).

**Exception — the `obc-automation-button` primitive.** The badge enum API lives only on `ObcAbstractAutomationButton`. The underlying `obc-automation-button` element (`class ObcAutomationButton extends LitElement`) exposes only the four named slots (`badge-top-right`, `badge-top-left`, `badge-bottom-left`, `badge-bottom-right`) and has no `badgeControl`/`badgeAlert`/`badgeInterlock`/`badgeCommandLocked` properties. Do **not** spread `argTypesAbstractAutomationButton*` into `automation-button.stories.ts` — the toggles would be inert because the primitive cannot resolve enums to badges. Use the slot API directly there (see `ValveBadges` / `DamperBadges` for the pattern). The wrapper does the enum-to-badge resolution and projects `<obc-automation-badge>` into the primitive's slots.

## P&ID Anchor Point Model

All automation components are placed on a P&ID canvas using `position: absolute; left: Xpx; top: Ypx`. This places the element's **top-left corner** at the given coordinate. Each component then uses internal CSS to shift itself so that a meaningful **anchor point** aligns with that coordinate — the point where pipes connect.

The Storybook `crossDecorator` simulates this layout: it wraps the component in a `position: relative` container and places children at `position: absolute; top: 50%; left: 50%`, with optional crosshair lines to visualize the anchor.

Different components have different anchor points:

| Component type       | Anchor point            | Internal CSS technique                                                                                                                                                                                                                 |
| -------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Valve / pump / motor | Center of icon          | 0×0 `.point-wrapper` at anchor + negative offset by half touch-target size + `translateX(-50%)` for top/bottom positioning or `translateY(-50%)` for left/right positioning                                                            |
| Tank                 | Top-center of tank body | `translateX(-50%)` on `.outer` + `top: -20px` to skip badge area                                                                                                                                                                       |
| Line segments        | Left/top edge of line   | SVG typically drawn around the 24px grid center (for example x=12 or y=12) + visual offset by about half the grid to align to the host edge, with minor `±0.5px` stroke/viewBox adjustments and direction-specific shifts where needed |

**Do not change the centering transforms** on automation components without understanding the anchor point intent. The browser's element overlay (host box) will often appear offset from the visual content — this is intentional because the host box starts at the placement coordinate while the visual content is shifted to align the anchor.

## Open

- Shuffle selectors slide 100 ms on selection change; the Figma frames are WIP and specify no motion, so keep or remove is a designer call (#1171).
- The abstract button base does not pass on the alert flap slots, so the 19 devices cannot fill a flap (#1334).
- The analog valve's open symbol carries its own handle bar, turning with `value`; with `handle` set both show. Whether the bar stays, and whether 0 % takes the `twoway-analog-0` icon, is with the design side (#1416).
