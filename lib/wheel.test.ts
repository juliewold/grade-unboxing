import { describe, expect, test } from 'bun:test';
import { NORWEGIAN_PASS_ALTERNATIVES } from './grades';
import { wheelFromScaleLabels } from './wheel';

describe('wheelFromScaleLabels', () => {
  test('falls back to the A-F wheel landing on F when the scale could not be loaded', () => {
    expect(wheelFromScaleLabels(null, NORWEGIAN_PASS_ALTERNATIVES)).toEqual({
      finalKey: 'F',
      passAlternatives: NORWEGIAN_PASS_ALTERNATIVES,
    });
  });

  test('lands on F when the scale is A-F', () => {
    expect(wheelFromScaleLabels(['A', 'B', 'C', 'D', 'E', 'F'], ['passB'])).toEqual({
      finalKey: 'F',
      passAlternatives: ['passB'],
    });
  });

  test('ignores surrounding whitespace in letter labels', () => {
    expect(wheelFromScaleLabels([' F '], ['passB']).finalKey).toBe('F');
  });

  test('lands on fail and uses the pass labels of a Pass/Fail scale', () => {
    expect(wheelFromScaleLabels(['Greidd', 'Ikkje greidd'], ['passB'])).toEqual({
      finalKey: 'fail',
      passAlternatives: ['passGreidd'],
    });
  });

  test('keeps only the known pass labels of a mixed scale', () => {
    expect(wheelFromScaleLabels(['Passed', 'Unknown'], ['passB']).passAlternatives).toEqual([
      'passP',
    ]);
  });

  test('falls back to the A-F wheel when no label is known', () => {
    expect(wheelFromScaleLabels(['Unknown'], ['passApproved', 'passP'])).toEqual({
      finalKey: 'F',
      passAlternatives: ['passApproved', 'passP'],
    });
  });

  test('falls back to the A-F wheel for an empty label list', () => {
    expect(wheelFromScaleLabels([], ['passB'])).toEqual({
      finalKey: 'F',
      passAlternatives: ['passB'],
    });
  });
});
