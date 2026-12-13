const GRADE_SELECTOR = '.col6Resultat .infoLinje span';
const PROCESSED_ATTRIBUTE = 'unboxed';
const REVEALED_CLASS = 'gu-revealed';
const BUTTON_STYLE = `
  button {
    all: initial;
    box-sizing: border-box;
    display: inline-block;
    padding: 6px 10px;
    border-radius: 6px;
    background: linear-gradient(180deg, #3b82f6, #1e40af);
    color: #fff;
    cursor: pointer;
    font: 600 13.33px/1.2 Arial, Helvetica, sans-serif;
    text-align: center;
    text-transform: none;
    letter-spacing: normal;
    white-space: nowrap;
    box-shadow: 0 2px 6px rgba(16, 24, 40, 0.2);
  }
  :host(.${REVEALED_CLASS}) button {
    display: none;
  }
`;

export type OpenCaseHandler = (span: HTMLElement, realGrade: string) => void;

function keepClasses(span: HTMLElement, classes: readonly string[]): void {
  if (classes.length === 0) {
    return;
  }
  const restore = (): void => {
    for (const name of classes) {
      if (!span.classList.contains(name)) {
        span.classList.add(name);
      }
    }
  };
  restore();
  new MutationObserver(restore).observe(span, { attributeFilter: ['class'], attributes: true });
}

function replaceGrade(span: HTMLElement, onOpen: OpenCaseHandler): void {
  if (typeof span.dataset[PROCESSED_ATTRIBUTE] === 'string') {
    return;
  }
  const realGrade = span.textContent.trim();
  if (realGrade === '') {
    return;
  }
  span.dataset[PROCESSED_ATTRIBUTE] = 'true';

  const pageClasses = [...span.classList];
  span.replaceChildren();
  keepClasses(span, pageClasses);

  const root = span.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = BUTTON_STYLE;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Open case';
  button.title = 'Open case to reveal grade';
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onOpen(span, realGrade);
  });
  root.append(style, button, document.createElement('slot'));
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
