import { openCase } from '@/lib/case-animation';
import { observeGrades } from '@/lib/grade-spans';
import './style.css';

export default defineContentScript({
  main() {
    observeGrades(openCase);
  },
  matches: ['https://fsweb.no/studentweb/resultater.jsf*'],
});
