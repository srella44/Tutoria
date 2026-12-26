// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { recordarMac, observarNas, olvidarNas, recordarNas } from '../data/db'
import type { Registro } from '../data/types'
import { I18nProvider } from '../lib/i18n'
import { copiarPdf } from '../lib/nas'
import { CopiaNas, EstadoMac, PanelNas, SesionNas } from './Nas'

vi.mock('../data/db', () => ({ recordarMac: vi.fn(), observarNas: vi.fn(), recordarNas: vi.fn(), olvidarNas: vi.fn() }))
beforeEach(() => {
  vi.clearAllMocks()
  let valor: Parameters<Parameters<typeof observarNas>[0]>[0] = null
  let avisar: Parameters<typeof observarNas>[0] | undefined
  vi.mocked(observarNas).mockImplementation((recibir) => {
    avisar = recibir
    recibir(valor)
    return () => { avisar = undefined }
  })
  vi.mocked(recordarNas).mockImplementation(async (raiz, incluir) => {
    valor = { raiz, incluir }
    avisar?.(valor)
  })
  vi.mocked(olvidarNas).mockImplementation(async () => {
    valor = null
    avisar?.(valor)
  })
})

vi.mock('../data/store', () => {
  const datos = {
    modo: 'propio',
    registros: [{ id: 'a', tipo: 'reunionFamilia' }, { id: 'b', tipo: 'teEscoti' }, { id: 'c', tipo: 'ciclo', visibilidad: 'protegido' }],
    actas: ['a','b','c'].map((registroId) => ({ registroId, fecha: '2026-02-01', version: 1, huella: registroId })),
  }
  return { useStore: () => datos }
})
vi.mock('../lib/nas', async (original) => ({ ...await original<typeof import('../lib/nas')>(), copiarPdf: vi.fn() }))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('crear carpetas no activa la copia y al recuperar la red solo se reintentan las actas autorizadas', async () => {
  const getDirectoryHandle = vi.fn()
  vi.stubGlobal('showDirectoryPicker', async () => ({ name: 'amassades', getDirectoryHandle, queryPermission: async () => 'granted' }))
  vi.mocked(copiarPdf).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
  render(<I18nProvider><SesionNas><CopiaNas /><PanelNas /></SesionNas></I18nProvider>)
  fireEvent.click(screen.getByText(/NAS ·/))
  fireEvent.click(screen.getByText(/4 carpetes/))
  await screen.findByText(/Quate carpetes/)
  expect(getDirectoryHandle).toHaveBeenCalledTimes(4)
  expect(copiarPdf).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText(/activar era còpia de PDF/))
  await screen.findByText(/Revisa era connexion/)
  expect(copiarPdf).toHaveBeenCalledTimes(1)
  await act(async () => { window.dispatchEvent(new Event('online')) })
  await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Còpia activa'))
  expect(vi.mocked(copiarPdf).mock.calls.map((c) => c[1])).toEqual(['Familhes','Familhes'])
  await act(async () => { fireEvent.click(screen.getByText(/Arturar era còpia/)) })
  window.dispatchEvent(new Event('online'))
  expect(copiarPdf).toHaveBeenCalledTimes(2)
})

it('recuerda la carpeta y la casilla tras bloquear, recupera el permiso con un clic y permite olvidar', async () => {
  const queryPermission = vi.fn().mockResolvedValue('granted')
  const requestPermission = vi.fn(async () => { queryPermission.mockResolvedValue('granted'); return 'granted' })
  const selector = vi.fn(async () => ({ name: 'amassades', getDirectoryHandle: vi.fn(), queryPermission, requestPermission }))
  vi.stubGlobal('showDirectoryPicker', selector)
  const abrir = () => render(<I18nProvider><SesionNas><CopiaNas /><PanelNas /></SesionNas></I18nProvider>)
  const primera = abrir()
  fireEvent.click(screen.getByText(/NAS ·/))
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByText(/activar era còpia de PDF/))
  await screen.findByText(/Còpia activa/)
  expect(copiarPdf).toHaveBeenCalledTimes(3)
  primera.unmount()
  const segunda = abrir()
  await screen.findByText(/Còpia activa/)
  expect(copiarPdf).toHaveBeenCalledTimes(6)
  segunda.unmount()
  queryPermission.mockResolvedValue('prompt')
  const tercera = abrir()
  await screen.findByText(/Eth navegador demane/)
  expect(requestPermission).not.toHaveBeenCalled()
  expect(copiarPdf).toHaveBeenCalledTimes(6)
  fireEvent.click(screen.getByText(/NAS ·/))
  fireEvent.click(screen.getByRole('button', { name: 'Autorizar era còpia' }))
  await screen.findByText(/Còpia activa/)
  expect(copiarPdf).toHaveBeenCalledTimes(9)
  expect(selector).toHaveBeenCalledTimes(1)
  await act(async () => { fireEvent.click(screen.getByText(/Arturar era còpia/)) })
  tercera.unmount()
  abrir()
  expect(screen.getByText(/activar era còpia de PDF/)).toBeTruthy()
  expect(copiarPdf).toHaveBeenCalledTimes(9)
})

it('si falla la consulta al inicio, reanuda en línea sin abrir el selector ni incluir actas protegidas', async () => {
  const selector = vi.fn()
  vi.stubGlobal('showDirectoryPicker', selector)
  const queryPermission = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('granted')
  await recordarNas({ queryPermission } as unknown as FileSystemDirectoryHandle, false)
  render(<I18nProvider><SesionNas><CopiaNas /><PanelNas /></SesionNas></I18nProvider>)
  await screen.findByText(/Revisa era connexion/)
  expect(copiarPdf).not.toHaveBeenCalled()
  await act(async () => { window.dispatchEvent(new Event('online')) })
  await screen.findByText(/Còpia activa/)
  expect(selector).not.toHaveBeenCalled()
  expect(copiarPdf).toHaveBeenCalledTimes(1)
  expect(vi.mocked(copiarPdf).mock.calls[0][1]).toBe('Familhes')
})

it('un iPad sin selector entrega las actas no protegidas al Mac y reintenta si no responde', async () => {
  const fetch = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(new Response('TUTOR-ia/1')).mockResolvedValueOnce(new Response('a'))
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('showDirectoryPicker', undefined)
  vi.mocked(observarNas).mockImplementation((recibir) => {
    recibir({ codigo: 'mac.ejemplo.ts.net|' + 'A'.repeat(26), incluir: false })
    return () => {}
  })
  render(<I18nProvider><SesionNas><CopiaNas /><PanelNas /></SesionNas></I18nProvider>)
  await screen.findByText(/Còpia pendenta/)
  await act(async () => { window.dispatchEvent(new Event('online')) })
  await screen.findByText(/Còpia activa/)
  expect(fetch).toHaveBeenCalledTimes(3)
  expect(JSON.parse(fetch.mock.calls[2][1].body).carpeta).toBe('Familhes')
  expect(copiarPdf).not.toHaveBeenCalled()
})

it('solo recuerda el permiso del marco del NAS elegido y comprobado', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response('TUTOR-ia/1'))
  vi.stubGlobal('fetch', fetch)
  const { container } = render(<I18nProvider><SesionNas><PanelNas /></SesionNas></I18nProvider>)
  fireEvent.click(container.querySelector('summary')!)
  const campo = screen.getByPlaceholderText('nas.example.ts.net')
  fireEvent.change(campo, { target: { value: 'nas.example.ts.net.invalid' } })
  const boton = screen.getByText('Accedir ath NAS') as HTMLButtonElement
  expect(boton.disabled).toBe(true)
  fireEvent.change(campo, { target: { value: 'nas.example.ts.net' } })
  fireEvent.click(boton)
  const source = container.querySelector('iframe')!.contentWindow
  const origin = 'https://nas.example.ts.net:8447'
  const data = { tutoriaNas: 'A'.repeat(26) }
  fireEvent(window, new MessageEvent('message', { source, origin: 'https://otro.example.ts.net:8447', data }))
  fireEvent(window, new MessageEvent('message', { origin, data }))
  expect(fetch).not.toHaveBeenCalled()
  fireEvent(window, new MessageEvent('message', { source, origin, data }))
  await waitFor(() => expect(recordarMac).toHaveBeenCalledWith('nas.example.ts.net:8447|' + data.tutoriaNas, false))
})


it('la fila no promete una copia sin configurar y solo confirma la versión verificada', async () => {
  const queryPermission = vi.fn().mockResolvedValue('granted')
  const familia = { id: 'a', tipo: 'reunionFamilia' } as Registro
  const protegida = { id: 'b', tipo: 'teEscoti' } as Registro
  const copia = vi.mocked(copiarPdf).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
  render(<I18nProvider><SesionNas><CopiaNas /><EstadoMac cita={familia} compacto /><EstadoMac cita={protegida} compacto /></SesionNas></I18nProvider>)
  expect(screen.getByText('NAS: còpia non configurada.')).toBeTruthy()
  expect(screen.getByText('Acta protegida: non se còpie ath NAS.')).toBeTruthy()
  expect(copia).not.toHaveBeenCalled()
  await act(async () => { await recordarNas({ queryPermission } as unknown as FileSystemDirectoryHandle, false) })
  await screen.findByText('NAS: còpia pendenta.')
  expect(copia).toHaveBeenCalledTimes(1)
  await act(async () => { window.dispatchEvent(new Event('online')) })
  await screen.findByText('Sauvat en NAS.')
  expect(copia).toHaveBeenCalledTimes(2)
  expect(copia.mock.calls.map((c) => c[1])).toEqual(['Familhes','Familhes'])
  expect(screen.getByText('Acta protegida: non se còpie ath NAS.')).toBeTruthy()
})
