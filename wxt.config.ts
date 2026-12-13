import { defineConfig } from 'wxt';

const config: ReturnType<typeof defineConfig> = defineConfig({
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
