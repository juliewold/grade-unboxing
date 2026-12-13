import { describe, expect, test } from 'bun:test';
import { buildRequestBody } from './histogram';

const BUTTON_ID = 'form:statsButton';

describe('buildRequestBody', () => {
  test('sends the javax.faces partial request parameters', () => {
    const body = buildRequestBody([], BUTTON_ID);
    expect(body.get('javax.faces.partial.ajax')).toBe('true');
    expect(body.get('javax.faces.source')).toBe(BUTTON_ID);
    expect(body.get('javax.faces.partial.execute')).toBe(BUTTON_ID);
    expect(body.get('javax.faces.partial.render')).toBe('histogramPopup:popup');
  });

  test('sends the button id as a field', () => {
    expect(buildRequestBody([], BUTTON_ID).get(BUTTON_ID)).toBe(BUTTON_ID);
  });

  test('sends no jakarta.faces parameters', () => {
    const names = [...buildRequestBody([], BUTTON_ID).keys()];
    expect(names.filter((name) => name.startsWith('jakarta.'))).toEqual([]);
  });

  test('keeps string form fields and drops file fields', () => {
    const body = buildRequestBody(
      [
        ['formField', 'value'],
        ['upload', new File(['x'], 'a.txt')],
      ],
      BUTTON_ID,
    );
    expect(body.get('formField')).toBe('value');
    expect(body.has('upload')).toBe(false);
  });
});
