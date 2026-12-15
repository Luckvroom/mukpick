/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: '먹픽 - 냉장고 재료로 메뉴 찾기',
        short_name: '먹픽',
        lang: 'ko',
        start_url: '/',
        display: 'standalone',
        theme_color: '#18223A',
        background_color: '#E6EFED',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 앱 셸(카탈로그 catalog.bundled.json 은 JS 묶음 안에 있다)만 미리 저장. 글꼴 조각은 쓸 때 저장.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // 오류 수집 SDK 는 DSN 이 있을 때만 받으므로 미리 저장하지 않는다
        globIgnores: ['dish/**', 'with/**', 'list/**', 'plan/**', 'today.html', 'sitemap.xml', 'assets/sentry-*.js'],
        // 저녁 알림(푸시)을 받아 보여 주는 코드
        importScripts: ['/push-sw.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/auth\//],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Supabase 요청은 캐시하지 않는다(규칙 없음 = 네트워크로만). 글꼴만 쓸 때 저장.
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && /\.(woff2?)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
  build: {
    // 작은 글꼴 조각을 CSS 안에 base64 로 넣지 않는다(첫 화면을 막는 CSS 가 커진다)
    assetsInlineLimit: (file: string) => (/\.woff2?$/.test(file) ? false : undefined),
    rollupOptions: {
      output: {
        // 나누는 방식은 그대로 두고, Sentry 가 든 지연 묶음의 이름만 붙인다(서비스 워커가 미리 받지 않도록)
        chunkFileNames: (chunk) => (chunk.moduleIds.some((id) => id.includes('node_modules/@sentry'))
          ? 'assets/sentry-[hash].js' : 'assets/[name]-[hash].js'),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
})
