import {describe, expect, it} from 'vitest';
import {backspaceAt, caretRange, typeAt} from './caret.js';

function inputWith(value: string, start: number, end = start) {
  const input = document.createElement('input');
  input.value = value;
  input.setSelectionRange(start, end);
  return input;
}

describe('caretRange', () => {
  it('reads the selection of an input', () => {
    expect(caretRange(inputWith('1234', 1, 3), 4)).toEqual({start: 1, end: 3});
  });

  it('is the end of the text without an input', () => {
    expect(caretRange(null, 4)).toEqual({start: 4, end: 4});
  });

  it('stays inside the text', () => {
    expect(caretRange(inputWith('1234', 4), 2)).toEqual({start: 2, end: 2});
  });
});

describe('typeAt', () => {
  it('inserts at the caret', () => {
    expect(typeAt('1234', {start: 2, end: 2}, '9')).toEqual({
      value: '12934',
      caret: 3,
    });
  });

  it('replaces the selection', () => {
    expect(typeAt('1234', {start: 1, end: 3}, '9')).toEqual({
      value: '194',
      caret: 2,
    });
  });
});

describe('backspaceAt', () => {
  it('removes the character before the caret', () => {
    expect(backspaceAt('1234', {start: 2, end: 2})).toEqual({
      value: '134',
      caret: 1,
    });
  });

  it('removes the selection', () => {
    expect(backspaceAt('1234', {start: 1, end: 3})).toEqual({
      value: '14',
      caret: 1,
    });
  });

  it('removes nothing at the start', () => {
    expect(backspaceAt('1234', {start: 0, end: 0})).toEqual({
      value: '1234',
      caret: 0,
    });
  });
});
