const HISTOGRAM_RENDER_TARGET = 'histogramPopup:popup';
const JSON_STRING_PATTERN = /var jsonString\s*=\s*'(?<json>[^']*)'/u;
const LABEL_PATTERN = /"x":\s*"(?<label>[^"]+)"/gu;

function buildRequestBody(form: HTMLFormElement, button: HTMLButtonElement): URLSearchParams {
  const body = new URLSearchParams();
  for (const [name, value] of new FormData(form)) {
    if (typeof value === 'string') {
      body.append(name, value);
    }
  }
  body.append('jakarta.faces.partial.ajax', 'true');
  body.append('jakarta.faces.source', button.id);
  body.append('jakarta.faces.partial.execute', button.id);
  body.append('jakarta.faces.partial.render', HISTOGRAM_RENDER_TARGET);
  body.append(button.id, button.id);
  return body;
}

function parseScaleLabels(xml: string): string[] | null {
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
    body: buildRequestBody(form, statsButton),
    credentials: 'same-origin',
    headers: { 'Faces-Request': 'partial/ajax', 'X-Requested-With': 'XMLHttpRequest' },
    method: 'POST',
  });
  if (!response.ok) {
    return null;
  }

  return parseScaleLabels(await response.text());
}
