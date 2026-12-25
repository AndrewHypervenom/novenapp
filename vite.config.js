import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// WhatsApp necesita la dirección completa de la imagen para mostrar la vista
// previa del enlace. Vercel entrega el dominio de producción al compilar.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
const siteUrl = domain ? `https://${domain}` : ''

const injectSiteUrl = {
  name: 'inject-site-url',
  // 'pre': Vite falla si alcanza a leer el marcador como parte de una dirección
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replaceAll('%SITE_URL%', siteUrl),
  },
}

export default defineConfig({
  plugins: [
    react(),
    injectSiteUrl,
    // Instalable y utilizable sin señal: en muchas fincas no la hay
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        id: '/',
        name: 'Novena de Aguinaldos',
        short_name: 'Novena',
        description: 'La novena completa, los gozos con su letra y una pandereta que suena al agitar el celular.',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#04071a',
        theme_color: '#04071a',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Pandereta', url: '/pandereta', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Gozos', url: '/gozos', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,webp}', 'icons/*.{svg,png}'],
        navigateFallbackDenylist: [/^\/_vercel\//],
        importScripts: ['/sw-update.js'],
      },
    }),
  ],
  build: {
    // La pandereta 3D pesa, pero va aparte: solo se descarga al abrir los gozos
    chunkSizeWarningLimit: 600,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
