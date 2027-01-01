import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import { cloudflareHeadersFile, readPublicEnv, securityHeaders } from './build/ambiente.ts'

function hosting(headers: Record<string, string>, siteUrl: string): Plugin {
  return {
    name: 'elieje-hosting',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: cloudflareHeadersFile(headers) })
    },
    // O preview local aplica os mesmos cabeçalhos da produção, para que os testes os exercitem.
    configurePreviewServer(server) {
      server.middlewares.use((_req, res, next) => {
        for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
        next()
      })
    },
    transformIndexHtml() {
      if (!siteUrl) return []
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: `${siteUrl}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: `${siteUrl}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image', content: `${siteUrl}/og.png` }, injectTo: 'head' },
      ]
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = readPublicEnv({ ...loadEnv(mode, process.cwd(), 'VITE_') })
  return {
    plugins: [
      react(),
      tailwindcss(),
      hosting(securityHeaders(env.supabaseUrl), env.siteUrl),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['theme.js', 'favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Elieje Nails', short_name: 'Elieje Nails', lang: 'pt-BR',
          description: 'Serviços e agendamento de manicure.',
          start_url: '/', scope: '/', display: 'standalone',
          background_color: '#fcf8f6', theme_color: '#fcf8f6',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Só arquivos do próprio site. Nenhuma resposta do backend entra em cache.
          globPatterns: ['**/*.{js,css,html,svg,woff2}'],
          globIgnores: ['assets/404.html', 'assets/*-{vietnamese,latin-ext,symbols,math,extra}-*'],
          navigateFallback: '/index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    // Arquivos embutidos como data: seriam bloqueados pela CSP.
    build: { assetsInlineLimit: 0 },
    test: { include: ['tests/unit/**/*.test.ts'] },
  }
})
