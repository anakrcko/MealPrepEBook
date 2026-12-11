/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.svg', 'icons/*.png'],
      manifest: {
        name: 'Meal prep kuvarica',
        short_name: 'Kuvarica',
        description: 'Lična kuvarica za meal prep: recepti, nedeljni plan, spisak za kupovinu.',
        lang: 'sr-Latn',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#FBF6EE',
        theme_color: '#A8432A',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}'],
        globIgnores: ['slike/**'],
        navigateFallback: 'index.html',
        // Fotografije recepata se čuvaju tek kad se jednom vide (da instalacija ostane mala).
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/slike/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'slike-recepata',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 180 },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
