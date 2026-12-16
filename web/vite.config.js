// One React + Vite build with route areas /customer, /cook, /rider, /ops (DESIGN.md Section 1).
// The rider area is a PWA: its service worker is registered only from /rider (scope /rider/).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      injectRegister: false, // registered by src/rider/pwa.js only
      registerType: 'autoUpdate',
      scope: '/rider/',
      manifest: {
        name: 'Dabba Rider',
        short_name: 'Dabba Rider',
        description: 'Today’s delivery run, works offline',
        start_url: '/rider/',
        scope: '/rider/',
        display: 'standalone',
        background_color: '#fffbeb',
        theme_color: '#b45309',
        icons: [{ src: '/dabba-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        navigateFallback: '/index.html',
        navigateFallbackAllowlist: [/^\/rider/],
        // API calls are never cached by the service worker; the rider's offline queue
        // (IndexedDB, MOD-08) handles actions made without a network.
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,svg}'],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
});
