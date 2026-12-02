/**
 * The y range of a trend graph: a fixed end stays as given, a free end gets
 * 10 % of the span between the two ends in use as padding. A fixed end that
 * lies beyond the data takes the free end with it, so the bottom never ends
 * up above the top; data that sits on a fixed end is padded from the size of
 * that end, so its line still has a range to be drawn in.
 */
export function paddedRange(
  dataMin: number,
  dataMax: number,
  min: number | undefined,
  max: number | undefined
): [number, number] {
  const top = max ?? Math.max(dataMax, min ?? dataMax);
  const bottom = min ?? Math.min(dataMin, max ?? dataMin);
  const span = top - bottom || Math.abs(max ?? min ?? 0);
  const padding = span * 0.1;
  return [min ?? bottom - padding, max ?? top + padding];
}
