import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

// Página pública de aportaciones del informe (decisión 0034): build aparte en dist/aportar, con sus propios assets
// bajo /aportar/ (la única ruta con bypass de Cloudflare Access) y sin service worker. Se construye después de la app
// y usa el mismo id de build (dist/version.json) para su /aportar/version.json (decisión 0031).
const raiz = fileURLToPath(new URL('.', import.meta.url))
const leerBuild = () => {
  try { return (JSON.parse(readFileSync(`${raiz}dist/version.json`, 'utf8')) as { versio: string }).versio } catch { return 'dev' }
}

export default defineConfig(({ command }) => {
  const buildId = command === 'build' ? leerBuild() : 'dev'
  const ficheroVersion = (): Plugin => ({
    name: 'tutoria-aportar-version',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify({ versio: buildId })}\n` })
    },
  })
  return {
    root: `${raiz}src/aportar`,
    base: '/aportar/',
    envDir: raiz,
    publicDir: false,
    define: { __VERSION__: JSON.stringify(buildId.slice(0, 10)), __BUILD_ID__: JSON.stringify(buildId) },
    plugins: [react(), tailwindcss(), ficheroVersion()],
    server: { proxy: { '/aportar/api': 'http://127.0.0.1:8788' } },
    build: { outDir: `${raiz}dist/aportar`, emptyOutDir: true },
  }
})
