const HISTOGRAM_RENDER_TARGET = 'histogramPopup:popup';
const JSON_STRING_PATTERN = /var jsonString\s*=\s*'(?<json>[^']*)'/u;
const LABEL_PATTERN = /"x":\s*"(?<label>[^"]+)"/gu;

export type FacesNamespace = 'javax' | 'jakarta';

const DEFAULT_NAMESPACE: FacesNamespace = 'javax';

export function detectFacesNamespace(names: Iterable<string>): FacesNamespace {
  for (const name of names) {
    if (name.startsWith('jakarta.faces.')) {
      return 'jakarta';
    }
    if (name.startsWith('javax.faces.')) {
      return 'javax';
    }
  }
  return DEFAULT_NAMESPACE;
}

export function buildRequestBody(
  fields: Iterable<[string, FormDataEntryValue]>,
  buttonId: string,
): URLSearchParams {
  const body = new URLSearchParams();
  const entries = [...fields];
  for (const [name, value] of entries) {
    if (typeof value === 'string') {
      body.append(name, value);
    }
  }
  const namespace = detectFacesNamespace(entries.map(([name]) => name));
  body.append(`${namespace}.faces.partial.ajax`, 'true');
  body.append(`${namespace}.faces.source`, buttonId);
  body.append(`${namespace}.faces.partial.execute`, buttonId);
  body.append(`${namespace}.faces.partial.render`, HISTOGRAM_RENDER_TARGET);
  body.append(buttonId, buttonId);
  return body;
}

export function parseScaleLabels(xml: string): string[] | null {
  const jsonGroups: Partial<Record<'json', string>> = JSON_STRING_PATTERN.exec(xml)?.groups ?? {};
  const { json } = jsonGroups;
  if (typeof json !== 'string' || json.length === 0) {
    return null;
  }

  const labels = [...json.matchAll(LABEL_PATTERN)].map((match) => {
    const labelGroups: Partial<Record<'label', string>> = match.groups ?? {};
    return labelGroups.label ?? '';
  });
  return labels.length > 0 ? labels : null;
}

export async function fetchScaleLabels(statsButton: HTMLButtonElement): Promise<string[] | null> {
  const { form } = statsButton;
  if (!form || statsButton.id === '') {
    return null;
  }

  const response = await fetch(form.action || location.href, {
    body: buildRequestBody(new FormData(form), statsButton.id),
    credentials: 'same-origin',
    headers: { 'Faces-Request': 'partial/ajax', 'X-Requested-With': 'XMLHttpRequest' },
    method: 'POST',
  });
  if (!response.ok) {
    return null;
  }

  return parseScaleLabels(await response.text());
}
