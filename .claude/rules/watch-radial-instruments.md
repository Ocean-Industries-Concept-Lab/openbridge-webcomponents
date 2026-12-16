---
paths:
  - "packages/openbridge-webcomponents/src/navigation-instruments/watch/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/compass/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/compass-sector/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/heading/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/rudder/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/wind/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/pitch/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/roll/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/pitch-roll/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/pitch-roll-heave/**"
  - "packages/openbridge-webcomponents/src/building-blocks/single-axis-inclinometer/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/speed-gauge/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/gauge-radial/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/rot-sector/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/rate-of-turn/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/course-arrows/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/readout/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/watch-flat/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/compass-flat/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/rot-linear/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/azimuth-thruster/**"
  - "packages/openbridge-webcomponents/src/building-blocks/instrument-radial/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/current/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/gauge-proportional/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/pitch-roll-yaw/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/attitude/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/position-deviation/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/gnss-skyplot/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/speed-directions/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/top-view-propulsion/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/velocity-projection-plot/**"
  - "packages/openbridge-webcomponents/src/navigation-instruments/wind-propulsion/**"
  - "packages/openbridge-webcomponents/src/automation/gauge-valve/**"
  - "packages/openbridge-webcomponents/src/automation/gauge-generator/**"
  - "packages/openbridge-webcomponents/src/automation/gauge-motors-and-pumps/**"
---

<!-- GENERATED FILE — DO NOT EDIT.
     Source: docs/agents/watch-radial-instruments.md
     Regenerate: npm run agents:sync -w packages/openbridge-webcomponents -->

# Watch & Radial Instruments

These instructions apply to the circular/radial watch-based instrument system, including the core `obc-watch` renderer and all navigation instruments that use it.

> **⚠️ IMPORTANT: Interconnected Components**
>
> All components in this system are **tightly interconnected** and share the same rendering core:
>
> - `watch.ts` ↔ `instrument-radial.ts` ↔ `compass.ts` ↔ `heading.ts` ↔ `rudder.ts` ↔ `wind.ts` ↔ `speed-gauge.ts` ↔ `gauge-radial.ts` ↔ `azimuth-thruster.ts` ↔ `roll.ts` ↔ `rot-sector.ts`
>
> **When implementing a new feature or changing existing behavior:**
>
> 1. **Shared circular rendering belongs in `watch.ts`** - it is the single source of truth for anything more than one instrument draws. Genuinely component-specific logic stays local: `compass-sector` owns its bespoke FOV compression, and pitch/roll/pitch-roll/pitch-roll-heave own their coupled `buildFrame` contracts (see "Shared frame computation"). Do not move those into the shared renderer — doing so changes every other instrument.
> 2. Changes to `watch.ts` affect ALL instruments that use it
> 3. If adding a new visual element, add it to `watch.ts` as a configurable option, not to individual instruments
> 4. Navigation instruments are thin wrappers that configure `obc-watch` and add domain-specific overlays
> 5. `instrument-radial.ts` is a reusable building block that wraps `obc-watch` for generic gauge use cases
>
> **Before completing any change, verify:**
>
> - [ ] `watch.ts` has the core rendering logic
> - [ ] Helper modules (`tickmark.ts`, `advice.ts`, `label.ts`, etc.) are updated if needed
> - [ ] All consuming instruments still render correctly
> - [ ] ViewBox coordination is maintained across layers
> - [ ] Responsive scaling works at different sizes

## Architecture Overview

The watch-based instrument system follows a **core renderer + thin wrapper** pattern:

```text
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              watch.ts (obc-watch)                               │
│              (Core SVG renderer - shared circular rendering lives here)         │
│                                                                                 │
│  Renders:                                                                       │
│  • Circular rings (single/double/doubleThin/triple)                            │
│  • Setpoint indicator (triangle marker)                                        │
│  • Tickmarks (primary, secondary, main, textOnly)                              │
│  • Advices (caution/alert zones with patterns)                                 │
│  • Bar areas (filled arc segments)                                             │
│  • Needles (short bar indicators)                                              │
│  • Labels (N, E, S, W compass labels)                                          │
│  • Vessel images                                                               │
│  • Wind/current indicators                                                     │
│  • North arrow, crosshair, starboard/port indicators                           │
│                                                                                 │
│  Imports helper modules:                                                        │
│  • tickmark.ts - tickmark rendering & positioning                              │
│  • advice.ts - advice/caution zone rendering                                   │
│  • label.ts - compass label rendering                                          │
│  • vessel.ts - vessel image SVGs                                               │
│  • environment.ts - wind/current symbols                                       │
│  • setpoint.ts - setpoint indicator rendering                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    │                   │                   │
                    ▼                   ▼                   ▼
    ┌───────────────────────┐ ┌─────────────────┐ ┌─────────────────────────────┐
    │  instrument-radial.ts │ │  compass.ts     │ │  Other instruments:         │
    │  (Generic building    │ │  heading.ts     │ │  rudder.ts, wind.ts,       │
    │   block for gauges)   │ │  (Full-featured │ │  speed-gauge.ts, roll.ts,  │
    │                       │ │   compasses)    │ │  azimuth-thruster.ts, etc. │
    └───────────┬───────────┘ └────────┬────────┘ └──────────────┬──────────────┘
                │                      │                         │
                ▼                      │                         │
    ┌───────────────────────┐          │                         │
    │  gauge-radial.ts      │          │                         │
    │  rot-sector.ts        │          │                         │
    │  (Thin wrappers)      │          │                         │
    └───────────────────────┘          │                         │
                                       ▼                         ▼
                              ┌─────────────────────────────────────────────────┐
                              │  All instruments use <obc-watch> + overlay SVG  │
                              │  with matched viewBox for layer alignment       │
                              └─────────────────────────────────────────────────┘
```

### Key Principle: Logic in `watch.ts`, Instruments Stay Thin

- **`watch.ts`**: Owns the **shared** circular rendering, coordinate calculations and theming — anything more than one instrument draws. It is the source of truth for those. Component-specific logic stays local (see the exceptions above).
- **`instrument-radial.ts`**: Reusable building block that wraps `watch.ts` for generic radial gauges with configurable angle mapping.
- **Navigation instruments** (compass, heading, rudder, etc.): Thin wrappers that configure `obc-watch` and add domain-specific SVG overlays (arrows, needles, ROT indicators).

When adding new features or fixing bugs:

1. **First check if the logic belongs in `watch.ts`** - most visual changes should go here
2. Helper modules (`tickmark.ts`, `advice.ts`, etc.) handle specific rendering concerns
3. Navigation instruments should only handle: property declarations, domain-specific overlays, and value-to-angle mapping
4. Avoid duplicating rendering logic across instruments

### Shared sibling modules

- **`course-arrows/course-arrows.ts`** — HDG/COG arrow art
  (`HdgArrowStyle`: arrowHead, needle, vector, beamLine;
  `CogArrowStyle`: arrowHead, needle, vector, velocityVector), consumed by
  compass, heading and — via the deprecated `compass/arrow.ts` shim, which
  also carries the zoom `radiusOffset` — compass-sector. The new-style art is
  generated from Figma into `course-arrows-art.ts`; do not hand-edit its path
  data.
- **`readout/center-readout.ts`** — the center / below-strip readout cluster
  (`renderCenterReadouts()`, `resolveCompassCenterReadouts()`,
  `centerReadoutStyles`), consumed by compass, heading, compass-sector,
  pitch-roll, pitch-roll-heave, rate-of-turn, compass-flat and rot-linear. It
  reuses the existing `obc-readout` API only (closest match; no new typography
  knobs). Two arrangements via `CenterReadoutArrangement`:
  `primarySecondary` (default — first entry, one divider, then the rest side by
  side) and `stacked` (a divider between every entry, used by
  pitch-roll-heave's Pitch/Roll/Heave column). **The default must stay
  `primarySecondary`** — every other consumer depends on it.
- **Arc tick ladder** — `tickmark.ts`'s `arcTickmarks()` emits the `secondary`
  ladder that runs along an arc band (default interval 5°),
  skipping the arc centre (which carries its own `main` mark) and the ends
  (the rounded end cap already reads as a boundary). Shared by the
  inclinometer family: `single-axis-inclinometer` (pitch, roll), `pitch-roll`
  (both the full-watch and zoomed paths) and `pitch-roll-heave`. The zoomed
  paths must pass the **clamped** half-extent, not the requested one, so ticks
  never fall outside the band that is actually drawn.
- **`building-blocks/instrument-linear/instrument-linear.ts`** —
  `linearTickInterval(height, range, minSpacing = 16)` picks a 1-2-5 tick step
  whose on-screen spacing clears `minSpacing`, so a linear scale whose height
  is dictated by a surrounding layout keeps a readable density. It reproduces
  the intervals `obc-heave` hard-codes at its natural 336-unit height, which is
  what fixes the constant; `obc-heave` itself still uses its literals so its
  baselines do not move.
- **Track-bar recipe** — `obc-rate-of-turn`'s `hasTrackBar` composes existing
  `obc-watch` inputs only: `barAreas` (band fill) + `needles` (marker at the
  bar end) + sector `tickmarks` on the `double` face. `renderBars` applies
  its area cut mask only when `areas` exist, so band bars render reliably on
  full-circle faces.
- **`watch/secondary-lane.ts`** — the secondary value line helpers
  (`arcPath()`, `renderSecondaryLine()`) for the split band. The lane
  geometry constants (`BAND_INNER/OUTER_RADIUS`, `SECONDARY_LINE_WIDTH`,
  `LANE_DIVIDER_*`, `PRIMARY_SUBBAND_*`) live in `watch.ts` (re-exported
  here) because the watch's `splitBand` draws the lane chrome itself;
  consumers (`top-view-propulsion`, `gauge-proportional`) keep only their
  value graphics.
- **`watch/concentric-grid.ts`** — the polar reference grid the design calls
  `Watch-face-concentric`: evenly spaced rings, a centre circle and radial
  spokes, all in the watch's own coordinates and angle convention. Consumed by
  `pitch-roll-yaw` (4 spokes, no outer ring) and `gnss-skyplot` (8 spokes);
  the movement plot (Figma 23787-69676) is the next consumer. The Figma radii
  are 164 / 123 / 82 / 41 with a centre circle of 12, which is the usual
  4-unit inset from the code's 160 / 120 / 80 / 40 — the outermost division
  therefore lands exactly on `obc-watch`'s `single` inner ring, so consumers
  pass `hasOuterRing: false` rather than doubling that stroke. Spokes are
  emitted as diameters, half as many elements as spokes, so an even count
  leaves no seam at the centre.
- **Custom vessel images** — `watch/vessel.ts`. A `WatchVessel` is either a
  built-in silhouette (`vesselImage`) or `customImage`, a `VesselImageSrc`
  holding one image URL per palette. An image loaded by URL cannot read the
  palette variables, hence one per palette; `vesselImageSrcFor()` owns the
  fallback order for a missing one. Instruments expose it as
  `vesselImageSrc` (`vesselImageSideSrc` / `vesselImageForeSrc` on the
  inclinometers) and build the vessel with `vesselArt()`. Anything drawing
  one calls `renderVesselArt(art, palette)` with the palette from a
  `PaletteController` (`charthelpers/theme.ts`), which re-renders on a theme
  switch: `obc-watch`, the inclinometers' zoomed paths that draw the vessel
  themselves, `speed-directions`, and the instruments outside the core that
  draw one (`heave`, `draft-trim`, `depth-actual`, `depth-top-band` fed by
  `obc-depth`). `chart-object-vessel-button` is the one exception: its vessel
  is HTML, so it keeps its `vessel-image` slot instead.
- **Interval tick ladder** — `tickmark.ts`'s `buildIntervalTickmarks()` is
  the one value→tick implementation for interval-configured gauges
  (`instrument-radial`, `gauge-proportional`): primary/secondary/tertiary
  ladders deduplicated by value (`strongerTickmarkType`), optional zero
  tick, min/max end labels, and a `MAX_INTERVAL_TICKMARKS` runaway guard.
  Do not re-implement the ladder loop in a consumer.

---

## Layering & Stacking Pattern

All composite instruments use **CSS absolute positioning** to stack multiple SVG layers:

```css
.container {
  position: relative; /* Establishes positioning context */
  width: 100%;
  height: 100%;
}

.container > * {
  position: absolute; /* All children stack at same position */
  top: 0;
  left: 0;
  width: 100%; /* Fill entire container */
  height: 100%;
}
```

**Layer order** (bottom to top):

1. `<obc-watch>` - Base circular frame, rings, tickmarks, setpoint, advices, bars
2. `<svg>` overlay - Domain-specific elements (arrows, needles, ROT dots)

```text
┌─────────────────────────────────────────────────────────────────┐
│                     <div class="container">                     │
├─────────────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ LAYER 1: <obc-watch>                                      │  │
│  │ • Rings, tickmarks, advices, bars, setpoint, labels       │  │
│  │ • viewBox calculated from (176 + padding) * 2             │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              ▲                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ LAYER 2: <svg> overlay                                    │  │
│  │ • HDG/COG arrows, needles, ROT indicator                  │  │
│  │ • viewBox MUST MATCH obc-watch for alignment              │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## ViewBox Coordination Strategy

**Critical**: Multiple SVG layers with **MATCHING viewBox** values align perfectly when stacked.

### ViewBox Calculation in `watch.ts`

```typescript
const width = (176 + this.getPadding()) * 2; // e.g., (176 + 72) * 2 = 496
const height = width * (1 - this.clipTop / 100 - this.clipBottom / 100);
const top = -width / 2 + (width * this.clipTop) / 100;
const viewBox = `-${width / 2} ${top} ${width} ${height}`;
// Full circle: "-248 -248 496 496"
// Clipped 40% top (rudder): "-248 -49.6 496 297.6"
```

### Matching ViewBox in Consumer Instruments

Consumer instruments need the **same viewBox** for their overlay SVG — but do
**not** recompute it. Call `computeRadialFrame()` once per render and pass the
one result to both layers:

```typescript
// In compass.ts, heading.ts, etc.
const frame = computeRadialFrame({...});
return html`
  <obc-watch .arcFrame=${frame}></obc-watch>
  <svg viewBox=${frame.viewBox}>…</svg>
`;
```

Hand-mirroring the `(176 + padding) * 2` arithmetic in a consumer is what the
shared helper exists to prevent — the two layers drift the moment either side
changes. See [Shared frame computation](#shared-frame-computation-svghelpersradial-framets-issue-1021)
below, and `AGENTS.md` § 8 rule 15. The block above documents what `watch.ts`
does internally; it is not a recipe to copy.

### ViewBox Mismatch = Misalignment

```text
⚠️ If obc-watch uses: viewBox="-248 -248 496 496"
   And overlay uses:  viewBox="-200 -200 400 400"  ❌ WRONG!

   Result: Elements in smaller viewBox appear LARGER relative to the ring
```

---

## The 512-Based Coordinate System

Most SVG paths are designed around a **512 × 512 canvas** with center at **(256, 256)**:

```text
┌─────────────────────────────────────────────────┐
│              512 × 512 Canvas                   │
│   (0,0) ────────────────────────────────> X     │
│     │                                           │
│     │           (256, 256)                      │
│     │              CENTER                       │
│     │                ●                          │
│     ▼                                           │
│     Y                                           │
└─────────────────────────────────────────────────┘
```

To convert paths designed for this system to a **center-origin** viewBox, use:

```typescript
<g transform="translate(-256, -256)">
  <path d="M254.654 100.32C..." />  // Path with 256,256 as center
</g>
```

With rotation:

```typescript
<g transform="rotate(${angle}) translate(-256, -256)">
  <!-- Element rotates around center, then path coordinates work -->
</g>
```

---

## Key Radius Constants

Defined in `watch.ts`:

```typescript
export const OUTER_RING_RADIUS = 368 / 2; // 184 - Outermost circle
const RING2_RADIUS = 320 / 2; // 160 - Second ring
const RING3_RADIUS = 224 / 2; // 112 - Third ring (double type)
const RING3B_RADIUS = 272 / 2; // 136 - Thin double variant
const RING4_RADIUS = 176 / 2; // 88  - Innermost (triple type)
```

Use these constants when positioning elements at specific ring radii.

---

## Responsive Scaling

### Scale Factor Calculation

The `--scale` CSS variable enables pixel-perfect rendering at any size:

```typescript
private getScale({width, height}: {width: number; height: number}): number {
  const scale = Math.min(this.clientWidth / width, this.clientHeight / height);
  return scale;
}

// In render:
<svg style="--scale: ${scale}" ...>
```

### Scale-Aware Elements

**Text labels** maintain consistent visual size:

```css
.label {
  font-size: calc(12px / var(--scale)); /* Always ~12px visual size */
}
```

**Strokes** stay 1px regardless of zoom:

```typescript
stroke-width="1"
vector-effect="non-scaling-stroke"
```

---

## Clipping for Partial Gauges

For half-circle instruments like **rudder**:

```typescript
// In obc-watch
@property({type: Number}) clipTop: number = 0;     // Percent of height
@property({type: Number}) clipBottom: number = 0;

// ViewBox adjustment:
const height = width * (1 - this.clipTop/100 - this.clipBottom/100);
const top = -width/2 + (width * this.clipTop/100);
```

**Example - Rudder (40% top clipped):**

```text
Full viewBox:     "-224 -224 448 448"
Clipped viewBox:  "-224 -44.8 448 268.8"

     Full circle              Clipped (rudder)
   ┌─────────────┐
   │      ○      │  ←clip    ┌─────────────┐
   │     / \     │           │     ◠◡◠     │
   │    ○   ○    │    →      │  semicircle │
   │     \ /     │           └─────────────┘
   │      ○      │
   └─────────────┘
```

The overlay SVG must use the **same clipped viewBox** to align correctly.

**Note:** `clip{Top,Bottom,Left,Right}` are mutually exclusive with `zoomToFitArc`.
When zoom is on, the viewBox is derived from `computeZoomToFitArcFrame()` and all
four clips are ignored (both `obc-watch` and `obc-instrument-radial` zero them).
`clipLeft` / `clipRight` are the horizontal counterparts of `clipTop` / `clipBottom`,
used for quadrant (90°) sectors.

---

## Where to Make Common Changes

### 1. Setpoint Size/Position

Location: `watch.ts` → `renderSetpoint()` method

> **See `setpoint.md`** for the full setpoint architecture (design layer, mixin vs bundle, confirm animation, `cssSafeAngle()` short-path rotation, CSS transition pattern).

```typescript
// Triangle shape (SVG path) coming from svghelpers/setpoint.ts

// Radial position (distance from center):
<g transform="rotate(${this.angleSetpoint + 90}) translate(${-radius}, 0)...)">
//                                                         ↑
//                                               Change this for position
```

### 2. Labels Inside/Outside

Location: `watch.ts` → `tickmarksInside` property + `tickmark.ts`

```typescript
// In watch.ts
@property({type: Boolean}) tickmarksInside: boolean = false;

// In tickmark.ts - the `inside` parameter controls placement
const textRadius = textRadius + (3/scale + 3) * (inside ? -1 : 1);
```

### 3. Tickmark Dimensions

Location: `tickmark.ts` → `tickmark()` function

```typescript
if (size === TickmarkType.primary) {
  innerRadius = 328 / 2; // Where tickmark starts
  outerRadius = 368 / 2; // Where tickmark ends (long)
} else if (size === TickmarkType.secondary) {
  innerRadius = 328 / 2;
  outerRadius = 344 / 2; // Shorter
}
```

### 4. Ring Appearance

Location: `watch.ts` → `watchCircle()` method + `WatchCircleType` enum

```typescript
// Available types:
WatchCircleType.single; // One ring
WatchCircleType.double; // Two rings
WatchCircleType.doubleThin; // Two rings, thinner gap
WatchCircleType.triple; // Three rings (compass)
```

### 5. Advice/Caution Zones

Location: `advice.ts` → `renderAdvice()`, `renderAdvicePoint()` and
`renderAdviceArea()` place what `svghelpers/advice.ts` resolved; the colours,
caps and patterns are that layer's ([`advice.md`](../../docs/agents/advice.md)). `obc-watch`
draws the list as given and names its ids with `nextAdviceMaskId('watch')`.

### 6. Adding a New Overlay Element

1. Add property to `watch.ts` for configuration
2. Create render method in `watch.ts` (e.g., `renderMyElement()`)
3. Call it in `render()` method at appropriate layer position
4. Use existing constants for positioning (radii, angles)

---

## CSS Variables

Common instrument CSS variables used in `watch.ts` and helpers:

```css
/* Frame colors */
--instrument-frame-primary-color
--instrument-frame-secondary-color
--instrument-frame-tertiary-color

/* Value colors (regular state) */
--instrument-regular-primary-color
--instrument-regular-secondary-color
--instrument-regular-tertiary-color

/* Value colors (enhanced/in-command state) */
--instrument-enhanced-primary-color
--instrument-enhanced-secondary-color
--instrument-enhanced-tertiary-color

/* Tickmark colors */
--instrument-tick-mark-primary-color
--instrument-tick-mark-secondary-color
--instrument-tick-mark-tertiary-color

/* Alert colors */
--alert-caution-color
--on-caution-active-color

/* Border/silhouette */
--border-silhouette-color

/* Port and starboard: the same three roles, and a frame pair */
--instrument-starboard-primary-color          --instrument-port-primary-color
--instrument-starboard-secondary-color        --instrument-port-secondary-color
--instrument-starboard-tertiary-color         --instrument-port-tertiary-color
--instrument-starboard-frame-primary-color    --instrument-port-frame-primary-color
```

**Port and starboard keep the role, not the element name.** The port and
starboard colours carry the roles of the regular and enhanced ones: an element
drawn in `--instrument-enhanced-secondary-color` takes
`--instrument-starboard-secondary-color` or `--instrument-port-secondary-color`
when it is coloured by direction (`rotPortStarboard`, the speed arrows), and a
tertiary one the tertiary. Look up what the element reads in the enhanced
priority and keep that role: "bar" is the light track on the rate of turn and
the dark fill on a thruster, so the element's name decides nothing. At exactly
0 nothing is port or starboard: a band or a dot keeps its priority colour and
a needle reads `--instrument-regular-secondary-color`. The port and starboard
arcs on the scale ring (`starboardPortIndicator`) read the frame pair.

---

## Component Quick Reference

| Component                   | Uses                                     | Key Features                                                                                                            |
| --------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `obc-watch`                 | Helper modules                           | Core renderer - shared circular rendering logic                                                                         |
| `instrument-radial`         | `obc-watch`                              | Generic building block with configurable `getAngle()`                                                                   |
| `compass`                   | `obc-watch` + overlay                    | Full compass: HDG/COG arrow styles, ROT, vessel, wind/current, center readouts                                          |
| `heading`                   | `obc-watch` + overlay                    | Simplified compass: HDG/COG arrow styles, optional vessel, center readouts                                              |
| `rate-of-turn`              | `obc-watch`                              | ROT dots/bar, track bar (barAreas+needles), center readout                                                              |
| `rudder`                    | `obc-watch` + overlay                    | Half-circle: 40% top clipped, needle variant                                                                            |
| `speed-gauge`               | `obc-watch` + overlay                    | Speed arc: custom angle mapping, full needle                                                                            |
| `wind`                      | `obc-watch` + overlay                    | Wind rose with histogram                                                                                                |
| `pitch` / `roll`            | `single-axis-inclinometer` → `obc-watch` | Single-axis inclinometer: side arc scale, single/dual scale, optional center readout                                    |
| `pitch-roll`                | `obc-watch`                              | Pitch + roll on one face; 4 arcs, optional zoomed sub-watches                                                           |
| `pitch-roll-heave`          | `obc-watch` + `watchfaceLinear`          | Pitch arc + roll arc + linear heave column in the band slot; single/dual scale, optional stacked readouts               |
| `gauge-radial`              | `instrument-radial`                      | Thin wrapper adding `enhanced` prop                                                                                     |
| `gauge-proportional`        | `obc-watch` (`splitBand`) + overlay      | Proportional band gauge: split lanes, secondary value, medium priority, compact stack, `faceDiameter`                   |
| `rot-sector`                | `instrument-radial`                      | Rate of turn sector gauge                                                                                               |
| `azimuth-thruster`          | `obc-watch` + overlay                    | Thruster with angle setpoint and thrust bar                                                                             |
| `gauge-valve` (automation/) | `obc-watch`                              | Per-port track sectors (`areas` + `roundRadius`/`outlined`), cap-pill `needles`, 60° scale, `scalePosition` rotation    |
| `gnss-skyplot`              | `obc-watch` + `concentric-grid`          | Satellites by azimuth/elevation on the concentric face; categorical hue per constellation, optional legend              |
| `attitude`                  | `obc-watch` + two overlays               | Moving horizon behind a fixed symbol; `single` band as the roll scale, turned by `rotation`; two `watchfaceLinear` bars |

---

## Zoom-to-Fit Arc (`zoomToFitArc`)

When an instrument displays a narrow arc (e.g. ±20° instead of a full circle), `zoomToFitArc` enlarges the rings to fill the available space rather than leaving large empty areas around a small arc.

### Approach: Radius Enlargement (not vector scaling)

The zoom works by adding a **radius offset** (`_rOff` / `_radiusOffset`) to all ring radii, tickmark positions, advice bands, and needle positions. The viewBox is recalculated via `computeZoomToFitArcFrame()` so the enlarged arc fills the component bounds.

### File roles

| File                   | Role                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `arc-frame.ts`         | Pure geometry: `computeZoomToFitArcFrame()` binary-searches for the `radiusOffset` that makes the arc's bounding box fill the available space. `fit: 'bbox'` returns that bounding box instead of the square around it. Also exports `computeAnnularArcBBox()`.                                                                                                                       |
| `watch.ts`             | Owns `zoomToFitArc` property and `_rOff` field. Applies offset to ALL radius references (rings, tickmarks, labels, advices, bars, setpoint, needles). Recalculates viewBox.                                                                                                                                                                                                           |
| `instrument-radial.ts` | Forwards `zoomToFitArc` to `obc-watch`. Tracks `_radiusOffset` for needle position adjustments.                                                                                                                                                                                                                                                                                       |
| `rudder.ts`            | Passes `zoomFit: 'bbox'`, since a zoomed half-circle is flat and a square box would be mostly empty height. Has `_needleTransform` getter that translates the needle outward by `rOff` so the tip reaches the enlarged ring. Uses `translate(0, -rOff)` — an intentional visual compromise that preserves needle proportions at the cost of a slight mismatch at extreme zoom levels. |
| `rot-sector.ts`        | Exposes `rotArcExtent` (default 60°) and forwards `zoomToFitArc` to `instrument-radial`.                                                                                                                                                                                                                                                                                              |
| `compass-sector.ts`    | Flattens the arc until its ends reach the window's side margin, then slides its cropped window out by that `radiusOffset`, so the canvas is the same rectangle at every heading. FOV compression is capped at 120° as before.                                                                                                                                                         |

### `radiusOffset` propagation

The offset flows through the rendering pipeline:

1. `watch.ts` computes `_rOff` via `computeZoomToFitArcFrame()`
2. All `watch.ts` render methods add `_rOff` to radius constants (e.g. `OUTER_RING_RADIUS + this._rOff`)
3. Helper functions (`tickmark()`, `renderAdvice()`, `adviceMask()`) accept an optional `radiusOffset` parameter; `renderAdvice()` resolves nothing, see [`advice.md`](../../docs/agents/advice.md)
4. Consumer instruments read back `_radiusOffset` for overlay adjustments (needle translation)

### Advice hatch under zoom

`radialStripes()` in `advice.ts` is the radial hatch: at the design radius
it lays the file's own caution tile every 4°, and under zoom it lays the same
count of crossings as generated lines, since a rotated tile's centre orbits
the origin and would cross the enlarged band at drifting angles. A zoom fix
goes there; the linear tiles are `svghelpers/advice-patterns.ts`
([`advice.md`](../../docs/agents/advice.md)).

### Adding `zoomToFitArc` to a new instrument

1. Add `@property({type: Boolean}) zoomToFitArc = false` to the instrument
2. Forward it to `obc-watch` (or `instrument-radial`) via template binding
3. If the instrument has an overlay needle/element, read `_radiusOffset` and adjust positioning
4. Add `ZoomedIn` / `ZoomedInNarrow` stories with representative `arcExtent` values

---

## Geometry Inputs Cheat-Sheet

`obc-watch` exposes several partially-overlapping geometry inputs. Use this as the
quick reference for which knob does what. Combinations not listed under "validated"
below are undefined — verify them before relying on a specific pairing.

| Property                                            | Affects                                                                                                                                                                                                                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `padding`                                           | **Explicit override**: un-zoomed viewBox becomes exactly `(176 + padding) * 2` and the automatic label reserve (see "Shared frame computation") is disabled — the caller owns label room. Unset, `basePadding` is 24 plus the width-aware reserve.                                    |
| `faceDiameter`                                      | Pins the outer-ring diameter in CSS px (`scale = faceDiameter / 368`); the host gets a fixed intrinsic size, so instruments sharing the value have equal circumference (mode b of #1021; the donut-chart `fixedHeight` counterpart).                                                  |
| `clipTop` / `clipBottom` / `clipLeft` / `clipRight` | viewBox window in the **un-zoomed** path. Ignored under zoom (when `zoomToFitArc` is on or an `arcFrame` is supplied).                                                                                                                                                                |
| `zoomToFitArc`                                      | Swaps to the `computeZoomToFitArcFrame()` path (unless an `arcFrame` is already supplied); every band radius gets the additive `_rOff` (see the `_bandRadius` INVARIANT in `watch.ts`).                                                                                               |
| `arcFrame`                                          | Externally pre-computed zoom frame. Takes precedence when set (the `if (this.arcFrame)` branch runs first) — used directly even when `zoomToFitArc` is false, and `obc-watch` does not recompute it. If you pass it, keep it in sync with `areas` / `watchCircleType`.                |
| `endLabelsMaxMin`                                   | "Max-min" label placement: horizontal end labels (±90°) sit off the dead-center tick instead of beside it.                                                                                                                                                                            |
| `tickmarksInside`                                   | Moves labels inside the ring; their `textRadius` is routed through `_bandRadius`.                                                                                                                                                                                                     |
| `tickFadeAngle`                                     | (pre-existing) Tickmark fade-out near arc edges.                                                                                                                                                                                                                                      |
| `splitBand`                                         | With `watchCircleType: double`, the band renders as the secondary-lane lane tracks instead of the joint band; bars clip to the primary lane, and bar ends sitting on a sector cut overshoot 4° so the lane arch trims them flush. Takes precedence over `roundBandCuts` for the band. |

Per-`WatchArea` knobs on the `areas` input: `roundRadius` overrides the
corner fillet of the `roundBandCuts` arches (default 8), and `outlined`
strokes the band arch with the tertiary frame color instead of self-colored
(the gauge-valve track treatment).

### Shared frame computation (`svghelpers/radial-frame.ts`, issue #1021)

All frame/viewBox geometry is centralized in `computeRadialFrame()`:

- **Width-aware label reserve (mode a):** outside tick labels render at
  `12px / scale`, so their SVG-unit footprint grows as the instrument
  shrinks. The helper solves `side = 2·(184 + 3) / (1 − 2P/containerPx)`
  in closed form (`P` = label pixel cost) and grows the viewBox so labels
  never clip. With no outside labels the legacy `(176 + basePadding) * 2`
  box is reproduced **byte-identically**.
- **Content-aware degradation:** past `LABEL_RESERVE_MAX_FRACTION` (0.45 —
  a 4-digit gauge hides labels below a ~182px container) the frame reports
  `labelsHidden` and consumers strip tick texts instead of clipping.
  Designers may later prefer a fixed px threshold (the canvas charts use
  `MIN_HEIGHT_WITH_LABELS = 192`).
- **Delivery pattern:** consumers call the helper once per render and pass
  the result to `<obc-watch .arcFrame=...>` AND their overlay
  `<svg viewBox=${frame.viewBox}>` — the two layers can no longer drift
  apart. Do NOT hand-mirror viewBox constants (the old
  `WATCH_DEFAULT_VIEWBOX = 448` and azimuth's `384/400/472` switch were
  deleted in favor of this).
- **Consumers on the helper:** watch (standalone), instrument-radial
  (+ gauge-radial, rot-sector), speed-gauge, azimuth-thruster, compass,
  heading, rudder, rate-of-turn, compass-sector (whose FOV compression
  stays local; only the framing is shared).
  `obc-instrument-radial` exposes the frame via a
  `frame` getter and a `frame-changed` event (gauge-radial re-anchors its
  %-positioned readouts from it).
- **Not on the helper:** pitch/roll/pitch-roll (labels inside ⇒ no
  reserve; the pitch-roll composite has a coupled `buildFrame` contract),
  wind-propulsion and velocity-projection-plot (explicit `padding`
  override path, unchanged by design). pitch-roll-heave follows pitch-roll
  here: same `buildFrame` contract, same coupled zoom math.
- Compass/heading's old empirical `72 + delta(clientSize)` padding was
  replaced by the analytic reserve (north arrow 16px always +
  NSWE labels 16px while `showLabels`); past the reserve cap the labels
  are hidden, like tick-label degradation. The north arrow is exempt: it
  must stay visible on even the smallest face, degrading to the compact
  in-ring triangle (which scales with the face and cannot clip) below the
  small-scale threshold in `label.ts`.
- **Label-drop-aware sector crops:** arc end labels hang past the ±90°
  line (`endLabelsMaxMin` ~20px, side labels ~8px), so a fixed top/bottom
  crop (gauge-radial's 44/45% `sectorClips`) would cut them at small
  scales. Consumers pass `labelDropPx` (`END_MAXMIN_LABEL_DROP_PX` /
  `SIDE_LABEL_DROP_PX`) and the frame lowers the crop just enough —
  reported via `frame.clipsAdjusted`, which gauge-radial uses to switch
  its static sector `aspect-ratio` to the frame's (`--gauge-radial-aspect`).
  Only pass the drop when a **labeled tick actually sits at ±90°**
  (instrument-radial checks the tick angles — a ±60° sector like
  rot-sector must stay byte-identical).
- **ResizeObserver on inline hosts never fires** (permanent 0×0 box) —
  several radial hosts have no `:host {display}` rule, so their
  `ResizeController` must additionally observe an internal element that
  generates a box (`observeInnerBox()` in radial-frame.ts observes the
  shadow `<svg>` / `.container`). Without it, the frame and the `--scale`
  font counter-scaling freeze at first paint whenever the host is not
  blockified by a parent (watch standalone was the visible case; inside
  `.container > * {position: absolute}` the host is blockified and the
  host observation works). `obc-watch-flat` follows the same rule for its
  label `--scale`, which falls back to 1:1 while the strip has no width;
  without both, a strip mounted in a hidden container keeps `--scale: 0`
  and `-Infinity` label offsets after it is shown (#1041).

### Host clipping & sector crops

`obc-watch` (since #994) and `obc-compass-sector` (since #1016) set
`:host { overflow: hidden }` because both rotate their `<svg>` **element box**
(`transform="rotate(...)"` on the element, not an inner `<g>`): a rotated
100%-sized box swings its corners outside the host and leaks visible arc
pixels over neighboring UI in wide layouts. The host is the edge that bounds
the component; the sibling `svg { display: block }` rules (watch, watch-flat,
thruster) fix a different issue — the inline-SVG line-box gap that added
~3–5px of phantom height below the graphic (mystery scrollbars in
`overflow: auto` cells).

Rotating an inner `<g>` instead of the element would keep the box
axis-aligned, but this was **measured and rejected** (issue #1129,
2026-08-11): an element-level `transform` update reuses the display list
(only re-raster runs), while mutating a `<g>` inside dirties the SVG content
and rebuilds it — ~3× the main-thread `Paint` time at 10 Hz heading updates
(raster cost equal, both 60 fps on desktop hardware).

**Sector crops and the rotation pivot.** An element box rotates about its own
centre, which is the watch centre only while the viewBox is origin-centred. A
cropped frame moves it, so `watch.ts` emits `transform-origin` derived from
the frame — `(-x/w)%, (-y/h)%`, which evaluates to the default `50% 50%` for
every origin-centred frame, so nothing else moves. **The percentage form is
only the user-space origin while the box aspect equals the viewBox aspect**,
which is why a cropped consumer must carry the frame's `aspect-ratio`
(`@mixin contain-aspect`, `src/mixins/contain-aspect.css`) — on `:host`, not
on an inner wrapper. A host left at `height: 100%` stays square inside a
square cell and only centres the rectangle within it; the element itself is
the canvas, so its own box is what has to follow the frame.

The crop also means the arc is painted where it points and only the rotation
brings it into the window, so the svg viewport — which clips _before_ the
transform — would cut it away. `watch.ts` marks those frames with a `cropped`
class and `watch.css` gives that class `overflow: visible`; the host clip
above is what bounds the result. The class is deliberately narrow: on a host
left inline, `:host { overflow: hidden }` is inert, so an unconditional rule
would leave such a watch unclipped.

Sector instruments share one framing rule: `basePadding: 48`, i.e. 40 units
around the outer ring — a touch tighter than `obc-donut-chart`'s 32 px on a
256 px ring — and a bottom `clip` that leaves the arc the same margin.
compass-sector keeps one crop per feature that hangs below the band (ROT
track, inside labels, readout) and takes the deepest in play, because a single
value shaves whichever feature reaches lowest.

**Sides stay uncropped.** The box keeps the full circle's width, so a 120°
arc reaching `x = ±155.7` sits further from the side edges than from the top,
and `zoomToFitArc` is what takes that space back: it flattens the arc until
its ends reach the side edges, `SECTOR_SIDE_MARGIN` being the clearance left
there (zero — the un-zoomed view already carries that padding, and zooming is
what spends it). Cropping the sides too was tried and reverted — it magnified
the instrument by about a fifth and left zoom nothing to do at a full 120°
arc.

### Radial label model (design language)

Labels follow the design model with three placements:

- **External** — labels around the outside of the watch face (default).
- **Internal** — labels inside the ring (`tickmarksInside`).
- **Max-min** — labels at the arc ends (`endLabelsMaxMin`), e.g. the 180° gauge.

> **Validated combinations:** pitch/roll/pitch-roll-heave use `zoomToFitArc` + `shiftArcFrameToOuterEdge`;
> `gauge-radial` uses per-sector `clip*` and `endLabelsMaxMin` on the 180° sector;
> `compass-sector` pairs a crop with `zoomToFitArc` by shifting the cropped
> window instead of reframing it — the crops go into the frame it computes and
> hands to `<obc-watch .arcFrame>`, which is why obc-watch's own `clip*` never
> enter it (see "Sector crops and the rotation pivot").
> `endLabelsMaxMin` + `zoomToFitArc` is still unvalidated.

---

## `obc-pitch-roll-heave` geometry contract

The heave column is **not** independently sized — its dimensions fall out of the
arc geometry, and the whole layout is determined by the two half-extents
`θp` (`pitchArcAngle`, default 30) and `θr` (`rollArcAngle`, default 45):

```text
column width  = bandOuterRadius - bandInnerRadius   (= band thickness, 72 un-zoomed)
column height = 2 · capRadius · sin(θp)             (= 184 un-zoomed)
```

`capRadius` is the radius of the pitch arc's outer edge **about its own
origin** — un-zoomed that equals the outer ring, but under zoom the arc sits on
a shifted sub-watch, so the two differ. Measuring the height against it is what
keeps the column's top and bottom edges level with the pitch arc's end caps.

Everything else follows:

| Feature                         | Angular span                 | At the defaults |
| ------------------------------- | ---------------------------- | --------------- |
| pitch arc                       | `[90−θp, 90+θp]`             | 60°–120°        |
| roll arc                        | `[180−θr, 180+θr]`           | 135°–225°       |
| heave column at the ring radius | `[270−θp, 270+θp]`           | 240°–300°       |
| both diagonal gaps              | `90 − θp − θr` each          | 15°             |
| complement ring                 | `[270+θp, 90−θp]` through 0° | 300°→60°        |

`θr` is clamped to `90 − θp` so the arcs cannot meet. **If you change the height
rule, the complement ring's endpoints move with it** — the ring starts exactly
where the column's top edge crosses the outer ring, which only coincides with
`270+θp` because of the `sin(θp)` term.

Two clearance passes run **only** under zoom, after the frames are built and
left untouched (band thickness, position and zoom level are preserved):

1. pitch vs roll at the diagonal — ratio-preserving bisection, identical to
   `obc-pitch-roll`;
2. roll vs the heave column (`single-scale`) — shortens the roll arc alone,
   using point-to-**rectangle** distance rather than the corner-to-corner
   `signedDist` used between two arcs, because a corner can clear a rectangle
   on one axis alone.

`dual-scale` instead clamps the centred column's **height only** (never its
width, which reads as a match for the band thickness) to keep
`HEAVE_CENTRE_GAP_PX` clear of the surrounding band. All three rules are
no-ops at the un-zoomed defaults, which is what reproduces the design exactly —
verify that before retuning any of the constants.

---

## `obc-attitude` layer contract

Three layers share one frame: an `<svg>` with the horizon, then `obc-watch`,
then an `<svg>` with the flight path vector, the vessel symbol, the roll
pointer and the side bars.

- **The horizon stays under the watch.** The ground is clipped to the face
  circle only, and the roll scale band's own fill is what hides it where the
  two overlap. Moved above the watch, it paints over the band.
- **Both overlays use `horizonTransform`.** The flight path vector sits on the
  ladder, so it takes the same slide and tilt as the ground, then turns back
  by the roll to stay upright. Its drift uses the ladder's scale sideways.
- **The roll scale turns, the pointer does not.** The pointer and the vessel
  symbol are fixed to the vehicle. `obc-watch` gets `rollScaleRotation` as its
  `rotation`: against the roll, plus half a turn while the pitch is past
  vertical, so the zero mark keeps pointing at the sky. The arc that closes
  the face edge takes the same rotation. `rotation` stays a number at zero
  roll, or the labels would jump between the watch's two label layouts.
- **The `speed-depth` window does not turn.** It shows the roll scale 45°
  either side of the top and, when upside down, of the bottom.
  `narrowScaleSpan` cuts the band to that through `areas`, so nothing has to
  clip the watch and the band never reaches the side bars. The zero mark goes
  when it leaves the window, and `obc-watch` is left out once none of the
  scale is inside. The window's edge is drawn wherever the band is not.
- **The ladder is periodic.** `y = 0` is the horizon, one rung is
  `pitchTickInterval` degrees, and half a turn away lies the inverted horizon
  with the ground above it. Rungs count out from each upright horizon and stop
  short of the inverted one, so an interval that does not divide 180 still
  repeats with the ground. Only the part the face can show is drawn.
- **`pitchTickInterval` is clamped to 0.1–90.** Below that, ladder distances
  outgrow what a rung index can count, and the rung loop never ends.
- **Code radii, not the canvas radii.** The `speed-depth` sides and bars sit 4
  units closer to the centre than the file draws them, like the ring.

`attitude.spec.ts` pins the transform, the wrap-around, the rungs, the turn
of the roll scale and the marker position.

---

## Checklist for Adding New Features

- [ ] Is the feature visual/rendering? → Add to `watch.ts`
- [ ] Is it tickmark-related? → Add to `tickmark.ts`
- [ ] Is it advice/alert-related? → The rule goes in `svghelpers/advice.ts`, the placement in `advice.ts` ([`advice.md`](../../docs/agents/advice.md))
- [ ] Is it a new instrument? → Create thin wrapper using `obc-watch`
- [ ] Does it need an overlay SVG? → Match viewBox calculation exactly
- [ ] Does it use absolute coordinates? → Use `translate(-256, -256)` pattern
- [ ] Does it need to scale? → Use `calc(Xpx / var(--scale))` or `vector-effect="non-scaling-stroke"`
- [ ] Is it a partial circle? → Use `clipTop`/`clipBottom` and adjust viewBox
- [ ] Rotating an `<svg>` **element box** (`transform="rotate(...)"` on the element)? → The host must clip: `:host { overflow: hidden }` — see "Host clipping & the arrow-apex shave"
- [ ] Rendering an in-flow `<svg>` (not absolutely positioned)? → Give it `display: block`, or the inline line-box adds ~3–5px of phantom height
