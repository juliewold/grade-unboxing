import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import type { Wxt } from 'wxt';

export const ICON_SIZES = [16, 32, 48, 96, 128] as const;

const SOURCE_PATH = path.join(import.meta.dirname, 'icon.svg');

export async function renderIcons(wxt: Wxt): Promise<void> {
  const svg = await readFile(SOURCE_PATH);
  const iconDir = path.join(wxt.config.outDir, 'icon');
  await mkdir(iconDir, { recursive: true });
  await Promise.all(
    ICON_SIZES.map(async (size) => {
      const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
      await writeFile(path.join(iconDir, `${size}.png`), png);
    }),
  );
}
