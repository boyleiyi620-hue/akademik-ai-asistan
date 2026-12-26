import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: {
    target: 'es2020',
    sourcemap: false,
    minify: 'esbuild',
    chunkSizeWarningLimit: 3000,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'Akademik AI Asistanı',
        short_name: 'AkademikAI',
        description: 'Gerçek akademik kaynaklarla sıfırdan makale taslağı üreten tarayıcı merkezli asistan.',
        theme_color: '#1e3a5f',
        background_color: '#f8fafc',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        lang: 'tr',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,ttf}'],
        navigateFallback: '/index.html',
        sourcemap: false,
        mode: 'development',
        // API çağrıları (OpenAlex, arXiv, Gemini vb.) kasaya alınmaz; her zaman ağ.
        runtimeCaching: [
          { urlPattern: /^https:\/\/api\.openalex\.org\/.*/i, handler: 'NetworkOnly' },
          { urlPattern: /^https:\/\/api\.semanticscholar\.org\/.*/i, handler: 'NetworkOnly' },
          { urlPattern: /^https:\/\/export\.arxiv\.org\/.*/i, handler: 'NetworkOnly' },
          { urlPattern: /^https:\/\/api\.crossref\.org\/.*/i, handler: 'NetworkOnly' },
          { urlPattern: /^https:\/\/generativelanguage\.googleapis\.com\/.*/i, handler: 'NetworkOnly' }
        ]
      },
      devOptions: {
        enabled: false
      }
    })
  ],
});
