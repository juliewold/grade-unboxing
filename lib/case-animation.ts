import { browser } from 'wxt/browser';
import { burstConfetti } from './confetti';
import {
  cardImageUrl,
  classifyGradeText,
  isLetterGrade,
  NORWEGIAN_PASS_ALTERNATIVES,
  passKeyForScaleLabel,
} from './grades';
import type { CardKey, PassKey } from './grades';
import { fetchScaleLabels } from './histogram';
import { buildSequence } from './sequence';
import { CaseSound } from './sound';

const START_DELAY_MS = 100;
const FAST_STEP_MS = 40;
const MIN_END_STEP_MS = 400;
const MAX_END_STEP_MS = 500;
const SLIDE_MIN_MS = 60;
const SLIDE_MAX_MS = 220;
const SLIDE_RATIO = 0.8;
const CLOSE_AFTER_REVEAL_MS = 500;

const OVERLAY_HTML =
  '<div class="gu-panel" role="dialog" aria-modal="true" aria-labelledby="gu-title">' +
  '<div class="gu-title" id="gu-title">Unboxing...</div>' +
  '<div class="gu-stage"><div class="gu-rail"></div></div>' +
  '<div class="gu-controls"><button class="gu-skip" type="button">Reveal</button></div>' +
  '</div>';

interface Wheel {
  finalKey: CardKey | null;
  passAlternatives: readonly PassKey[];
}

interface CaseRunContext {
  readonly overlay: HTMLElement;
  readonly span: HTMLElement;
  readonly realGrade: string;
  readonly wheel: Wheel;
}

function requireElement(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) {
    throw new Error(`Grade Unboxing: missing ${selector}`);
  }
  return element;
}

function createCard(key: CardKey | null, fallbackLabel: string): HTMLElement {
  const card = document.createElement('div');
  card.className = 'gu-card';
  if (key === null) {
    card.textContent = fallbackLabel;
    return card;
  }
  const image = document.createElement('img');
  image.className = 'gu-card-img';
  image.alt = key;
  image.src = browser.runtime.getURL(cardImageUrl(key));
  card.append(image);
  return card;
}

function slideDuration(delay: number): number {
  return Math.min(SLIDE_MAX_MS, Math.max(SLIDE_MIN_MS, Math.round(delay * SLIDE_RATIO)));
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

function resolveWheel(span: HTMLElement, realGrade: string): Promise<Wheel> {
  const classification = classifyGradeText(realGrade);
  if (classification === null) {
    return Promise.resolve({ finalKey: null, passAlternatives: NORWEGIAN_PASS_ALTERNATIVES });
  }
  if (classification.kind === 'resolved') {
    return Promise.resolve({
      finalKey: classification.key,
      passAlternatives: classification.passAlternatives,
    });
  }
  return resolveFromScale(span, classification.passAlternatives);
}

/** One animated roll of the card rail, from start to reveal and close. */
class CaseRoll {
  private readonly context: CaseRunContext;
  private readonly panel: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly rail: HTMLElement;
  private readonly skipButton: HTMLElement;
  private readonly railCards: HTMLElement[];
  private readonly revealIndex: number;
  private readonly stepWidth: number;
  private readonly endStepMs: number;
  private readonly sound = new CaseSound();
  private index = 0;
  private timer: number | undefined;
  private revealed = false;
  private closed = false;

  public constructor(context: CaseRunContext) {
    this.context = context;
    const { overlay } = context;
    this.panel = requireElement(overlay, '.gu-panel');
    this.stage = requireElement(overlay, '.gu-stage');
    this.rail = requireElement(overlay, '.gu-rail');
    this.skipButton = requireElement(overlay, '.gu-skip');

    const { cards, revealIndex } = buildSequence(
      context.wheel.finalKey,
      context.wheel.passAlternatives,
    );
    for (const key of cards) {
      this.rail.append(createCard(key, context.realGrade));
    }
    this.revealIndex = revealIndex;
    this.railCards = [...this.rail.querySelectorAll<HTMLElement>('.gu-card')];

    const [first, second] = this.railCards;
    this.stepWidth = first && second ? second.offsetLeft - first.offsetLeft : 0;
    this.endStepMs = MIN_END_STEP_MS + Math.random() * (MAX_END_STEP_MS - MIN_END_STEP_MS);
  }

  public start(): void {
    this.skipButton.addEventListener('click', () => {
      this.reveal();
    });
    document.addEventListener('keydown', this.onKeydown);

    this.rail.style.transition = 'none';
    this.centerOn(0);
    this.rail.getBoundingClientRect();
    this.rail.style.transition = '';
    this.skipButton.focus();
    this.timer = setTimeout(() => {
      this.advance();
    }, START_DELAY_MS + FAST_STEP_MS);
  }

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      this.close();
    }
  };

  private centerOn(position: number): void {
    const cardWidth = this.railCards[0]?.offsetWidth ?? 0;
    const cardCenter = position * this.stepWidth + cardWidth / 2;
    this.rail.style.transform = `translateX(${this.stage.clientWidth / 2 - cardCenter}px)`;
    for (const [cardIndex, card] of this.railCards.entries()) {
      card.classList.toggle('gu-card-current', cardIndex === position);
    }
  }

  private nextStepDelay(): number {
    const progress = Math.min(this.index / (this.revealIndex - 1), 1);
    return Math.round(FAST_STEP_MS * (this.endStepMs / FAST_STEP_MS) ** progress);
  }

  private advance(): void {
    if (this.closed) {
      return;
    }
    this.index += 1;
    this.centerOn(this.index);
    this.sound.tick();

    if (this.index === this.revealIndex) {
      this.reveal();
      return;
    }
    const delay = this.nextStepDelay();
    this.rail.style.transition = `transform ${slideDuration(delay)}ms cubic-bezier(0.2, 0.8, 0.2, 1)`;
    this.timer = setTimeout(() => {
      this.advance();
    }, delay);
  }

  private reveal(): void {
    if (this.revealed || this.closed) {
      return;
    }
    this.revealed = true;
    clearTimeout(this.timer);
    this.centerOn(this.revealIndex);

    this.context.span.textContent = this.context.realGrade;
    const finalCard = this.railCards[this.revealIndex];
    if (finalCard) {
      finalCard.classList.add('gu-card-selected');
      burstConfetti(this.stage, this.panel);
    }
    this.sound.reveal();
    setTimeout(() => {
      this.close();
    }, CLOSE_AFTER_REVEAL_MS);
  }

  private close(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    clearTimeout(this.timer);
    document.removeEventListener('keydown', this.onKeydown);
    this.sound.dispose();
    this.context.overlay.remove();
  }
}

function runCase(context: CaseRunContext): CaseRoll | null {
  if (!context.overlay.isConnected) {
    return null;
  }
  const roll = new CaseRoll(context);
  roll.start();
  return roll;
}

export function openCase(span: HTMLElement, realGrade: string): void {
  if (document.querySelector('.gu-overlay')) {
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'gu-overlay';
  overlay.innerHTML = OVERLAY_HTML;
  document.body.append(overlay);

  void resolveWheel(span, realGrade).then((wheel) => runCase({ overlay, realGrade, span, wheel }));
}
