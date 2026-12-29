import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// BASE_PATH é a pasta do endereço publicado, como "/calistenia/" no GitHub Pages.
// "preview-page" gera uma página única, sem instalação nem modo offline.
export default defineConfig(({ mode }) => ({
  base: mode === 'preview-page' ? './' : (process.env.BASE_PATH ?? '/'),
  build: { outDir: { 'preview-page': 'dist-preview', e2e: 'dist-e2e' }[mode] ?? 'dist' },
  plugins: [
    react(),
    VitePWA({
      disable: mode === 'preview-page',
      registerType: 'prompt',
      // As ilustrações entram no pacote offline. O limite do total está em demos.test.ts.
      workbox: { globPatterns: ['**/*.{js,css,html}', 'demos/*'] },
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'Calistenia',
        short_name: 'Calistenia',
        description: 'Catálogo e treinos de calistenia, com ou sem internet.',
        lang: 'pt-BR',
        start_url: '.',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.{ts,tsx}'] },
}));
