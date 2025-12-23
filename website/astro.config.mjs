import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://aegisblock.com',
  integrations: [sitemap()],
  output: 'static',
  build: {
    assets: 'assets'
  }
});
