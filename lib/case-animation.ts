import { CaseRoll } from './case-roll';
import { resolveWheel } from './wheel';

const OVERLAY_HTML =
  '<div class="gu-panel" role="dialog" aria-modal="true" aria-labelledby="gu-title">' +
  '<div class="gu-title" id="gu-title">Unboxing...</div>' +
  '<div class="gu-stage"><div class="gu-rail"></div></div>' +
  '<div class="gu-controls"><button class="gu-skip" type="button">Reveal</button></div>' +
  '</div>';

async function playCase(overlay: HTMLElement, span: HTMLElement, realGrade: string): Promise<void> {
  const wheel = await resolveWheel(span, realGrade);
  if (!overlay.isConnected) {
    return;
  }
  const roll = new CaseRoll({ overlay, realGrade, span, wheel });
  roll.start();
}

export function openCase(span: HTMLElement, realGrade: string): void {
  if (document.querySelector('.gu-overlay')) {
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'gu-overlay';
  overlay.innerHTML = OVERLAY_HTML;
  document.body.append(overlay);

  void playCase(overlay, span, realGrade);
}
