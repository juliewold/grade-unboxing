import { browser } from 'wxt/browser';
import { burstConfetti } from './confetti';
import { cardImageUrl } from './grades';
import type { CardKey } from './grades';
import { buildSequence } from './sequence';
import type { CaseSound } from './sound';
import type { Wheel } from './wheel';

const START_DELAY_MS = 100;
const FAST_STEP_MS = 40;
const MIN_END_STEP_MS = 400;
const MAX_END_STEP_MS = 500;
const SLIDE_MIN_MS = 60;
const SLIDE_MAX_MS = 220;
const SLIDE_RATIO = 0.8;
const CLOSE_AFTER_REVEAL_MS = 500;

export interface CaseRunContext {
  readonly overlay: HTMLElement;
  readonly span: HTMLElement;
  readonly realGrade: string;
  readonly wheel: Wheel;
  readonly sound: CaseSound;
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

export class CaseRoll {
  private readonly context: CaseRunContext;
  private readonly panel: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly rail: HTMLElement;
  private readonly skipButton: HTMLElement;
  private readonly railCards: HTMLElement[];
  private readonly revealIndex: number;
  private readonly stepWidth: number;
  private readonly endStepMs: number;
  private readonly sound: CaseSound;
  private index = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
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
    this.sound = context.sound;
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
    const delay = this.nextStepDelay();
    this.rail.style.transition = `transform ${slideDuration(delay)}ms cubic-bezier(0.2, 0.8, 0.2, 1)`;
    this.centerOn(this.index);
    this.sound.tick();

    if (this.index === this.revealIndex) {
      this.reveal();
      return;
    }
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
    this.context.span.classList.add('gu-revealed');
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
