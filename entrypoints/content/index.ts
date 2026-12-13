import { openCase } from '@/lib/case-animation';
import { observeGrades } from '@/lib/grade-spans';
import './style.css';

const contentScript: ReturnType<typeof defineContentScript> = defineContentScript({
  main() {
    if (document.readyState === 'loading') {
      document.addEventListener(
        'DOMContentLoaded',
        () => {
          observeGrades(openCase);
        },
        { once: true },
      );
      return;
    }
    observeGrades(openCase);
  },
  matches: ['https://fsweb.no/studentweb/resultater.jsf*'],
  runAt: 'document_start',
});

export default contentScript;
