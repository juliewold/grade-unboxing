import { defineConfig } from 'wxt';
import { ICON_SIZES, renderIcons } from './build/render-icons';

const icons = Object.fromEntries(ICON_SIZES.map((size) => [size, `icon/${size}.png`]));

const config: ReturnType<typeof defineConfig> = defineConfig({
  hooks: {
    'build:done': renderIcons,
  },
  manifest: {
    browser_specific_settings: {
      gecko: {
        data_collection_permissions: {
          required: ['none'],
        },
        id: 'grade-unboxing@example.com',
        strict_min_version: '142.0',
      },
    },
    description:
      'Hide numeric/letter grades on studentweb and replace them with a CS:GO-style case-opening animation.',
    icons,
    name: 'Grade Unboxing',
    web_accessible_resources: [
      {
        matches: ['https://fsweb.no/*'],
        resources: ['assets/grades/*'],
      },
    ],
  },
});

export default config;
