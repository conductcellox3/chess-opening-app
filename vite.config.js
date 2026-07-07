import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Vitest 実行時（process.env.VITEST）は PWA プラグインを無効化して既存テストへの影響を避ける。
const pwaPlugins = process.env.VITEST
  ? []
  : [
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'チェス オープニング学習',
          short_name: 'チェス定跡',
          description: 'チェスのオープニングを日本語で学び、クイズで確認できるアプリ',
          lang: 'ja',
          theme_color: '#1769c4',
          background_color: '#ffffff',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          icons: [
            { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
          ],
        },
        workbox: {
          // dictionary.json（約1MB）も含めてプリキャッシュ → 初回アクセス後は完全オフライン
          globPatterns: ['**/*.{js,css,html,svg,json,woff2}'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        },
      }),
    ]

export default defineConfig({
  plugins: [react(), ...pwaPlugins],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
})
