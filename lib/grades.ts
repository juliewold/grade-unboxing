export const LETTER_GRADES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export const PASS_KEYS = ['passB', 'passG', 'passP', 'passGreidd', 'passApproved'] as const;

export type LetterGrade = (typeof LETTER_GRADES)[number];
export type PassKey = (typeof PASS_KEYS)[number];
export type PassFailKey = PassKey | 'fail';
export type CardKey = LetterGrade | PassFailKey;

const PASS_TEXT_TO_KEY: ReadonlyArray<[RegExp, PassKey]> = [
  [/^bestått$/iu, 'passB'],
  [/^greidd$/iu, 'passGreidd'],
  [/^passed$/iu, 'passP'],
  [/^(?:godkjent|godkjend)$/iu, 'passG'],
  [/^approved$/iu, 'passApproved'],
];

const RESOLVED_TEXT_TO_KEY: ReadonlyArray<[RegExp, CardKey]> = [
  ...PASS_TEXT_TO_KEY,
  [/^(?:ikke|ikkje)\s+(?:godkjent|godkjend)$/iu, 'fail'],
];

const NOT_PASS_TEXT = /^(?:ikke\s+bestått|ikkje\s+greidd|fail|failed|stryk)$/iu;
const ENGLISH_FAIL_TEXT = /^(?:fail|failed)$/iu;

export const NORWEGIAN_PASS_ALTERNATIVES: readonly PassKey[] = ['passB'];
export const ENGLISH_PASS_ALTERNATIVES: readonly PassKey[] = ['passApproved', 'passP'];
export const GODKJENT_PASS_ALTERNATIVES: readonly PassKey[] = ['passG'];

export type GradeClassification =
  | { kind: 'resolved'; key: CardKey; passAlternatives: readonly PassKey[] }
  | { kind: 'scaleCheck'; passAlternatives: readonly PassKey[] };

export function isLetterGrade(text: string): text is LetterGrade {
  return (LETTER_GRADES as readonly string[]).includes(text);
}

export function isPassKey(key: CardKey): key is PassKey {
  return (PASS_KEYS as readonly string[]).includes(key);
}

export function isPassFailKey(key: CardKey): key is PassFailKey {
  return isPassKey(key) || key === 'fail';
}

export function passKeyForScaleLabel(label: string): PassKey | null {
  const text = label.trim();
  const match = PASS_TEXT_TO_KEY.find(([pattern]) => pattern.test(text));
  return match ? match[1] : null;
}

export function classifyGradeText(gradeText: string): GradeClassification | null {
  const text = gradeText.trim().replaceAll(/\s+/gu, ' ');
  const resolved = RESOLVED_TEXT_TO_KEY.find(([pattern]) => pattern.test(text));
  if (resolved) {
    const [, key] = resolved;
    const passAlternatives =
      key === 'fail' ? GODKJENT_PASS_ALTERNATIVES : NORWEGIAN_PASS_ALTERNATIVES;
    return { key, kind: 'resolved', passAlternatives };
  }
  if (NOT_PASS_TEXT.test(text)) {
    const passAlternatives = ENGLISH_FAIL_TEXT.test(text)
      ? ENGLISH_PASS_ALTERNATIVES
      : NORWEGIAN_PASS_ALTERNATIVES;
    return { kind: 'scaleCheck', passAlternatives };
  }
  if (isLetterGrade(text)) {
    return { key: text, kind: 'resolved', passAlternatives: NORWEGIAN_PASS_ALTERNATIVES };
  }
  return null;
}

export function cardImageUrl(key: CardKey): `/assets/grades/grade-${CardKey}.svg` {
  return `/assets/grades/grade-${key}.svg`;
}
