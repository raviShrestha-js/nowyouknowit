// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://nowyouknowit.com.au',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    sitemap({
      filter: (page) => !/\/(404|contact-thanks|checkout\/return)$/.test(page),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
