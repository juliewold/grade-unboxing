import { describe, expect, test } from 'bun:test';
import {
  cardImageUrl,
  classifyGradeText,
  ENGLISH_PASS_ALTERNATIVES,
  GODKJENT_PASS_ALTERNATIVES,
  isLetterGrade,
  isPassFailKey,
  isPassKey,
  NORWEGIAN_PASS_ALTERNATIVES,
  passKeyForScaleLabel,
} from './grades';

function resolvedKey(text: string): string | null {
  const classification = classifyGradeText(text);
  return classification?.kind === 'resolved' ? classification.key : null;
}

describe('classifyGradeText', () => {
  test('resolves letter grades', () => {
    expect(classifyGradeText('A')).toEqual({
      key: 'A',
      kind: 'resolved',
      passAlternatives: NORWEGIAN_PASS_ALTERNATIVES,
    });
  });

  test('resolves Norwegian pass text, ignoring case and extra whitespace', () => {
    expect(classifyGradeText('  Bestått  ')).toEqual({
      key: 'passB',
      kind: 'resolved',
      passAlternatives: NORWEGIAN_PASS_ALTERNATIVES,
    });
  });

  test('resolves Nynorsk and English pass text to their card keys', () => {
    expect(resolvedKey('godkjend')).toBe('passG');
    expect(resolvedKey('Passed')).toBe('passP');
    expect(resolvedKey('Approved')).toBe('passApproved');
  });

  test('resolves "ikke godkjent" to fail with godkjent pass alternatives', () => {
    expect(classifyGradeText('Ikke godkjent')).toEqual({
      key: 'fail',
      kind: 'resolved',
      passAlternatives: GODKJENT_PASS_ALTERNATIVES,
    });
    expect(classifyGradeText('ikkje godkjend')).toEqual({
      key: 'fail',
      kind: 'resolved',
      passAlternatives: GODKJENT_PASS_ALTERNATIVES,
    });
  });

  test('asks for a scale check on ambiguous fail text', () => {
    expect(classifyGradeText('stryk')).toEqual({
      kind: 'scaleCheck',
      passAlternatives: NORWEGIAN_PASS_ALTERNATIVES,
    });
    expect(classifyGradeText('Failed')).toEqual({
      kind: 'scaleCheck',
      passAlternatives: ENGLISH_PASS_ALTERNATIVES,
    });
  });

  test('returns null for unknown text', () => {
    expect(classifyGradeText('hello')).toBeNull();
    expect(classifyGradeText('')).toBeNull();
  });
});

describe('passKeyForScaleLabel', () => {
  test('maps a known label to its pass key', () => {
    expect(passKeyForScaleLabel('Greidd')).toBe('passGreidd');
  });

  test('returns null for an unknown label', () => {
    expect(passKeyForScaleLabel('nope')).toBeNull();
  });
});

describe('type guards and helpers', () => {
  test('isLetterGrade accepts only the six letters', () => {
    expect(isLetterGrade('C')).toBe(true);
    expect(isLetterGrade('G')).toBe(false);
  });

  test('isPassKey and isPassFailKey distinguish pass, fail and letters', () => {
    expect(isPassKey('passB')).toBe(true);
    expect(isPassKey('fail')).toBe(false);
    expect(isPassFailKey('fail')).toBe(true);
    expect(isPassFailKey('B')).toBe(false);
  });

  test('cardImageUrl builds the artwork path', () => {
    expect(cardImageUrl('A')).toBe('/assets/grades/grade-A.svg');
  });
});
