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

export function wheelFromScaleLabels(
  labels: readonly string[] | null,
  fallbackAlternatives: readonly PassKey[],
): Wheel {
  const scalePassKeys = (labels ?? [])
    .map((label) => passKeyForScaleLabel(label))
    .filter((key): key is PassKey => key !== null);
  const hasLetter = (labels ?? []).some((label) => isLetterGrade(label.trim()));
  if (hasLetter) {
    return { finalKey: 'F', passAlternatives: fallbackAlternatives };
  }
  if (scalePassKeys.length > 0) {
    return { finalKey: 'fail', passAlternatives: scalePassKeys };
  }
  return { finalKey: 'F', passAlternatives: fallbackAlternatives };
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
  return wheelFromScaleLabels(labels, fallbackAlternatives);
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
