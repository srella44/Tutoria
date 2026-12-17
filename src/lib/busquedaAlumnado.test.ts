import { describe, expect, it } from 'vitest'
import { buscarAlumno } from './busquedaAlumnado'

const alumno = { nombre: 'Dídac', apellidos: 'Exemple Fictici', numeroLista: 3 }

describe('buscador de la clase y de la captura', () => {
  it('encuentra nombre y apellidos sin tildes y en cualquier orden', () => {
    expect(buscarAlumno('  FICTICI   didac ')(alumno)).toBe(true)
    expect(buscarAlumno('didac prova')(alumno)).toBe(false)
    expect(buscarAlumno('   ')(alumno)).toBe(true)
  })

  it('busca el número completo, también con un cero inicial', () => {
    expect(buscarAlumno('03')(alumno)).toBe(true)
    expect(buscarAlumno('3')({ ...alumno, numeroLista: 13 })).toBe(false)
    expect(buscarAlumno('3')({ ...alumno, numeroLista: undefined })).toBe(false)
  })
})
