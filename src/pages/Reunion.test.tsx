// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createContext, useContext, useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import type { Registro } from '../data/types'
import { I18nProvider } from '../lib/i18n'
import { actualizarTemas } from '../lib/puntos'
import { Reunion } from './Reunion'

vi.mock('../components/ControlGoogleCalendar', () => ({ ControlGoogleCalendar: () => null }))
vi.mock('../components/AjudaIA', () => ({ AjudaIA: () => null }))
vi.mock('../components/AherDePunto', () => ({ AherDePunto: () => null }))
vi.mock('../data/store', () => ({ useStore: () => useContext(Contexto) }))
const Contexto = createContext<object>({})
function Prueba({ tipo }: { tipo: string }) {
  const [puntos, cambiar] = useState<Registro['puntos']>([])
  const almacen = {
    registros: [{ id: 'a', tipo, alumnoIds: [], fecha: '2026-03-10T12:00:00Z', puntos, texto: '' }],
    alumnos: [], contactos: [], profesionales: [], acuerdos: [], curso: {}, ahers: [],
    borradores: {}, estadoBorradores: {}, borradoresListos: true, plantillas: [], actas: [],
    setPuntosTexto: (_: string, texto: string) => cambiar(actualizarTemas(texto, puntos)),
    setNotaPuntoCita: (_: string, id: string, notas: string) => cambiar(puntos?.map(p => p.id === id ? { ...p, notas } : p)),
  }
  return <Contexto.Provider value={almacen}><Reunion /></Contexto.Provider>
}
afterEach(cleanup)

it.each(['claustro', 'reunionFamilia', 'reunionEap'])('abre notas por tema en %s y conserva lo escrito al insertar otro tema', tipo => {
  const { container } = render(<MemoryRouter initialEntries={['/a']}><I18nProvider>
    <Routes><Route path="/:id" element={<Prueba tipo={tipo} />} /></Routes>
  </I18nProvider></MemoryRouter>)
  const preparar = (value: string) => fireEvent.change(container.querySelector('textarea')!, { target: { value } })
  const paso = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const campo = (name: string) => screen.getByRole('textbox', { name }) as HTMLTextAreaElement
  preparar('1. Excursión\n2. Calendario\nMaterial')
  const panel = container.querySelector('.cita-contenido')!
  panel.scrollTop = 350
  paso('Anotar')
  expect(panel.scrollTop).toBe(0)
  expect(campo('1. Excursión').closest('details')).toBeNull()
  fireEvent.change(campo('2. Calendario'), { target: { value: 'Martes' } })
  expect(campo('3. Material').value).toBe('')
  paso('Preparar')
  preparar('Acta anterior\nExcursión\nCalendario\nMaterial')
  paso('Anotar')
  expect(campo('3. Calendario').value).toBe('Martes')
  expect(campo('2. Excursión').value).toBe('')
})
