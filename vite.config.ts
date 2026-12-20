import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { idDeBuild } from './src/lib/version.ts'

// `npm run build:artifact` genera dist-preview/index.html: una sola página sin PWA,
// para enseñar el prototipo sin desplegar.
// Versión visible en el pie: la fecha de publicación (AAAA.MM.DD).
const version = new Date().toISOString().slice(0, 10).replaceAll('-', '.')
// Id único de cada build (decisión 0031): cada despliegue obliga a actualizar sin tocar nada a mano.
const buildId = idDeBuild(new Date(), process.env.CF_PAGES_COMMIT_SHA ?? process.env.GITHUB_SHA)

/** Escribe `version.json` junto a la página: la app lo mira para saber si hay otra versión y la API lo lee. */
const ficheroVersion = (): Plugin => ({
  name: 'tutoria-version-json',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify({ versio: buildId })}\n` })
  },
})

/** Un fichero de public/ como dirección data: (va dentro de la página). */
const enLinea = (fichero: string, tipo: string) =>
  `data:${tipo};base64,${readFileSync(new URL(`./public/${fichero}`, import.meta.url)).toString('base64')}`

/**
 * Página de Ahèrs (decisión 0040):
 * - vite-plugin-pwa pone el manifiesto de TUTOR-ia en todas las páginas: Ahèrs lleva el suyo.
 * - El icono va dentro de la página: al añadirla a la pantalla de inicio, el iPhone pide el icono sin la sesión de
 *   Cloudflare Access y recibiría la página de acceso en lugar de la imagen.
 */
const manifiestoPendientes = (): Plugin => ({
  name: 'ahers-pagina',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler: (html, ctx) => ctx.path.startsWith('/ahers/')
      ? html.replace(/\s*<link rel="manifest" href="\/manifest\.webmanifest"[^>]*>/, '')
        .replace('href="/ahers/icono-180.png"', () => `href="${enLinea('ahers/icono-180.png', 'image/png')}"`)
        .replace('href="/ahers/icono.svg"', () => `href="${enLinea('ahers/icono.svg', 'image/svg+xml')}"`)
      : html,
  },
})

export default defineConfig(({ mode }) => {
  if (mode === 'singlefile') {
    return {
      plugins: [react(), tailwindcss(), viteSingleFile()],
      define: { 'import.meta.env.VITE_SINGLEFILE': 'true', __VERSION__: JSON.stringify(version), __BUILD_ID__: JSON.stringify(buildId) },
      build: { outDir: 'dist-preview' },
    }
  }
  return {
    define: { __VERSION__: JSON.stringify(version), __BUILD_ID__: JSON.stringify(buildId) },
    // Dos apps con el mismo código y los mismos datos: TUTOR-ia y Ahèrs en /ahers/ (decisión 0040).
    build: { rollupOptions: { input: { main: 'index.html', ahers: 'ahers/index.html' } } },
    plugins: [
      react(),
      ficheroVersion(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        // La pantalla de actualización obligatoria es src/components/PantallaActualizacion.tsx (decisión 0031).
        injectRegister: false,
        // Las páginas se piden primero a la red: así Cloudflare Access puede pedir el inicio de sesión.
        // Solo sin conexión se usa la copia guardada. La API nunca se sirve desde la caché.
        workbox: {
          navigateFallback: null,
          // pdf.js (decisión 0036) solo se descarga al importar informes en PDF: fuera de la precaché.
          globIgnores: ['**/pdf-*.js', '**/pdf.worker*'],
          // Avisos de Ahèrs en el iPhone (decisiones 0039 y 0040).
          importScripts: ['avisos-sw.js'],
          runtimeCaching: [
            {
              // Abrir una cita directamente sin red, incluso si se llegó a ella antes por navegación interna.
              urlPattern: ({ request, url, sameOrigin }) => sameOrigin && request.mode === 'navigate' &&
                /^\/(reuniones|reunion|claustre)(\/|$)/.test(url.pathname),
              handler: 'NetworkOnly',
              options: { precacheFallback: { fallbackURL: '/index.html' } },
            },
            {
              // Ni la API ni las páginas de Cloudflare Access (/cdn-cgi/) pasan por el service worker.
              urlPattern: ({ request, url }) => request.mode === 'navigate' && !/^\/(api|cdn-cgi)(\/|$)/.test(url.pathname),
              handler: 'NetworkFirst',
              options: { cacheName: 'paginas', networkTimeoutSeconds: 4, cacheableResponse: { statuses: [200] } },
            },
          ],
        },
        // Con Cloudflare Access delante, el manifiesto se pide con la cookie de sesión.
        useCredentials: true,
        includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'pretzhet-digitau.webp', 'ahers/*'],
        manifest: {
          name: 'TUTOR-ia',
          short_name: 'TUTOR-ia',
          description: 'Quasèrn digitau de tutoria',
          lang: 'oc-aranes',
          theme_color: '#14202c',
          background_color: '#edf4f8',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
            { src: 'apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
          ],
        },
      }),
      manifiestoPendientes(),
    ],
  }
})
