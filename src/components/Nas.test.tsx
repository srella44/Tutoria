// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { I18nProvider } from '../lib/i18n'
import { copiarPdf } from '../lib/nas'
import { CopiaNas, PanelNas, SesionNas } from './Nas'

vi.mock('../data/store', () => {
  const datos = {
    modo: 'propio',
    registros: [{ id: 'a', tipo: 'reunionFamilia' }, { id: 'b', tipo: 'teEscoti' }, { id: 'c', tipo: 'ciclo', visibilidad: 'protegido' }],
    actas: ['a','b','c'].map((registroId) => ({ registroId, huella: registroId })),
  }
  return { useStore: () => datos }
})
vi.mock('../lib/nas', async (original) => ({ ...await original<typeof import('../lib/nas')>(), copiarPdf: vi.fn() }))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('crear carpetas no activa la copia y al recuperar la red solo se reintentan las actas autorizadas', async () => {
  const getDirectoryHandle = vi.fn()
  vi.stubGlobal('showDirectoryPicker', async () => ({ name: 'amassades', getDirectoryHandle }))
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
  fireEvent.click(screen.getByText(/Arturar era còpia/))
  window.dispatchEvent(new Event('online'))
  expect(copiarPdf).toHaveBeenCalledTimes(2)
})
