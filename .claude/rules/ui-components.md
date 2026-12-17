---
paths:
  - "packages/openbridge-webcomponents/src/components/**"
---

<!-- GENERATED FILE — DO NOT EDIT.
     Source: docs/agents/ui-components.md
     Regenerate: npm run agents:sync -w packages/openbridge-webcomponents -->

# UI Components Instructions

These instructions apply to all general UI components: buttons, cards, forms/inputs, feedback indicators, navigation, menus/overlays, tables, and utility components.

## Architecture

All UI components extend `LitElement` directly — there are no shared base classes or helper mixins. Each component is fully self-contained with its own variants, enums, events, and styles.

## Elevation Variants via `@mixin style`

> Full reference: [IMPLEMENTATION_GUIDELINES.md § PostCSS](../../IMPLEMENTATION_GUIDELINES.md#-postcss)

Most interactive components support elevation variants (`flat`, `normal`, `raised`, `amplified`, `indent`, `selected`). Apply them with the PostCSS mixin:

```css
.wrapper {
  @mixin style style=flat visibleWrapperClass=.visible-wrapper;
  color: var(--on-flat-active-color);
}

.wrapper.variant-raised {
  @mixin style style=raised visibleWrapperClass=.visible-wrapper;
  color: var(--on-raised-active-color);
}
```

- Always specify `visibleWrapperClass` — it targets the inner visual element that receives border/background styles
- The outer wrapper is the touch target (transparent); the inner `.visible-wrapper` is the visual target (styled)
- Use variant-specific color variables: `--on-flat-active-color`, `--on-normal-active-color`, `--on-raised-active-color`, etc.
- Interactive state colors follow `--{variant}-{state}-background-color` / `--{variant}-{state}-border-color` (see full convention in IMPLEMENTATION_GUIDELINES.md)
- Use `noClick` for display-only sub-parts that need colors but no interactivity

## Alert flashing

Alert frame, alert icon and alert button flash on one tempo table (#1224):
fast 400/400, slow 1200/400, very-slow 2800/400 ms on/off. The table lives in
`src/palettes/blinking.ts` and nowhere else.

- `resolveFlashingSpeed(speed, type, phase)` in `src/alert-severity.ts` is the
  only place that maps an alert type to a tempo. Components map acknowledged
  to `fixed` before calling it. The experimental components take the tempo
  from the alert standard instead ([`alerts.md`](../../docs/agents/alerts.md)).
- Components never call `el.animate` themselves: `FlashingController(host,
() => host.resolvedFlashingSpeed)` (`src/palettes/flashing-controller.ts`)
  installs one animation per host and owns connect/disconnect. CSS reads
  `--flash-<tempo>-on/off` through a `flash-<tempo>` class.
- Every animation starts at document time 0, so all elements light up
  together; do not add per-element delays.
- The frame's stroke is centred on the frame edge (`outline-offset` of minus
  half the width), so frames on touching components share one edge, and the
  flash grows it 1 px on each side. Place the frame box on the edge to frame;
  never offset it by half a stroke.
- The rectified frame is an SVG overlay (`svg.dash`, one `roundedRectPath`
  stroke on the wrapper edge, `stroke-dasharray: 12 6`) because CSS outlines
  have no dash array. The flash animates `stroke-width` on that one path; a
  second, wider path has longer corner arcs and its dashes drift around the
  frame. Geometry is measured from the wrapper, never derived from props.
- Visual tests park all Web Animations at 100 ms (see `testing-visual.md`),
  so flashing stories snapshot the on state.

## Alert button layers

`obc-badge` → `obc-alert-counter-item` → `obc-alert-button-item` →
`obc-alert-button`, the nesting of the Figma Alert counter item, Alert
button item and Alert button (#1236).

- `obc-alert-button-item` draws the bell, the counter and the global
  counter, and holds the alert button's `FlashingController`.
  `obc-alert-button` forwards its properties to the item, the global counter
  and its `globalCounterType` included (a flat button drops it), and adds the
  silence button and the breakpoints; it never draws a bell of its own.
- The experimental family takes no `AlertType`. `obc-alert-button-experimental`
  (bell, count, silence button) and `obc-alert-global-counter-experimental`
  (counts, neutral bell and total as one button, silence button) draw their
  own bells, share `alert-button-experimental.css` and the silence button and
  window width of `alert-button-experimental-parts.ts`, and render no
  `obc-alert-button-item`. The counts are
  `obc-alert-counter-item-experimental` entries, each a glyph (`badge`, a
  shape of `src/alert-shapes.ts`, or a template) in an `AlertPaletteColor`,
  shown in the order given, 0 included ([`alerts.md`](../../docs/agents/alerts.md), #1473).
- `globalCounterType` is the counter item's `type`, the Figma Alert counter
  item's `Type` axis: `badges` or `alert-level` (the Unacked type is #1237).
  The shelved count is a neutral badge with the `timer-2` icon in both types,
  the icon the Figma counter swaps into its shelved badges, and the flat large
  badge draws its icon in a `min-size-large` box, as the Alert level counter
  binds it (#1389).
- The item's `icon` slot replaces the bell and switches flashing off, since
  the flash cross-fades two bells; `activated` draws the selected style for a
  button whose panel is showing (the CSS class is `selected`: the style
  mixin's own `activated` state has no selected tokens).
  `obc-diagnostic-button` is the item with `obi-diagnostic-badge` in that
  slot and a name of its own (#1396). Both forward `aria-expanded` to the
  inner button and derive nothing from `activated`: the consumer that wires
  the panel sets the two together, and a button that opens no panel stays
  silent about one.
- `obc-badge`'s host has `line-height: 0`. In a flex row the host holds the
  badge on a text line, and an icon-first badge has its baseline at the
  icon's foot, so the font's descent made its host 2 px taller and lifted it
  out of a row of number badges. A badge inline in text keeps its spacing and
  its place on the line.
- `rankAlertCounts(counts, combine)` in `src/alert-severity.ts` is the only
  per-severity count ranking, over the shared `AlertCounts` shape
  (`src/types.ts`); the tree navigation badges, the checkbox item badges and
  the counter item call it. A row that draws alert badges takes
  `AlertBadgeCounts`, the counts plus `combine`.
- A parent squares the item's end with `data-group-item-not-last` (see Data
  Attributes for Group Styling).
- `src/alert-shapes.ts` holds the badge shapes; `obc-badge` and the
  experimental counter both draw from it.
- Guarded by `alert-button-item.spec.ts`, `alert-counter-item.spec.ts`,
  `alert-button.spec.ts`, `alert-severity.spec.ts` and the specs of the three
  experimental elements.

## Alert lists, menu and page

The alert list, the alert menu and the small alert list page keep what a twin
would otherwise copy in shared code, so a twin overrides only its filtering.

- `ObcAlertListBase` holds the list's scrolling, motion and empty state;
  `obc-alert-list` adds only its `filter`.
- `obc-alert-menu` exposes `tabs`, `renderList` and `offersAckAll` hooks;
  `ObcAlertListPageSmallBase` holds the small page's action bar.
- Shared bases are plain `Obc*Base` classes with default hooks, never TS
  `abstract`: the React wrapper generator wraps every `LitElement` subclass,
  and its `createComponent` rejects an abstract class.
- The empty states share the `alert-list-empty` mixin.
- `obc-diagnostic-menu` is a sibling of the alert menu, not a subclass: a
  title row instead of tabs, `obc-message-menu-item` rows in an unfiltered
  `obc-alert-list`, and an ACK and a list button; it keeps the alert menu's
  box so the two line up under one bar (#1396).

## Slot Conventions

| Pattern                                      | Usage                                  |
| -------------------------------------------- | -------------------------------------- |
| `leading-icon`, `trailing-icon`              | Icon positions in buttons and inputs   |
| `icon`, `icon-left`, `icon-right`            | Generic icon containers                |
| `title`, `content`                           | Main content areas in cards and modals |
| `dialog-title`, `dialog-content`             | Dialog-specific content                |
| `cancel-label`, `done-label`, `option-label` | Action button labels in modals         |

Slot visibility is controlled by boolean properties (e.g. `showLeadingIcon`). Always check the property in the template before rendering the slot.

## Event Naming

- Name events with kebab-case: `close-click`, `cancel-click`, `value-change`, `selection-change`
- Always type events as `CustomEvent<DetailType>` with a dedicated type alias:
  ```ts
  export type ObcSliderValueEvent = CustomEvent<number>;
  ```
- Common event names: `click`, `change`, `close-click`, `cancel-click`, `done-click`, `option-click`
- Stop or declare the composed events of the components you render; they
  leave yours otherwise ([`jsdoc.md`](../../docs/agents/jsdoc.md), `npm run lint:events`).

## Enum Conventions

Each component defines its own variant enum — these are not shared across components:

```ts
enum ButtonVariant {
  normal = "normal",
  raised = "raised",
  flat = "flat",
}
```

- Use enums (not string literal unions) for `@property({type: String})` fields — enforced by ESLint rule `prefer-enum-over-string-literal-union`
- Enum values should match the CSS class names they map to

## Conditional argTypes in Stories

For properties that only apply to specific variants or modes, use Storybook's conditional controls:

```ts
argTypes: {
  mode: {
    control: {type: 'select'},
    if: {arg: 'type', eq: ProgressBarType.linear},
  },
}
```

Hide internal/computed properties from controls:

```ts
argTypes: {
  hasIconLeading: {table: {disable: true}},
}
```

## Disabled State

- All interactive components support a `disabled` boolean property
- Style with `:host([disabled])` selector in CSS
- Guard hover styles: `:host(:hover):not([disabled])`

## Data Attributes for Group Styling

Components that participate in grouped layouts (e.g. form items) use host data attributes set programmatically:

```css
:host([data-group-item-not-first]) .content-container {
  /* grouped styling */
}
:host([data-group-item-focused]) .wrapper {
  /* focused state in group */
}
```

These attributes are set by a parent component — do not set them internally.

## Button stacks

Button-shaped components join into one control through their corner options:
`segmentPosition` on `obc-button` (`start`, `middle`, `end`) and `cornerLeft`
/ `cornerRight` on `obc-icon-button` square the touching corners.
`obc-split-button` (an action and a menu) and `obc-stepper-box` (two actions
around a field) are the shipped stacks; a new one composes the same parts
rather than restyling a button.

- The halves of the split button disable separately (`primaryDisabled`,
  `dropdownDisabled`) and `disabled` still takes both, so an action the user
  may not take yet keeps its menu in use, for example to request the access
  the action needs (#1381).
- The dropdown glyph is the `dropdown-icon` slot with the chevron as fallback
  content: an empty slot reserves nothing, so it needs no boolean gate.
- Menu placement is explicit, never measured: `openTop` and `openLeft` each
  flip one axis of the default (below the button, extending right) and
  combine. Figma node 2633-8700 draws only the vertical pair; the horizontal
  one is a code-side option for a button at the right edge of its container.
- `obc-alert-subsystem-button` composes `obc-alert-subsystem-counter` (its
  frame stripped through `part="frame"`) and `obc-alert-counter-item` inside
  a native button, next to an `obc-icon-button cornerRight`; the halves
  disable separately like the split button's (#1396).

## Input fields

`obc-text-input-field` and `obc-number-input-field` wrap a native `<input>`
in a `<label>`: a click on the label text, unit or icon focuses the input
natively, and caret placement inside the value is the browser's. The number
field only cancels `pointerdown` on that chrome, so an unfinished edit keeps
its focus instead of committing (`number-input-field.spec.ts`, caret
placement). Focus removes the group separators; after a click on the value
it waits until the browser has placed the caret, then carries the caret over
to the ungrouped text, so the digits never move under the pointer first.
Never derive a caret position or a text width from glyph constants; the
centred number input sizes itself with `field-sizing: content`, and where
that is unsupported it fills the field, reading right-aligned rather than
pushing the value out of a narrow box.

## On-screen keyboards

`obc-keyboard-numeric` and `obc-keyboard-full` own the text in their field.
The numeric keyboard hands its string to the number field as
`displayOverride`, which the field shows as given and never clears: no digit
grouping, no reformatting on focus or blur, leading zeros kept. Setting it
back to `''` shows the formatted `value` again (`number-input-field.spec.ts`,
displayOverride).

- Every key cancels `mousedown` with `preventFocusLoss`
  (`internal/events.ts`), so a press leaves focus and the caret in the field.
- A key edits where the caret is, or over the selection (`internal/caret.ts`).
  The numeric keyboard does so only while its field has focus and appends
  otherwise. Its key rules are checked against the text the key would leave;
  a `validationPattern` takes their place, on the keys as in the field.
- The numeric minus key is drawn as a dash and types `-`, so `value` holds
  the minus `Number()` reads. A value given with a dash is still read.
- The field renders `inputmode="none"`: the device opens no on-screen
  keyboard over ours, and a physical keyboard still types. Turning the OS
  keyboard off in the system settings works too, but for every app and field.
- `autofocus` runs through `AutofocusController`
  (`internal/autofocus-controller.ts`): it focuses the host's field each time
  the host is added to the page, after the host's update, so a framework
  wrapper that sets the property just after inserting the element is read.
  A keyboard that stays on the page and is shown again needs `focus()`.
  `getUpdateComplete()` waits for the field, so both see it rendered.
- The numeric decimal key types `decimalSeparator` (`,` or `.`, the browser
  locale's when unset or empty), and the default placeholder and calculated
  results follow it. DONE and `=` calculate only an expression; a plain
  number stays as typed, because evaluating `0042` reads it as an octal
  number.

`keyboard-numeric.spec.ts` and `keyboard-full.spec.ts` pin all of this; the
`*-keyboard.spec.ts` files pin Escape.

## Pointer drags

`obc-start-stop-switch` and `obc-slide-button` move their thumb by the
`clientX` delta of the pointer, which is viewport px, and position it with a
CSS `left`/`right`, which an ancestor `zoom` scales again. The delta is
divided by `currentCSSZoom` and the track and thumb are measured with
`offsetWidth`, never `getBoundingClientRect()` (zoom-scaled), so offset,
widths, clamp and threshold share one coordinate space (#1371; both specs
drag at zoom 1, 1.687 and 0.75). `obc-slider` takes a ratio of two rect
values and needs no conversion.

## Checkbox lists

`obc-checkbox-item` rows are flat; depth is the numeric `level` (0 plain, 1
reserves the chevron slot, each level above adds one
`--ui-components-checkbox-nested-item-padding-left` spacer). The chevron is a
native button inside the row that fires `expand-toggle` and never flips
`expanded` itself. `obc-checkbox-list` owns the `hidden` attribute of its rows
and forwards its `hoverStyle` to them — consumers bind neither. The collapse
walk is `checkbox-list-visibility.ts`, guarded by its spec. Reserve `level`
for lists with expandable rows: a level above 0 always reserves the 48px
chevron slot, so flat lists such as the context menu's nested checkboxes keep
their own compact padding instead.

A row's trailing `alerts` badges are the navigation rows' badges: regular
`obc-badge`s from `rankAlertCounts`, drawn as given whether or not the row is
expanded. Totals are the consumer's, set per row as on the navigation menu: a
collapsed parent gets the total of the rows beneath it, an expanded one only
its own counts, switched on `expand-toggle`. Unlike
`obc-navigation-item-group`, the row never hides an expanded parent's badges,
since a parent can carry alerts of its own; `checkbox-item.spec.ts` pins the
rest.

## Soft dismiss (menus and overlays)

A panel that opens over content closes on a click outside and on `Escape`,
and that click does nothing else. `PopoverController`
(`src/internal/popover-controller.ts`) puts `popover="auto"` on the host,
keeps it in step with the host's `open` property, and holds a see-through
cover over the page while the panel is open (#1293).

Adopting it takes three things on the host: a `softDismiss` boolean, an `open`
boolean, and `@mixin soft-dismiss;` in the component CSS. `obc-brilliance-menu`
is the reference; its _Soft Dismiss_ story shows a trigger the app holds, and
`obc-user-menu`'s _Soft Dismiss From A Bar Button_ story a bar that reports
its button as an event. The consumer side is three bindings, and the
`@property softDismiss` text on every panel says so.

- `softDismiss` is opt-in because `[popover]` is `display: none` until shown.
  On by default it would hide every panel a consumer already positions and
  shows itself.
- The `@mixin soft-dismiss` reset is not optional. The UA sheet gives
  `[popover]` `inset: 0; margin: auto` plus a border, padding and a `Canvas`
  background, so without it the panel is re-centred with chrome around it. An
  outer-tree rule beats `:host` whatever its specificity, so a consumer's own
  anchor positioning still wins.
- When the panel closes for a reason other than `open` being set — a click
  on the cover, `Escape` — the controller writes `open` back to `false` and
  fires `close`. The browser only reports the change; the property and the
  event are the component's. A consumer mirroring that state in a button's
  `activated` flag listens for `close` rather than re-deriving it from its
  own flag.
- `popovertarget` does not cross shadow roots, so a trigger inside one
  component cannot declare a panel that lives in another tree. That is what
  `bindPopoverTrigger(trigger, panel)` is for. A bar that reports its buttons
  as events (`obc-top-bar`, `obc-integration-bar`) needs no binding: the
  consumer flips a flag of its own from the event, binds it to `open` and
  resets it on `close`. Toggling the panel's own `open` from that event gets
  out of step, since the controller has already mirrored the close into `open`;
  `popover-controller.spec.ts` pins the flag wiring against the integration
  bar, and `vue-demo`'s `window-handling.ts` is the app-side shape.
- The click outside is swallowed. The controller keeps a transparent cover
  (`part="backdrop"`) over the whole page while the panel is open, stacked
  just under it, so the first click only closes the panel and the page gets
  no hover or wheel either. A consumer that wants a tint styles
  `::part(backdrop)`; nothing else about it is a consumer's concern.
- The cover starts below the top bar: its `top` is `--topbar-height`,
  falling back to `--app-components-topbar-touch-target-size`. The bar stays
  usable while a panel is open, so moving between top-bar menus is one click;
  an app without a top bar sets `--topbar-height: 0`. A consumer's
  `::part(backdrop)` rule still wins over the cover's own styling.
- Because the bar is reachable, a second click on a panel's own button
  arrives after the browser has already closed the panel. `bindPopoverTrigger`
  remembers the state as the mouse goes down for exactly that reason; a
  consumer toggling its own flag from the button's event is fine as well,
  since the click arrives before `close` does. Reading `:popover-open` inside
  a click handler is the one thing that reopens the panel.
- Keyboard focus is not held in the panel — a `Tab` still moves into the
  page the mouse cannot reach.
- A panel that is only mounted while open keeps its `v-if`: mounting a menu
  eagerly also builds its contents, and in `vue-demo` that meant router links
  for routes that did not exist yet.

Four overlays still hand-roll dismissal, listed in #1293: `obc-split-button`
and `obc-readout`'s source picker each run a `window` `pointerdown` listener,
`obc-poi-group` renders a backdrop div, and `obc-navigation-item-group` has
nothing at all.

## Disclosure animation

The accordions slide their panel open on a `grid-template-rows: 0fr → 1fr`
track (#1291). It is the only technique that eases to content height in
Chromium, Firefox and WebKit alike: `interpolate-size: allow-keywords` is
Chromium-only, and a large `max-height` runs the easing against a number the
content never reaches, so a short panel finishes early and a tall one is cut
off. Follow it for any new collapsing component.

- The panel is **always rendered** — a panel that only exists while open has
  nothing to animate. `inert` on the panel, bound to the open state, is what
  keeps the collapsed content out of the tab order, the accessibility tree and
  find-in-page. It reaches slotted light-DOM content through the slot.
- **Keyboard availability is not a visual property.** `visibility: hidden` also
  removes content from the tab order, but transitioning it holds `visible` for
  the whole close, so for the length of the animation a Tab press lands on a
  control that is about to disappear, and focus falls to `<body>` when it does.
  Anything driven by the transition is the wrong switch; `inert` flips with the
  state instead, on the same render that starts the animation (#1291).
- **Three levels, not two.** The grid item can carry neither padding nor a
  border: padding holds the closed track open by its own height, and a border
  is left out of the open track and clipped off. So `.panel` owns the track,
  `.panel-inner` clips (`min-height: 0; overflow: hidden`), and the padded or
  framed element sits inside that.
- Anything else that changes with the state and would otherwise snap while the
  panel is still moving — the corner radii, the card surface, the chevron —
  transitions over the same duration. Components read it from
  `--_expand-duration`, aliased from the consumer-settable
  `--obc-accordion-expand-duration` so an ancestor can still set it.
- **Hand focus back before the panel goes inert.** The browser blurs whatever
  it makes inert, and focus lands on `<body>` two frames later — so a consumer
  collapsing a panel while a slotted control has focus loses the user's place
  and the next Tab starts from the top of the document. Both components move
  focus to their header in `willUpdate`, through `releaseFocusBefore()` in
  `internal/focus.ts`, which tries each fallback and checks whether focus
  actually left — a `disabled` header takes none, so the shadow wrapper carries
  `tabindex="-1"` as the last resort. The tabindex sits on the wrapper and never
  on the host, so a parent still controls the tab order. A spec per component
  pins both paths.
- `prefers-reduced-motion: reduce` drops every one of those transitions.
