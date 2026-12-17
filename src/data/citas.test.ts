import { describe, expect, it } from 'vitest'
import { anotarDesdeLista, citaProtegida, type Registro } from './types'

const cita: Registro = {
  id: 'ejemplo', tipo: 'reunionFamilia', visibilidad: 'normal', programada: true,
  fecha: '2026-03-16T08:00:00Z', alumnoIds: [], texto: '', etiquetas: [],
}

describe('acceso a notas desde la lista de reuniones', () => {
  it('permite anotar desde una reunión pendiente, también interna', () => {
    expect(anotarDesdeLista(cita)).toBe(true)
    expect(anotarDesdeLista({ ...cita, tipo: 'claustro' })).toBe(true)
    expect(anotarDesdeLista({ ...cita, realizada: true })).toBe(false)
    expect(anotarDesdeLista({ ...cita, estado: 'firmado' })).toBe(false)
  })

  it('protege T’escoti incluso si el registro antiguo no lleva la marca de privacidad', () => {
    const especial: Registro = { ...cita, tipo: 'teEscoti' }
    expect(citaProtegida(especial)).toBe(true)
    expect(anotarDesdeLista(especial)).toBe(false)
    expect(anotarDesdeLista({ ...cita, visibilidad: 'protegido' })).toBe(false)
  })
})
