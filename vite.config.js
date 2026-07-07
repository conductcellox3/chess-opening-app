import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages のプロジェクトサイトはサブパス配信になるため、本番ビルドだけ base を付ける。
// リポ名を変える場合はここ（と後述の basename 由来）を合わせる。
const REPO_BASE = '/chess-opening-app/'

export default defineConfig(({ mode }) => {
  const base = mode === 'production' ? REPO_BASE : '/'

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
            start_url: base,
            scope: base,
            icons: [
              { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
            ],
          },
          workbox: {
            // dictionary は JS バンドルに内蔵。シェル＋バンドル＋アセット＋Stockfish(wasm)を
            // プリキャッシュ → オフラインでも対局可（wasm ~7MB のため上限を引き上げる）。
            globPatterns: ['**/*.{js,css,html,svg,json,woff2,wasm}'],
            maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
            navigateFallback: base + 'index.html',
          },
        }),
      ]

  return {
    base,
    plugins: [react(), ...pwaPlugins],
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.js'],
    },
  }
})
