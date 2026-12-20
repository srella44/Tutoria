import { afterEach, expect, it, vi } from 'vitest'
import type { ActaFirmada } from '../data/types'
import { enviarMac } from './macMini'

const codigo = 'servidor.ejemplo.ts.net|' + 'A'.repeat(26)
const copia = {
  acta: { version: 1, fecha: '2026-03-01', huella: 'prueba', pdf: 'JVBERi0=' } as ActaFirmada,
  destino: 'Claustre' as const, titulo: 'Cicle de març',
}
afterEach(() => vi.unstubAllGlobals())

it('comprueba el receptor antes de copiar y exige la huella correcta', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response('TUTOR-ia/1')).mockResolvedValueOnce(new Response('prueba')).mockResolvedValueOnce(new Response('otra'))
  vi.stubGlobal('fetch', fetch)
  const { signal } = new AbortController()
  await enviarMac(codigo, signal)
  expect(fetch.mock.calls[0][1].body).toBeUndefined()
  await enviarMac(codigo, signal, copia)
  expect(fetch.mock.calls[1][0]).toBe('https://servidor.ejemplo.ts.net:8443/v1/acta')
  expect(fetch.mock.calls[1][1].redirect).toBe('error')
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ nombre: 'Cicle de març', carpeta: 'Claustre', pdf: 'JVBERi0=', huella: 'prueba' })
  await expect(enviarMac(codigo, signal, copia)).rejects.toThrow()
})

it('rechaza dominios ajenos y tareas canceladas sin transmitir el PDF', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const control = new AbortController()
  await expect(enviarMac(codigo.replace('.ts.net', '.ts.net.example.com'), control.signal, copia)).rejects.toThrow()
  control.abort()
  await expect(enviarMac(codigo, control.signal, copia)).rejects.toThrow()
  expect(fetch).not.toHaveBeenCalled()
})

it('usa exclusivamente el puerto de la vinculación para comprobar y enviar', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response('TUTOR-ia/1')).mockResolvedValueOnce(new Response('prueba'))
  vi.stubGlobal('fetch', fetch)
  const { signal } = new AbortController()
  const ubuntu = codigo.replace('|', ':8447|')
  await enviarMac(ubuntu, signal)
  await enviarMac(ubuntu, signal, copia)
  await expect(enviarMac(codigo.replace('|', ':8444|'), signal)).rejects.toThrow()
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(['https://servidor.ejemplo.ts.net:8447/v1/estado', 'https://servidor.ejemplo.ts.net:8447/v1/acta'])
  expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer ' + 'A'.repeat(26))
})
