const GRADE_SELECTOR = '.col6Resultat .infoLinje span';
const PROCESSED_ATTRIBUTE = 'unboxed';

export type OpenCaseHandler = (span: HTMLElement, realGrade: string) => void;

function replaceGrade(span: HTMLElement, onOpen: OpenCaseHandler): void {
  if (typeof span.dataset[PROCESSED_ATTRIBUTE] === 'string') {
    return;
  }
  span.dataset[PROCESSED_ATTRIBUTE] = 'true';

  const realGrade = span.textContent.trim();
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'gu-open-case-btn';
  button.textContent = 'Open case';
  button.title = 'Open case to reveal grade';
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onOpen(span, realGrade);
  });

  span.replaceChildren(button);
}

export function observeGrades(onOpen: OpenCaseHandler): void {
  const scan = (): void => {
    for (const span of document.querySelectorAll<HTMLElement>(GRADE_SELECTOR)) {
      replaceGrade(span, onOpen);
    }
  };

  let scanScheduled = false;
  const scheduleScan = (): void => {
    if (scanScheduled) {
      return;
    }
    scanScheduled = true;
    requestAnimationFrame(() => {
      scanScheduled = false;
      scan();
    });
  };

  scan();
  new MutationObserver(scheduleScan).observe(document.body, {
    characterData: true,
    childList: true,
    subtree: true,
  });
}
