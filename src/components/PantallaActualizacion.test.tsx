// @vitest-environment jsdom
// La actualización obligatoria nunca interrumpe el Mòde firma, y gana sobre el aviso de instalar.
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { actualizador } from '../lib/actualizadorApp'
import { I18nProvider } from '../lib/i18n'
import { AvisInstalar } from './AvisInstalar'
import type { DatosActa } from './DocumentoActa'
import { ModoFirma } from './ModoFirma'
import { PantallaActualizacion } from './PantallaActualizacion'

vi.mock('./Cerradura', () => ({ useCerradura: () => ({ activa: true, verificarPin: async () => true }) }))

const documento: DatosActa = { titulo: 'Acta de prueba', emisor: ['Tutoria', '4t A'], referencia: [], campos: [], secciones: [] }

function Prueba({ firma }: { firma: boolean }) {
  return (
    <I18nProvider>
      <PantallaActualizacion />
      <AvisInstalar />
      {firma && (
        <ModoFirma titulo="Alumna Ficticia · Acta" documento={documento} firmantes={[{ rol: 'Firma dera familha', nombre: 'Familia Ficticia' }]}
          firmas={[null]} onFirma={() => {}} onSalir={() => {}} />
      )}
    </I18nProvider>
  )
}

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

beforeEach(() => {
  try { localStorage.clear() } catch { /* sin almacenamiento */ }
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('pantalla de actualización y Mòde firma', () => {
  it('con una versión nueva durante la firma, espera; al acabar la firma, sale (y sin aviso de instalar)', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
    const { rerender } = render(<Prueba firma />)
    // Con la firma abierta tampoco se ve el aviso de instalar.
    expect(screen.queryByTestId('aviso-instalar')).toBeNull()
    act(() => actualizador.avisar('2099.01.01-000000'))
    expect(screen.queryByTestId('actualizacion')).toBeNull()
    expect(screen.getByRole('dialog', { name: /firma/i })).toBeTruthy()

    rerender(<Prueba firma={false} />)
    const pantalla = screen.getByTestId('actualizacion')
    expect(pantalla.textContent).toContain('I a ua version naua dera aplicacion')
    expect(screen.getByRole('button', { name: 'Actualizar ara' })).toBeTruthy()
    // La actualización gana: el aviso de instalar no se pone encima.
    expect(screen.queryByTestId('aviso-instalar')).toBeNull()
    // Sin botón de cerrar.
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
