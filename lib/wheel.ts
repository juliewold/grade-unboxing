import {
  classifyGradeText,
  isLetterGrade,
  NORWEGIAN_PASS_ALTERNATIVES,
  passKeyForScaleLabel,
} from './grades';
import type { CardKey, PassKey } from './grades';
import { fetchScaleLabels } from './histogram';

export interface Wheel {
  readonly finalKey: CardKey | null;
  readonly passAlternatives: readonly PassKey[];
}

async function resolveFromScale(
  span: HTMLElement,
  fallbackAlternatives: readonly PassKey[],
): Promise<Wheel> {
  const statsButton =
    span
      .closest<HTMLElement>('.col6Resultat')
      ?.querySelector<HTMLButtonElement>('button.statistikkButton') ?? null;
  const labels = statsButton ? await fetchScaleLabels(statsButton).catch(() => null) : null;
  if (labels === null) {
    // oxlint-disable-next-line no-console -- diagnostic when the scale cannot be read
    console.warn('Grade Unboxing: scale unknown, using pass/fail wheel');
    return { finalKey: 'fail', passAlternatives: fallbackAlternatives };
  }
  if (labels.some((label) => isLetterGrade(label.trim()))) {
    return { finalKey: 'F', passAlternatives: fallbackAlternatives };
  }
  const scalePassKeys = labels
    .map((label) => passKeyForScaleLabel(label))
    .filter((key): key is PassKey => key !== null);
  return {
    finalKey: 'fail',
    passAlternatives: scalePassKeys.length > 0 ? scalePassKeys : fallbackAlternatives,
  };
}

export async function resolveWheel(span: HTMLElement, realGrade: string): Promise<Wheel> {
  const classification = classifyGradeText(realGrade);
  if (classification === null) {
    return { finalKey: null, passAlternatives: NORWEGIAN_PASS_ALTERNATIVES };
  }
  if (classification.kind === 'resolved') {
    return { finalKey: classification.key, passAlternatives: classification.passAlternatives };
  }
  const wheel = await resolveFromScale(span, classification.passAlternatives);
  return wheel;
}
