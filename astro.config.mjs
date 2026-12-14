// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import site from './src/data/site.json' with { type: 'json' };

// links-only: only the links page (served at /) and the legal pages are public.
const linksOnly = site.mode === 'links-only';
const publicInLinksOnly = /\/(terms|privacy|refunds|eula)$/;

export default defineConfig({
  site: 'https://nowyouknowit.com.au',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    sitemap({
      filter: (page) =>
        linksOnly
          ? page === 'https://nowyouknowit.com.au/' || publicInLinksOnly.test(page)
          : !/\/(404|contact-thanks|checkout\/return|dashboard)$/.test(page),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
