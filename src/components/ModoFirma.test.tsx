// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../lib/i18n'
import type { DatosActa, Firmante } from './DocumentoActa'
import { ModoFirma } from './ModoFirma'

const verificarPin = vi.fn(async (pin: string) => pin === '246810')
vi.mock('./Cerradura', () => ({ useCerradura: () => ({ activa: true, verificarPin }) }))

const PNG = 'data:image/png;base64,RklSTUE='

const documento: DatosActa = {
  titulo: 'Acta d’amassada damb era familha',
  emisor: ['Tutoria', '4t A'],
  referencia: ['Cors 2026-27'],
  campos: [{ etiqueta: 'Alumne', valor: 'Alumna Ficticia' }],
  secciones: [{ titulo: 'Acòrds', lista: ['Legir cada dia.', 'Repassar era agenda.'] }],
}
const firmantes: Firmante[] = [
  { rol: 'Firma dera familha', nombre: 'Familia Ficticia' },
  { rol: 'Firma des mèstres', nombre: 'Mèstra Ficticia' },
]

// Lo que guarda el borrador: el mismo array de firmas en PNG que usa la generación del PDF.
let guardadas: (string | null)[] = []
const onSalir = vi.fn()

function Prueba({ inicial = [null, null] }: { inicial?: (string | null)[] }) {
  const [firmas, setFirmas] = useState<(string | null)[]>(inicial)
  return (
    <I18nProvider>
      <ModoFirma titulo="Alumna Ficticia · Acta" documento={documento} firmantes={firmantes} firmas={firmas}
        onFirma={(i, imagen) => setFirmas((f) => {
          const nuevas = f.map((x, j) => (j === i ? imagen ?? null : x))
          guardadas = nuevas
          return nuevas
        })}
        onSalir={onSalir} />
    </I18nProvider>
  )
}

function trazar() {
  const pad = screen.getByTestId('pad-firma')
  fireEvent.pointerDown(pad, { pointerId: 1, pointerType: 'touch', button: 0, clientX: 10, clientY: 10 })
  fireEvent.pointerMove(pad, { pointerId: 1, pointerType: 'touch', clientX: 40, clientY: 30 })
  fireEvent.pointerMove(pad, { pointerId: 1, pointerType: 'touch', clientX: 80, clientY: 15 })
  fireEvent.pointerUp(pad, { pointerId: 1, pointerType: 'touch' })
}

const boton = (nombre: string | RegExp) => screen.getByRole('button', { name: nombre })

beforeEach(() => {
  guardadas = []
  onSalir.mockClear()
  verificarPin.mockClear()
  try { localStorage.removeItem('tutoria.lang') } catch { /* sin almacenamiento */ }
  // jsdom no dibuja: lienzo simulado.
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(PNG)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Mòde firma paso a paso', () => {
  it('lectura, una pantalla por firmante y confirmar, guardando las firmas', () => {
    render(<Prueba />)
    expect(screen.getByRole('heading', { name: documento.titulo })).toBeTruthy()
    fireEvent.click(boton(/È liejut era acta/))

    expect(screen.getByRole('heading', { name: 'Familia Ficticia' })).toBeTruthy()
    expect((boton(/^Seguent/) as HTMLButtonElement).disabled).toBe(true)
    trazar()
    expect(guardadas).toEqual([PNG, null])
    expect((boton(/^Seguent/) as HTMLButtonElement).disabled).toBe(false)

    // «Tornar a començar» borra solo la firma de esta persona.
    fireEvent.click(boton('Tornar a començar'))
    expect(guardadas).toEqual([null, null])
    trazar()
    fireEvent.click(boton(/^Seguent/))

    expect(screen.getByRole('heading', { name: 'Mèstra Ficticia' })).toBeTruthy()
    fireEvent.click(boton('Firma anteriora'))
    expect(screen.getByRole('heading', { name: 'Familia Ficticia' })).toBeTruthy()
    fireEvent.click(boton(/^Seguent/))
    trazar()
    expect(guardadas).toEqual([PNG, PNG])
    fireEvent.click(boton(/Següent: confirmar/))

    expect(screen.getByRole('heading', { name: 'Tot ei a punt?' })).toBeTruthy()
    expect(screen.getByText(/^Firmada eth .+ a les \d\d:\d\d$/)).toBeTruthy()
    // Corregir: se elige la firma y se vuelve directamente a confirmar.
    fireEvent.click(boton('Corregir ua firma · Mèstra Ficticia'))
    expect(screen.getByRole('heading', { name: 'Mèstra Ficticia' })).toBeTruthy()
    fireEvent.click(boton(/Següent: confirmar/))
    expect(screen.getByRole('heading', { name: 'Tot ei a punt?' })).toBeTruthy()
  })

  it('para salir hace falta el PIN; «Anullar» vuelve al resumen sin perder las firmas', async () => {
    render(<Prueba inicial={[PNG, PNG]} />)
    fireEvent.click(boton(/È liejut era acta/))
    fireEvent.click(boton(/^Seguent/))
    fireEvent.click(boton(/Següent: confirmar/))
    fireEvent.click(boton('Confirmar e tornar ath tutor o tutora'))

    expect(screen.getByText('Gràcies.', { exact: false })).toBeTruthy()
    fireEvent.click(boton('Anullar'))
    expect(screen.getByRole('heading', { name: 'Tot ei a punt?' })).toBeTruthy()

    fireEvent.click(boton('Confirmar e tornar ath tutor o tutora'))
    // PIN equivocado: no sale y avisa.
    for (const cifra of '1111') fireEvent.click(boton(new RegExp(`^${cifra}`)))
    await act(async () => { fireEvent.click(boton('Desblocar')) })
    expect(onSalir).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toContain('PIN incorrècte')

    // PIN bueno: sale solo al escribir la última cifra.
    await act(async () => {
      for (const cifra of '246810') fireEvent.click(boton(new RegExp(`^${cifra}`)))
    })
    expect(verificarPin).toHaveBeenCalledWith('246810')
    expect(onSalir).toHaveBeenCalledTimes(1)
  })

  it('«Acabar» pide el PIN y el botón atrás del navegador no saca del modo firma', () => {
    const empujar = vi.spyOn(history, 'pushState')
    render(<Prueba />)
    expect(empujar).toHaveBeenCalledTimes(1)
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')) })
    expect(empujar).toHaveBeenCalledTimes(2)
    expect(document.getElementById('root')).toBeNull()

    fireEvent.click(boton('Acabar'))
    expect(screen.getByText('Escriu eth PIN de TUTOR-ia entà tornar ara aplicacion.')).toBeTruthy()
    expect(onSalir).not.toHaveBeenCalled()
    fireEvent.click(boton('Anullar'))
    expect(screen.getByRole('heading', { name: documento.titulo })).toBeTruthy()
  })
})
