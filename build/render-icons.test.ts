import { describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ICON_SIZES, renderIcons } from './render-icons';

const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;

function pngDimensions(bytes: Uint8Array): { width: number; height: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    height: view.getUint32(PNG_HEIGHT_OFFSET),
    width: view.getUint32(PNG_WIDTH_OFFSET),
  };
}

interface ViewBox {
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
}

function parseViewBox(svg: string): ViewBox {
  const match = /viewBox="(?<value>[^"]+)"/u.exec(svg);
  const [minX = Number.NaN, minY = Number.NaN, width = Number.NaN, height = Number.NaN] = (
    match?.groups?.['value'] ?? ''
  )
    .split(/\s+/u)
    .map(Number);
  return { height, minX, minY, width };
}

describe('renderIcons', () => {
  test('writes one square PNG per icon size', async () => {
    const outDir = await mkdtemp(path.join(tmpdir(), 'gu-icons-'));
    try {
      await renderIcons({ config: { outDir } });
      await Promise.all(
        ICON_SIZES.map(async (size) => {
          const bytes = new Uint8Array(await readFile(path.join(outDir, 'icon', `${size}.png`)));
          expect(pngDimensions(bytes)).toEqual({ height: size, width: size });
        }),
      );
    } finally {
      await rm(outDir, { force: true, recursive: true });
    }
  });

  test('uses the documented icon sizes', () => {
    expect([...ICON_SIZES]).toEqual([16, 32, 48, 96, 128]);
  });
});

describe('icon source', () => {
  test('viewBox is square so the icon is not stretched', async () => {
    const svg = await readFile(path.join(import.meta.dirname, 'icon.svg'), 'utf8');
    const { width, height } = parseViewBox(svg);
    expect(width).toBeGreaterThanOrEqual(1);
    expect(width).toBe(height);
  });

  test('viewBox is centered on the artwork center (64, 64)', async () => {
    const svg = await readFile(path.join(import.meta.dirname, 'icon.svg'), 'utf8');
    const { minX, minY, width, height } = parseViewBox(svg);
    expect(minX + width / 2).toBe(64);
    expect(minY + height / 2).toBe(64);
  });
});
