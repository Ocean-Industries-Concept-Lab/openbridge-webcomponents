import {clamp} from '../svghelpers/math.js';

/** The stretch of text the next key replaces; empty when it is only a caret. */
export interface CaretRange {
  start: number;
  end: number;
}

/** The text an edit leaves, and where the caret goes after it. */
export interface CaretEdit {
  value: string;
  caret: number;
}

/**
 * Where an on-screen key types in a text of `length` characters.
 *
 * It is the selection of `input`, so a key edits where the user left the
 * caret, as a physical key does. Without an input it is the end of the text.
 */
export function caretRange(
  input: HTMLInputElement | null | undefined,
  length: number
): CaretRange {
  const start = clamp(input?.selectionStart ?? length, 0, length);
  const end = clamp(input?.selectionEnd ?? start, start, length);
  return {start, end};
}

/** Types `text` over `range`: a selection is replaced, a caret is typed at. */
export function typeAt(
  value: string,
  range: CaretRange,
  text: string
): CaretEdit {
  return {
    value: value.slice(0, range.start) + text + value.slice(range.end),
    caret: range.start + text.length,
  };
}

/** Backspace over `range`: the selection goes, or the character before the caret. */
export function backspaceAt(value: string, range: CaretRange): CaretEdit {
  const start =
    range.start === range.end ? Math.max(0, range.start - 1) : range.start;
  return {value: value.slice(0, start) + value.slice(range.end), caret: start};
}
