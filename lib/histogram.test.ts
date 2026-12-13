import { describe, expect, test } from 'bun:test';
import { buildRequestBody, detectFacesNamespace, parseScaleLabels } from './histogram';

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

  test('uses jakarta parameters when the page posts jakarta.faces fields', () => {
    const body = buildRequestBody([['jakarta.faces.ViewState', 'abc']], BUTTON_ID);
    expect(body.get('jakarta.faces.partial.ajax')).toBe('true');
    expect(body.get('jakarta.faces.source')).toBe(BUTTON_ID);
    expect(body.has('javax.faces.partial.ajax')).toBe(false);
  });
});

describe('detectFacesNamespace', () => {
  test('defaults to javax when no faces field is present', () => {
    expect(detectFacesNamespace(['formField'])).toBe('javax');
    expect(detectFacesNamespace([])).toBe('javax');
  });

  test('detects javax and jakarta from field names', () => {
    expect(detectFacesNamespace(['javax.faces.ViewState'])).toBe('javax');
    expect(detectFacesNamespace(['jakarta.faces.ViewState'])).toBe('jakarta');
  });
});

describe('parseScaleLabels', () => {
  test('returns the x labels in page order', () => {
    const xml = `<script>var jsonString = '[{"x": "Greidd", "y": 3},{"x": "Ikkje greidd", "y": 1}]';</script>`;
    expect(parseScaleLabels(xml)).toEqual(['Greidd', 'Ikkje greidd']);
  });

  test('returns null when the page has no jsonString variable', () => {
    expect(parseScaleLabels('<html></html>')).toBeNull();
  });

  test('returns null when jsonString is empty', () => {
    expect(parseScaleLabels("var jsonString = '';")).toBeNull();
  });

  test('returns null when jsonString has no x labels', () => {
    expect(parseScaleLabels("var jsonString = '[]';")).toBeNull();
  });
});
