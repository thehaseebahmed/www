import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { tonette } from 'tonette/vite';

export default defineConfig({
  site: 'https://thehaseebahmed.com',
  integrations: [react(), sitemap()],
  // Only for `npm run dev`: lets the sound panel save what you change
  vite: { plugins: [tonette()] },
});
