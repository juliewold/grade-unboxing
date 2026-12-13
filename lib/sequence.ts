import { isPassFailKey, isPassKey, LETTER_GRADES } from './grades';
import type { CardKey, LetterGrade, PassFailKey, PassKey } from './grades';

const MIN_CARDS_BEFORE_REVEAL = 40;
const MAX_CARDS_BEFORE_REVEAL = 50;
const CARDS_AFTER_REVEAL = 4;

const LETTER_WEIGHTS: Readonly<Record<LetterGrade, number>> = {
  A: 1,
  B: 1.05,
  C: 1.1,
  D: 1.15,
  E: 1.2,
  F: 1.25,
};

export interface CardSequence {
  cards: (CardKey | null)[];
  revealIndex: number;
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle<T>(items: readonly T[]): T[] {
  const remaining = [...items];
  const result: T[] = [];
  while (remaining.length > 0) {
    const [item] = remaining.splice(randomInt(0, remaining.length - 1), 1);
    if (item !== undefined) {
      result.push(item);
    }
  }
  return result;
}

function randomLetter(): LetterGrade {
  const total = LETTER_GRADES.reduce((sum, letter) => sum + LETTER_WEIGHTS[letter], 0);
  let roll = Math.random() * total;
  for (const letter of LETTER_GRADES) {
    roll -= LETTER_WEIGHTS[letter];
    if (roll < 0) {
      return letter;
    }
  }
  return 'F';
}

function randomPassAlternative(finalKey: PassFailKey, alternatives: readonly PassKey[]): PassKey {
  if (isPassKey(finalKey)) {
    return finalKey;
  }
  return alternatives[randomInt(0, alternatives.length - 1)] ?? 'passB';
}

function passFailFiller(
  finalKey: PassFailKey,
  passAlternatives: readonly PassKey[],
  fillerCount: number,
): CardKey[] {
  const passShare = 0.25 + Math.random() * 0.25;
  const passTotal = Math.round((fillerCount + 1) * passShare);
  const passFiller = passTotal - (isPassKey(finalKey) ? 1 : 0);
  const filler: CardKey[] = Array.from({ length: fillerCount }, (_, index) =>
    index < passFiller ? randomPassAlternative(finalKey, passAlternatives) : 'fail',
  );
  return shuffle(filler);
}

function letterFiller(fillerCount: number): CardKey[] {
  return Array.from({ length: fillerCount }, randomLetter);
}

export function buildSequence(
  finalKey: CardKey | null,
  passAlternatives: readonly PassKey[],
): CardSequence {
  const revealIndex = randomInt(MIN_CARDS_BEFORE_REVEAL, MAX_CARDS_BEFORE_REVEAL);
  const fillerCount = revealIndex + CARDS_AFTER_REVEAL;
  const filler =
    finalKey !== null && isPassFailKey(finalKey)
      ? passFailFiller(finalKey, passAlternatives, fillerCount)
      : letterFiller(fillerCount);
  const cards: (CardKey | null)[] = [
    ...filler.slice(0, revealIndex),
    finalKey,
    ...filler.slice(revealIndex),
  ];
  return { cards, revealIndex };
}
