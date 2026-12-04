// Pruebas (Vitest). Las de componentes declaran `@vitest-environment jsdom` en su cabecera.
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  define: { __VERSION__: JSON.stringify('test'), __BUILD_ID__: JSON.stringify('test') },
  test: { include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.ts'] },
})
