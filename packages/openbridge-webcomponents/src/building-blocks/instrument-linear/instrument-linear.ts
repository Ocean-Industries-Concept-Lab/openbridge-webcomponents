/**
 * @module Instrument Linear
 * @experimental
 */
import {svg, SVGTemplateResult, nothing} from 'lit';
import {InstrumentState, Priority} from '../../navigation-instruments/types.js';

import {renderAdvice} from './advice.js';
import {
  nextAdviceMaskId,
  type AdviceInput,
  type ResolvedAdvice,
} from '../../svghelpers/advice.js';

export function atSetpoint(
  thrust: number,
  setpoint: number | undefined,
  options: {
    autoAtSetpoint: boolean;
    autoAtSetpointDeadband: number;
    touching: boolean;
    atSetpoint: boolean;
  }
): boolean {
  if (options.touching) {
    return false;
  }

  if (options.autoAtSetpoint && setpoint !== undefined) {
    return Math.abs(thrust - setpoint) < options.autoAtSetpointDeadband;
  }

  return options.atSetpoint;
}

/**
 * Linear watch-face gauge: a rounded pill with a bar lane and a tick lane,
 * filled value boxes, an optional current-value line and advice zones.
 * Consumed by `obc-heave`, `obc-draft-trim`, `obc-pitch-roll-heave` and
 * `obc-surge-sway-yaw`.
 *
 * @param dims - Pill geometry and value range; `scaleWidth` is the tick lane at the +x edge
 * @param box - Filled value ranges, drawn across the bar lane
 * @param bar - Current-value line across the bar lane; `undefined` for none
 * @param colors - Pill face fill
 * @param options - Rendering switches; see the member docs
 * @param tickmarks - Main tick values plus primary/secondary ladder intervals
 * @param advice - Advice zones rendered along the scale
 * @returns SVG fragments centred on the pill's origin
 */
export function watchfaceLinear(
  {
    height,
    width,
    scaleWidth,
    minValue,
    maxValue,
  }: {
    height: number;
    width: number;
    scaleWidth: number;
    minValue: number;
    maxValue: number;
  },
  box: {min: number; max: number; fill?: string}[],
  bar: {value: number} | undefined,
  colors: {container: string},
  options: {
    hideContainer: boolean;
    off: boolean;
    priority: Priority;
    /**
     * Id for the container clip mask. Only needs setting when a document holds
     * more than one gauge — ids are document-scoped, so two gauges in the same
     * shadow root would otherwise both resolve to the first one's mask.
     */
    maskId?: string;
    /**
     * Skip the secondary track fill behind the bar lane, for designs whose
     * pill is a uniform face. Also the only valid mode when `scaleWidth`
     * fills the whole width, where the track path would degenerate.
     */
    hideTrack?: boolean;
  },
  tickmarks: {
    /** Array of values where full-width main tickmarks are drawn. */
    mainTickmarks?: number[];
    primaryTickmarkInterval?: number;
    secondaryTickmarkInterval?: number;
    /**
     * Label the scale ends and the primary ladder, start-anchored
     * `LINEAR_LABEL_GAP` outside the +x edge; the consumer reserves the room.
     * Off by default so the existing gauges keep their geometry.
     */
    labels?: boolean;
    /** Text for a labelled value; `formatLinearLabel()` when unset. */
    labelFormatter?: (value: number) => string;
  },
  advice: (AdviceInput | ResolvedAdvice)[]
) {
  const r = 8;
  const path = `M -${width / 2} 0  V -${height / 2 - 8}  a 8 8 0 0 1 8 -8 h ${width - r * 2} a 8 8 0 0 1 8 8 V ${height / 2 - r} a 8 8 0 0 1 -8 8 h -${width - 2 * r} a 8 8 0 0 1 -8 -8 Z`;
  const container = svg`
      <path d=${path} 
       fill=${colors.container}
       />
  `;
  const w2 = width - scaleWidth - r;
  let track: SVGTemplateResult | typeof nothing = svg`
      <path d="M -${width / 2} 0  V -${height / 2 - r}  a 8 8 0 0 1 8 -8 h ${w2} V ${height / 2} h -${w2} a 8 8 0 0 1 -8 -8 Z" 
       stroke="var(--instrument-frame-secondary-color)"
       fill="var(--instrument-frame-secondary-color)"
       vector-effect="non-scaling-stroke"
       />
  `;
  const containerStroke = svg`
      <path d=${path} 
      stroke="var(--instrument-frame-tertiary-color)" 
      fill="none" 
      vector-effect="non-scaling-stroke"/>
  `;
  if (options.off || options.hideTrack) {
    track = nothing;
  }

  const {boxFill, boxStroke, barFill, barStroke} = getColors(
    options.priority === Priority.enhanced
  );

  const tickmarksSvg: SVGTemplateResult[] = [];
  const maskId = options.maskId ?? 'boxMask';
  const mask = options.hideContainer
    ? nothing
    : svg`
  <defs>
  <mask id=${maskId}>
  <path d=${path} fill="white" stroke="white" vector-effect="non-scaling-stroke"/>
  </defs>`;
  const maskAttr = options.hideContainer ? undefined : `url(#${maskId})`;

  const skipValues: number[] = [];
  if (tickmarks.mainTickmarks) {
    for (const value of tickmarks.mainTickmarks) {
      if (value < minValue || value > maxValue) continue;
      const y = valueToY(value, minValue, maxValue, height);
      tickmarksSvg.push(
        svg`<line x1=${-width / 2} x2=${width / 2} y1=${y} y2=${y} stroke="var(--instrument-frame-tertiary-color)" stroke-width="1" vector-effect="non-scaling-stroke"/>`
      );
      skipValues.push(value);
    }
  }

  const tickmarksX = width / 2 - scaleWidth + 4;
  const labelValues = new Set<number>([maxValue, minValue]);

  if (
    tickmarks.primaryTickmarkInterval !== undefined &&
    tickmarks.primaryTickmarkInterval > 0 &&
    Number.isFinite(tickmarks.primaryTickmarkInterval)
  ) {
    const {svgs, values} = generateTickmarks({
      height,
      interval: tickmarks.primaryTickmarkInterval,
      minValue,
      maxValue,
      tickmarksX,
      tickmarksWidth: width / 2 - tickmarksX,
      skipValues,
    });
    tickmarksSvg.push(...svgs);
    skipValues.push(...values);
    // Both ends are labelled already; a tick a rounding error away from one
    // would print the same text on top of it.
    const sameValue = (maxValue - minValue) * 1e-9;
    values
      .filter(
        (v) =>
          Math.abs(v - minValue) > sameValue &&
          Math.abs(v - maxValue) > sameValue
      )
      .forEach((v) => labelValues.add(v));
  }
  const labelsSvg: SVGTemplateResult[] = tickmarks.labels
    ? [...labelValues]
        .sort((a, b) => b - a)
        .map((v) =>
          linearScaleLabel(
            width / 2 + LINEAR_LABEL_GAP,
            valueToY(v, minValue, maxValue, height),
            (tickmarks.labelFormatter ?? formatLinearLabel)(v)
          )
        )
    : [];

  if (
    tickmarks.secondaryTickmarkInterval !== undefined &&
    tickmarks.secondaryTickmarkInterval > 0 &&
    Number.isFinite(tickmarks.secondaryTickmarkInterval)
  ) {
    const {svgs, values} = generateTickmarks({
      height,
      interval: tickmarks.secondaryTickmarkInterval,
      minValue,
      maxValue,
      tickmarksX,
      tickmarksWidth: 8,
      skipValues,
    });
    tickmarksSvg.push(...svgs);
    skipValues.push(...values);
  }
  const boxX = -width / 2;
  const boxWidth = width - scaleWidth;
  const boxesSvg = box.map((b) => {
    const minY = valueToY(b.min, minValue, maxValue, height);
    const maxY = valueToY(b.max, minValue, maxValue, height);
    const boxY = Math.min(minY, maxY);
    const boxHeight = Math.abs(maxY - minY);
    return svg`<rect width=${boxWidth} height=${boxHeight} x=${boxX} y=${boxY} fill=${b.fill ?? boxFill} stroke=${b.fill ?? boxStroke} vector-effect="non-scaling-stroke"/>`;
  });

  const advicePrefix = options.maskId
    ? `${options.maskId}-advice`
    : nextAdviceMaskId('linear');
  const advicesSvg = advice.map((a, i) =>
    renderAdvice(
      height,
      minValue,
      maxValue,
      width,
      scaleWidth,
      a,
      `${advicePrefix}-${i}`,
      tickmarks.labels ? LINEAR_LABEL_SPACING : LINEAR_LABEL_GAP
    )
  );
  const barSvg = bar
    ? svg`
<rect x=${boxX} y=${valueToY(bar.value, minValue, maxValue, height) - 4} width=${boxWidth} height="8" rx="4" fill=${barFill} stroke=${barStroke} vector-effect="non-scaling-stroke"/>
`
    : nothing;
  const all: (SVGTemplateResult | SVGTemplateResult[] | symbol)[] = [
    mask,
    containerStroke,
    svg`<g mask=${maskAttr}>${tickmarksSvg}${boxesSvg} </g>`,
    labelsSvg,
    advicesSvg,
    barSvg,
  ];
  if (!options.hideContainer) {
    all.splice(0, 0, [container, track] as SVGTemplateResult[] | symbol);
  }

  return all;
}

/** Gap between a linear gauge's +x edge and the start of its labels. */
export const LINEAR_LABEL_GAP = 4;
/** The design's label column outside the +x edge, which a labelled consumer reserves. */
export const LINEAR_LABEL_SPACING = 20;

/**
 * Label text for a scale value. A ladder is built by repeated addition, so a
 * value such as `0.30000000000000004` has to be rounded back to `0.3`.
 */
export function formatLinearLabel(value: number): string {
  return String(Number(value.toPrecision(12)));
}

/**
 * A scale label starting at `(x, y)`, vertically centred, in the tick-mark
 * typography the linear and radial gauges share. Start-anchored like the
 * external scale's right-side labels, so a long value grows outward.
 */
export function linearScaleLabel(
  x: number,
  y: number,
  text: string
): SVGTemplateResult {
  return svg`<text class="linear-label" x=${x} y=${y} text-anchor="start" dominant-baseline="central" font-family="var(--font-family-main)" font-size="var(--global-typography-ui-label-font-size)" fill="var(--instrument-tick-mark-label-secondary-color)">${text}</text>`;
}

/**
 * Tickmark configuration for a vertical draught-style scale spanning `±range`
 * around a zero reference line: a full-width line at zero, plus a primary and
 * a secondary ladder whose intervals step with the range — `1` / `0.5` for a
 * range of 5 or less, `5` / `1` above that.
 *
 * Shared by `obc-heave` and `obc-draft-trim`, which render the same scale
 * against different references (the heave datum, the waterline).
 */
export function verticalScaleTickmarks(range: number): {
  mainTickmarks: number[];
  primaryTickmarkInterval: number;
  secondaryTickmarkInterval: number;
} {
  return {
    mainTickmarks: [0],
    primaryTickmarkInterval: range <= 5 ? 1 : 5,
    secondaryTickmarkInterval: range <= 5 ? 0.5 : 1,
  };
}

/**
 * Smallest "nice" tick step (1-2-5 decade ladder) whose on-screen spacing on a
 * `height`-tall, `±range` gauge is at least `minSpacing` SVG units.
 *
 * Lets a linear scale keep a readable tick density when its height is dictated
 * by a surrounding layout rather than chosen for the scale. The default
 * `minSpacing` of 16 reproduces the intervals `obc-heave` uses at its natural
 * 336-unit height (1 at ±10, 0.5 at ±5) and matches the ~15-unit spacing of the
 * 5° ladder on the radial inclinometer arcs, so a linear and a radial scale
 * read at the same density side by side.
 *
 * Returns 0 when the inputs cannot produce a ladder, which the tickmark
 * generators treat as "no ticks".
 */
export function linearTickInterval(
  height: number,
  range: number,
  minSpacing = 16
): number {
  if (
    !Number.isFinite(height) ||
    !Number.isFinite(range) ||
    !Number.isFinite(minSpacing) ||
    height <= 0 ||
    range <= 0 ||
    minSpacing <= 0
  ) {
    return 0;
  }
  const unitsPerValue = height / (2 * range);
  const needed = minSpacing / unitsPerValue;
  const decade = Math.pow(10, Math.floor(Math.log10(needed)));
  for (const step of [1, 2, 5, 10]) {
    if (decade * step >= needed) {
      return decade * step;
    }
  }
  return decade * 10;
}

export function valueToY(
  value: number,
  minValue: number,
  maxValue: number,
  height: number
): number {
  const range = maxValue - minValue;
  return ((-value + minValue) * height) / range + height / 2;
}

/**
 * First ladder value at or past `end`, the end of a scale that does not reach
 * zero, going `direction` into the scale.
 *
 * A tick that lands on the end itself is kept, and returned as the end's own
 * value: `0.07 / 0.01` is a hair over 7 and `6 * 0.1` a hair over `0.6`. The
 * allowance is the rounding of the value, so a tick short of the end by any
 * visible amount stays outside.
 */
function firstTickFrom(
  end: number,
  interval: number,
  direction: 1 | -1
): number {
  const nearest = Math.round(end / interval) * interval;
  if (Math.abs(nearest - end) <= Math.abs(end) * 1e-12) {
    return end;
  }
  return direction > 0
    ? Math.ceil(end / interval) * interval
    : Math.floor(end / interval) * interval;
}

function generateTickmarks({
  height,
  interval,
  tickmarksX,
  tickmarksWidth,
  minValue,
  maxValue,
  skipValues,
}: {
  height: number;
  interval: number;
  tickmarksX: number;
  tickmarksWidth: number;
  minValue: number;
  maxValue: number;
  skipValues: number[];
}): {svgs: SVGTemplateResult[]; values: number[]} {
  const tickmarksSvg: SVGTemplateResult[] = [];
  const values: number[] = [];
  // A scale that does not reach zero starts its ladder at its own near end.
  const firstUp = minValue > 0 ? firstTickFrom(minValue, interval, 1) : 0;
  const firstDown =
    maxValue < 0 ? firstTickFrom(maxValue, interval, -1) : -interval;
  for (let v = firstUp; v < maxValue; v += interval) {
    if (skipValues.includes(v)) {
      continue;
    }
    const y = valueToY(v, minValue, maxValue, height);
    values.push(v);
    tickmarksSvg.push(
      svg`<line x1=${tickmarksX} x2=${tickmarksX + tickmarksWidth} y1=${y} y2=${y} stroke="var(--instrument-frame-tertiary-color)" stroke-width="1" vector-effect="non-scaling-stroke"/>`
    );
  }
  for (let v = firstDown; v > minValue; v -= interval) {
    if (skipValues.includes(v)) {
      continue;
    }
    const y = valueToY(v, minValue, maxValue, height);
    values.push(v);
    tickmarksSvg.push(
      svg`<line x1=${tickmarksX} x2=${tickmarksX + tickmarksWidth} y1=${y} y2=${y} stroke="var(--instrument-frame-tertiary-color)" stroke-width="1" vector-effect="non-scaling-stroke"/>`
    );
  }
  return {svgs: tickmarksSvg, values};
}

function getColors(enhanced: boolean): {
  boxFill: string;
  boxStroke: string;
  barFill: string;
  barStroke: string;
} {
  if (enhanced) {
    return {
      boxFill: 'var(--instrument-enhanced-tertiary-color)',
      boxStroke: 'var(--instrument-enhanced-tertiary-color)',
      barFill: 'var(--instrument-enhanced-secondary-color)',
      barStroke: 'var(--instrument-enhanced-tertiary-color)',
    };
  } else {
    return {
      boxFill: 'var(--instrument-regular-tertiary-color)',
      boxStroke: 'var(--instrument-regular-tertiary-color)',
      barFill: 'var(--instrument-regular-secondary-color)',
      barStroke: 'var(--instrument-regular-tertiary-color)',
    };
  }
}

export function thrusterColors(
  options: {atSetpoint: boolean; touching: boolean},
  state: InstrumentState,
  priority: Priority = Priority.regular
) {
  const isEnhanced = priority === Priority.enhanced;
  let boxColor = isEnhanced
    ? 'var(--instrument-enhanced-secondary-color)'
    : 'var(--instrument-regular-secondary-color)';
  let setPointColor = isEnhanced
    ? 'var(--instrument-enhanced-primary-color)'
    : 'var(--instrument-regular-primary-color)';
  let arrowColor = 'var(--instrument-regular-secondary-color)';
  let containerBackgroundColor = 'var(--instrument-frame-primary-color)';
  let zeroLineColor = isEnhanced
    ? 'var(--instrument-enhanced-secondary-color)'
    : 'var(--instrument-regular-secondary-color)';
  let hideTicks = false;
  if (options.atSetpoint) {
    setPointColor = boxColor;
  }
  if (state === InstrumentState.loading) {
    boxColor = 'transparent';
    setPointColor = 'var(--instrument-frame-tertiary-color)';
    zeroLineColor = 'var(--instrument-frame-tertiary-color)';
    arrowColor = 'var(--instrument-regular-secondary-color)';
    hideTicks = true;
  } else if (state === InstrumentState.off) {
    boxColor = 'transparent';
    setPointColor = 'var(--instrument-frame-tertiary-color)';
    arrowColor = 'var(--instrument-frame-tertiary-color)';
    zeroLineColor = 'var(--instrument-frame-tertiary-color)';
    hideTicks = true;
    containerBackgroundColor = 'transparent';
  }
  return {
    zeroLineColor,
    boxColor,
    containerBackgroundColor,
    hideTicks,
    setPointColor,
    arrowColor,
  };
}
