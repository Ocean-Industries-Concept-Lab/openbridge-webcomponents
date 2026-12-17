---
paths:
  - "packages/openbridge-webcomponents/src/building-blocks/**"
  - "packages/openbridge-webcomponents/src/svghelpers/**"
---

<!-- GENERATED FILE — DO NOT EDIT.
     Source: docs/agents/building-blocks.md
     Regenerate: npm run agents:sync -w packages/openbridge-webcomponents -->

# Building Blocks & SVG Helpers

These instructions apply to SVG-based building block components (instrument-linear, bar-vertical, etc.) and their shared SVG helper utilities.

## Agent Safety Rules (Context + Mirroring)

When implementing changes in this area, avoid narrow/local fixes that can introduce regressions:

1. **Always load the full file into context before editing**
   - Read the entire file you are about to change (not just snippets) so you understand how helpers, state, rendering, and events fit together.
   - This is required to avoid “local fixes” that miss related logic and accidentally introduce new bugs.

2. **Always think in mirrored / generalized layouts (sides + orientations)**
   - For components like:
     - `packages/openbridge-webcomponents/src/building-blocks/external-scale/external-scale.ts`
     - `packages/openbridge-webcomponents/src/building-blocks/bar-horizontal/bar-horizontal.ts`
     - `packages/openbridge-webcomponents/src/building-blocks/bar-vertical/bar-vertical.ts`
     - `packages/openbridge-webcomponents/src/building-blocks/chart-line/chart-line-base.ts`
     - `packages/openbridge-webcomponents/src/bars-graphs/line-graph/line-graph.ts`
     - `packages/openbridge-webcomponents/src/bars-graphs/area-graph/area-graph.ts`
   - If a task changes behavior for one side (e.g. right), validate the equivalent behavior for the opposite side (left) and for the orthogonal orientation (top/bottom) where applicable.
   - Prefer implementing via shared helpers/config so “all sides / all orientations” stay consistent.

### `packages/openbridge-webcomponents/src/building-blocks/**`

When working with building block components in this directory:

1. **SVG-Based Architecture**:
   - Building blocks are pure SVG components rendered using Lit's `svg` template tag
   - Components typically render into a `<svg>` element with a viewBox for coordinate system control
   - Use shared helpers from `svghelpers/` for coordinate transformations and rendering utilities
   - Consider checking existing building blocks (e.g., `instrument-linear`) for similar patterns before implementing new features

2. **CSS Variables (Direct Usage)**:
   - Building blocks use CSS variables directly in SVG attributes, without helper functions
   - Example: `fill="var(--instrument-frame-primary-color)"` or `stroke="var(--instrument-frame-tertiary-color)"`
   - Do NOT import or use `getCssVariableValue()` from charthelpers - that's for Chart.js components only
   - Common instrument variables:
     - `--instrument-frame-primary-color`, `--instrument-frame-secondary-color`, `--instrument-frame-tertiary-color`
     - `--instrument-regular-secondary-color`, `--instrument-regular-tertiary-color`
     - `--instrument-enhanced-secondary-color`, `--instrument-enhanced-tertiary-color`
     - `--instrument-tick-mark-tertiary-color`
     - `--alert-caution-color`, `--on-caution-active-color`

3. **Coordinate System & Stroke Awareness**:
   - Use helpers from `svghelpers/stroke-aware.ts` for stroke-aware coordinate calculations
   - SVG strokes with `vector-effect="non-scaling-stroke"` are centered on their path, extending ±strokeWidth/2
   - At viewBox boundaries, strokes can get clipped, causing visual artifacts
   - Key helpers:
     - `shrinkDimensionForStroke()`: Adjust dimensions to account for strokes at boundaries
     - `adjustCoordinateForStroke()`: Shift positions inward to keep strokes fully visible
     - `valueToY()`: Convert data values to Y-coordinates with stroke awareness
     - `valueToX()`: Convert data values to X-coordinates with stroke awareness
     - `adjustRectWidthForStroke()`: Adjust rect position and dimensions for pixel-perfect rendering

4. **Value-to-Coordinate Mapping**:
   - Building blocks often convert data values to SVG coordinates
   - Typical pattern for vertical scales (inverted Y-axis, negative = up):
     ```typescript
     function valueToY(
       value: number,
       minValue: number,
       maxValue: number,
       height: number,
     ): number {
       const range = maxValue - minValue;
       return ((-value + minValue) * height) / range + height / 2;
     }
     ```
   - Use stroke-aware versions from `svghelpers/` when elements touch viewBox boundaries

5. **Component Structure**:
   - Properties decorated with `@property()`
   - State managed with `@state()` for derived/computed values
   - Common pattern: `willUpdate()` for calculating computed values from props before render
   - Rendering typically returns `svg` template with coordinate-based positioning

6. **Rendering Patterns**:
   - Break complex SVG into smaller helper functions (e.g., `renderAdvice()`, `generateTickmarks()`, `generateLabels()`)
   - Helper functions often return `SVGTemplateResult` or arrays of `SVGTemplateResult`
   - Use `nothing` from Lit for conditional rendering
   - Common pattern: generate arrays of SVG elements, then spread into main template

7. **Advice & Annotations**:
   - Advice ranges, points and areas come from one design layer,
     `svghelpers/advice.ts`, and are placed by `svghelpers/advice-linear.ts`
     on a linear scale; see [`advice.md`](../../docs/agents/advice.md) for the states, the
     caps, the patterns and the mask-id rule
   - Tickmarks at advice boundaries follow the advice state (`tickStyle`)

8. **Tickmarks & Labels**:
   - Tickmarks are typically `<line>` elements with `stroke-width="1"` and `vector-effect="non-scaling-stroke"`
   - Primary tickmarks are typically longer (e.g., 24px), secondary tickmarks shorter (e.g., 8px)
   - Labels use `<text>` elements with properties like `text-anchor`, `dominant-baseline`, `font-family`, `font-size`
   - Skip tickmarks at certain values to avoid overlaps (e.g., skip secondary where primary exists)

9. **Positioning & Layout**:
   - Components often support `position: 'left' | 'right'` to control element placement inside a vertical layout or `position: 'top' | 'bottom'` for horizontal layouts
   - Three-stripe layout pattern common: `[bar][tickmarks][labels]` or `[labels][tickmarks][bar]`
   - ViewBox typically centered at origin (0, 0) with negative/positive extents

10. **Chart Synchronization**:
    - NOTE: This might be refactored in the future, keep an open mind
    - Components may accept a `scaleInfo` prop for syncing with Chart.js components
    - `scaleInfo` provides: scale min/max, padding, canvas dimensions, tick intervals
    - When `scaleInfo` is provided, it overrides manual configuration properties
    - Use computed state properties to merge manual and scaleInfo-based configuration

11. **Fixed Height Pattern**:
    - Height defines the visual size and coordinate system scale
    - Padding (top/bottom or left/right) is typically added outside the main drawing area

12. **`instrument-linear` shared helpers** (consumed by `obc-heave`, `obc-draft-trim`):
    - `resolveLinearAdvice(advice, trendMin, trendMax)` resolves each advice zone's
      hinted/regular/triggered state against a trend band.
    - `verticalScaleTickmarks(range)` returns the tick configuration for a scale
      spanning `±range` around a zero reference: a full-width line at zero, plus a
      primary and a secondary ladder whose intervals step with the range — `1`/`0.5`
      for a range of 5 or less, `5`/`1` above that.
    - `linearTickInterval(height, range, minSpacing)` picks a 1-2-5 tick step by
      on-screen spacing, for scales whose height is dictated by a surrounding layout.
    - `tickmarks.labels` (with an optional `labelFormatter`; the default is
      `formatLinearLabel()`, which strips floating-point noise) labels both ends
      and the primary ladder, start-anchored `LINEAR_LABEL_GAP` outside the +x
      edge like the external scale's right-side labels; the consumer reserves
      the room (`obc-depth-actual` grows its box by the design's label spacing).
      `linearScaleLabel()` is the shared text fragment. Off by default, so the
      gauges that never asked for labels keep their geometry.
    - `watchfaceLinear`'s `options.maskId` overrides the container clip-mask id.
      **Ids are document-scoped**, so any component rendering more than one gauge in
      a single shadow root MUST give each a distinct id — otherwise every gauge
      resolves to the first one's mask.
    - **A ladder starts inside the scale.** A range that does not reach zero
      gets its first tick at its own near end, so a scale of 1000–1200 draws
      twenty ticks, not every multiple from zero (`instrument-linear.spec.ts`).
    - **Scale space is positive-up.** A quantity measured downward (a draught) has to
      be negated, and so do its advice bounds — which additionally swap, since
      negating an interval reverses it: `{min, max}` → `{min: -max, max: -min}`.

### `packages/openbridge-webcomponents/src/svghelpers/**`

When working with SVG helper utilities:

1. **Shared Utility Philosophy**:
   - These helpers are shared across SVG-based building block components
   - Changes here can affect multiple instrument and bar components
   - Prefer pure functions (no side effects, deterministic output)
   - Include TypeScript types for all function parameters and return values

2. **File Organization**:
   - `stroke-aware.ts`: Stroke-aware coordinate calculations and adjustments
   - `rectangular.ts`: Helpers for rectangular shapes and layouts
   - `circle.ts`: Helpers for circular/radial shapes
   - `roundedArch.ts`: Helpers for rounded arch paths
   - `math.ts`: `clamp`, `clampPercent`, `normalizeAngle`, `normalizeSignedAngle`, `degToRad`, `radToDeg` — import them rather than inlining the idiom
   - `setpoint.ts`, `setpoint-mixin.ts`, `setpoint-bundle.ts`: Setpoint marker design layer, state management, and animation. See `setpoint.md` for full documentation.
   - `advice.ts`, `advice-linear.ts`, `advice-patterns.ts`, `advice-mixin.ts`, `advice-bundle.ts`: Advice design layer, linear renderer, pattern tiles, state management. See `advice.md`.
   - `index.ts`: Export all helpers for convenient importing
   - Organize helpers by shape/concept, not by component

3. **Stroke-Aware Calculations**:
   - Account for `vector-effect="non-scaling-stroke"` behavior
   - Strokes are centered on paths, extending ±strokeWidth/2 from center
   - At viewBox boundaries, half the stroke can be clipped
   - Solution: reduce logical dimensions and shift coordinates inward by half-stroke
   - Document the contract in the function JSDoc

4. **Coordinate Transformations**:
   - Provide bidirectional mapping: value ↔ coordinate
   - Support both horizontal (X) and vertical (Y) mappings
   - Handle inverted axes (e.g., Y-axis where negative = up)
   - Consider centered vs edge-aligned coordinate systems

5. **Dimension Adjustments**:
   - Provide helpers for adjusting both position and dimension together
   - Example: `adjustRectWidthForStroke()` returns `{x, width}` adjustments
   - Handle edge cases: elements at min boundary, max boundary, or interior
   - Default stroke width of 1px for consistency

6. **Path Generation**:
   - Generate SVG path strings for complex shapes
   - Use clear, formatted path commands (M, L, A, V, H, Z)
   - Support parametric shapes (e.g., rounded rectangles with configurable radius)
   - Return path strings ready for use in `d` attribute

7. **Type Safety**:
   - Export TypeScript interfaces for configuration objects
   - Use descriptive parameter names (e.g., `desiredVisualSize` instead of `size`)
   - Provide clear return types for functions

8. **Documentation**:
   - Document parameters with `@param` and return values with `@returns`

9. **Error Handling**:
   - Validate input parameters where necessary
   - Handle edge cases gracefully (e.g., zero ranges, inverted min/max)
   - Return safe fallback values when appropriate
   - Consider domain-specific constraints (e.g., viewBox boundaries)

10. **Reusability**:
    - Design helpers to work across different components and use cases
    - Avoid component-specific logic in shared helpers
    - Parameterize behavior rather than hardcoding values
    - Test edge cases to ensure robustness
