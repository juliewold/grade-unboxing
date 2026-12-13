import { describe, expect, test } from 'bun:test';
import { buildSequence } from './sequence';
import { LETTER_GRADES, PASS_KEYS } from './grades';
import type { CardKey, PassKey } from './grades';

const RUNS = 200;
const MIN_REVEAL = 40;
const MAX_REVEAL = 50;

function runs<T>(produce: () => T): T[] {
  return Array.from({ length: RUNS }, produce);
}

describe('buildSequence', () => {
  test('places the final card at the reveal index for every key type', () => {
    const finals: Array<CardKey | null> = ['C', 'passB', 'fail', null];
    for (const finalKey of finals) {
      for (const sequence of runs(() => buildSequence(finalKey, ['passB']))) {
        expect(sequence.cards[sequence.revealIndex]).toBe(finalKey);
      }
    }
  });

  test('keeps the reveal index in the expected range', () => {
    for (const sequence of runs(() => buildSequence('A', ['passB']))) {
      expect(sequence.revealIndex).toBeGreaterThanOrEqual(MIN_REVEAL);
      expect(sequence.revealIndex).toBeLessThanOrEqual(MAX_REVEAL);
    }
  });

  test('has the reveal card followed by four cards', () => {
    for (const sequence of runs(() => buildSequence('B', ['passB']))) {
      expect(sequence.cards.length).toBe(sequence.revealIndex + 5);
    }
  });

  test('fills a letter result with letters only', () => {
    const letters: readonly string[] = LETTER_GRADES;
    for (const sequence of runs(() => buildSequence('D', ['passB']))) {
      const filler = sequence.cards.filter((_, index) => index !== sequence.revealIndex);
      for (const card of filler) {
        expect(letters.includes(card ?? '')).toBe(true);
      }
    }
  });

  test('fills a pass result with pass keys and fail only', () => {
    const passes: readonly string[] = PASS_KEYS;
    const alternatives: readonly PassKey[] = ['passG'];
    for (const sequence of runs(() => buildSequence('passG', alternatives))) {
      for (const card of sequence.cards) {
        expect(card === 'fail' || passes.includes(card ?? '')).toBe(true);
      }
    }
  });

  test('uses only the given alternatives as filler pass cards for a fail result', () => {
    const alternatives: readonly PassKey[] = ['passG'];
    for (const sequence of runs(() => buildSequence('fail', alternatives))) {
      for (const card of sequence.cards) {
        expect(card === 'fail' || card === 'passG').toBe(true);
      }
    }
  });
});
