import { openCase } from '@/lib/case-animation';
import { observeGrades } from '@/lib/grade-spans';
import './style.css';

const contentScript: ReturnType<typeof defineContentScript> = defineContentScript({
  main() {
    observeGrades(openCase);
  },
  matches: ['https://fsweb.no/studentweb/resultater.jsf*'],
});

export default contentScript;
