import { defineConfig } from 'astro/config';
import { BASE_PATH, SITE_URL } from './src/data/site.ts';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  // Keep scripts in files so the Content-Security-Policy can forbid inline code.
  vite: { build: { assetsInlineLimit: 0 } },
});
