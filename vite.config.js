import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],

      manifest: {
        name: 'MemoryVault AI',
        short_name: 'MemoryVault',
        description: 'Kho ký ức cá nhân riêng tư có AI',
        theme_color: '#07090f',
        background_color: '#07090f',
        display: 'standalone',
        start_url: '/',

        categories: ['photo', 'lifestyle', 'utilities'],

        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },

      workbox: {
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,

        runtimeCaching: [
          {
            urlPattern: ({ request }) =>
              request.destination === 'image',

            handler: 'CacheFirst',

            options: {
              cacheName: 'memoryvault-images-v3',

              expiration: {
                maxEntries: 800,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },

              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },

          {
            urlPattern: ({ request }) =>
              request.destination === 'video',

            handler: 'CacheFirst',

            options: {
              cacheName: 'memoryvault-video-previews-v3',

              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },

              rangeRequests: true,

              cacheableResponse: {
                statuses: [0, 200, 206],
              },
            },
          },

          {
            urlPattern: /\/api\/health$/,

            handler: 'NetworkFirst',

            options: {
              cacheName: 'memoryvault-api-health',
              networkTimeoutSeconds: 3,
            },
          },
        ],
      },
    }),
  ],

  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 850,
  },

  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
})