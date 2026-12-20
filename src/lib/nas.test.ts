import { expect, it, vi } from 'vitest'
import { tiposAmassada, tiposClaustre, type ActaFirmada } from '../data/types'
import { aBase64, huella } from './actas'
import { basePdfNas, copiarPdf, destinoNas, prepararNas } from './nas'

it('clasifica las diez modalidades sin enviar otros registros', () => {
  expect(tiposAmassada.map(destinoNas)).toEqual(['Familhes', 'T’escoti', 'Auti', 'Auti', 'Auti', 'Auti'])
  expect(tiposClaustre.map(destinoNas)).toEqual(Array(4).fill('Claustre'))
  expect(destinoNas('observacion')).toBeUndefined()
})

it('solo crea la estructura en Escola o amassades y permite repetir', async () => {
  const sub = vi.fn()
  const raiz = { name: 'amassades', getDirectoryHandle: sub } as unknown as FileSystemDirectoryHandle
  const getDirectoryHandle = vi.fn().mockResolvedValue(raiz)
  const base = { name: 'Escola', getDirectoryHandle } as unknown as FileSystemDirectoryHandle
  expect(await prepararNas({ ...base, name: 'Personal' } as FileSystemDirectoryHandle)).toBeUndefined()
  expect(getDirectoryHandle).not.toHaveBeenCalled()
  expect(await prepararNas(base)).toBe(raiz)
  expect(getDirectoryHandle).toHaveBeenCalledWith('amassades', { create: true })
  expect(sub.mock.calls.map(([n]) => n)).toEqual(['Claustre', 'T’escoti', 'Familhes', 'Auti'])
  expect(await prepararNas(raiz)).toBe(raiz)
  expect(sub).toHaveBeenCalledTimes(8)
})

it('verifica la copia, evita duplicados y respeta los archivos distintos', async () => {
  const datos = new Uint8Array([1, 2, 3])
  const acta = { fecha: '2026-03-01', version: 1, pdf: aBase64(datos), huella: await huella(datos) } as ActaFirmada
  let pdf = new File([], 'acta.pdf')
  const write = vi.fn(async (b: ArrayBuffer) => { pdf = new File([b], 'acta.pdf') })
  const archivo = { getFile: async () => pdf, createWritable: async () => ({ write, close: async () => {} }) }
  const raiz = { getDirectoryHandle: async () => ({ getFileHandle: async () => archivo }) } as unknown as FileSystemDirectoryHandle
  const control = new AbortController()
  const copiar = () => copiarPdf(raiz, 'Auti', acta, control.signal)
  await copiar()
  await copiar()
  pdf = new File(['abc'], 'acta.pdf')
  await expect(copiar()).rejects.toThrow()
  control.abort()
  await expect(copiar()).rejects.toThrow()
  expect(write).toHaveBeenCalledTimes(1)
})

it('conserva el título, las tildes y la versión con un nombre válido para Windows', () => {
  expect(basePdfNas('  Reunión d’òc.pdf ', 1)).toBe('Reunión d’òc')
  expect(basePdfNas('Cicle 1/2', 2)).toBe('Cicle 1-2 - v2')
  expect(basePdfNas('CON', 1)).toBe('_CON')
  expect(basePdfNas('...', 1)).toBe('')
  expect(new TextEncoder().encode(basePdfNas('ò'.repeat(250), 1)).length).toBeLessThanOrEqual(180)
})

it('añade un número solo para otro PDF con el mismo título y lo reconoce al reconectar', async () => {
  const archivos = new Map<string, File>()
  const carpeta = { getFileHandle: async (nombre: string) => ({
    getFile: async () => archivos.get(nombre) ?? new File([], nombre),
    createWritable: async () => ({
      write: async (b: ArrayBuffer) => archivos.set(nombre, new File([b], nombre)),
      close: async () => {},
    }),
  }) }
  const raiz = { getDirectoryHandle: async () => carpeta } as unknown as FileSystemDirectoryHandle
  for (const valor of [1, 2, 1, 2]) {
    const bytes = new Uint8Array([valor])
    const acta = { fecha: '2026-03-01', version: 1, pdf: aBase64(bytes), huella: await huella(bytes) } as ActaFirmada
    await copiarPdf(raiz, 'Claustre', acta, new AbortController().signal, 'Cicle de març')
  }
  expect([...archivos.keys()]).toEqual(['Cicle de març.pdf', 'Cicle de març (2).pdf'])
  expect(new Uint8Array(await archivos.get('Cicle de març.pdf')!.arrayBuffer())[0]).toBe(1)
})
