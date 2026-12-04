import { describe, expect, it } from 'vitest'
import { campsDe, campsDeColumna, clauCaixa, clauNivell, clauQualitativa, fusionar, progres } from './model'
import type { Abast, Aportacio, ValorsAlumne } from './tipus'

const especialista: Pick<Abast, 'mode' | 'grops' | 'parts' | 'alumnes'> = { mode: 'escala', grops: ['mestres'], parts: ['musica'], alumnes: [{ id: 'a1', nom: 'A' }, { id: 'a2', nom: 'B' }] }
const musica1 = clauNivell('interpretacion.1', 'mestres', 'musica')
const plastica1 = clauNivell('interpretacion.1', 'mestres', 'plastica')
const alumnat1 = clauNivell('interpretacion.1', 'alumnat', 'musica')

describe('abast de cada enlace', () => {
  it('alumno: solo ALUMNAT; familia: solo FAMILHES de las transversales (sin las grises)', () => {
    const alumne = campsDe('escala', ['alumnat'], ['transversal', 'aranes', 'catalan', 'castelhan', 'frances', 'angles', 'entorn', 'matematiques', 'musica', 'plastica', 'fisica'])
    expect(alumne.every((c) => c.grop === 'alumnat')).toBe(true)
    expect(alumne.filter((c) => c.tipus === 'nivell')).toHaveLength(38 + 90 + 42 + 29 + 14 + 12)
    const familha = campsDeColumna('escala', 'familhes', [])
    expect(familha).toHaveLength(38 - 6)
    expect(familha.some((c) => c.clau === clauNivell('unMadeish.1', 'familhes', null))).toBe(false)
  })
  it('modo cualitativo: un texto por bloque y materia', () => {
    const c = campsDe('qualitatiu', ['mestres'], ['catalan'])
    expect(c.map((x) => x.clau)).toEqual([
      clauQualitativa('escotar', 'mestres', 'catalan'), clauQualitativa('parlar', 'mestres', 'catalan'), clauCaixa('p5.satisfaccion.mestres'), clauCaixa('p5.milhora.mestres'),
      clauQualitativa('lieger', 'mestres', 'catalan'), clauCaixa('p6.satisfaccion.mestres'), clauCaixa('p6.milhora.mestres'),
      clauQualitativa('escriuer', 'mestres', 'catalan'), clauCaixa('p7.satisfaccion.mestres'), clauCaixa('p7.milhora.mestres'),
    ])
  })
})

describe('fusión de aportaciones', () => {
  it('aplica lo permitido y rechaza otras columnas, otros alumnos y valores no válidos', () => {
    const ap: Aportacio = { v: 1, alumnes: {
      a1: { [musica1]: [2, 100], [plastica1]: [3, 100], [alumnat1]: [1, 100], 'n|inventat|mestres|musica': [1, 100], [clauNivell('interpretacion.2', 'mestres', 'musica')]: [7 as 0, 100] },
      intrus: { [musica1]: [1, 100] },
    } }
    const r = fusionar({}, ap, especialista, 'enllac-1', 500)
    expect(r.canvis).toEqual({ a1: { [musica1]: { v: 2, t: 100, de: 'enllac-1' } } })
    expect(r.aplicats).toBe(1)
    expect(r.rebutjats).toBe(5)
  })

  it('gana lo más reciente por campo; el reloj del aparato no pasa de la llegada al servidor; es idempotente', () => {
    const actuals: Record<string, ValorsAlumne> = { a1: { [musica1]: { v: 0, t: 300, de: 'tutor' } } }
    const vell: Aportacio = { v: 1, alumnes: { a1: { [musica1]: [3, 200] } } }
    expect(fusionar(actuals, vell, especialista, 'e', 1000).aplicats).toBe(0)
    const futur: Aportacio = { v: 1, alumnes: { a1: { [musica1]: [3, 9_999_999] } } }
    const r = fusionar(actuals, futur, especialista, 'e', 1000)
    expect(r.canvis.a1[musica1]).toEqual({ v: 3, t: 1000, de: 'e' })
    // La corrección posterior del tutor gana a ese valor.
    const corregit: Record<string, ValorsAlumne> = { a1: { [musica1]: { v: 1, t: 1001, de: 'tutor' } } }
    expect(fusionar(corregit, futur, especialista, 'e', 1000).aplicats).toBe(0)
    // Repetir la misma aportación no cambia nada.
    expect(fusionar({ a1: r.canvis.a1 }, futur, especialista, 'e', 1000).aplicats).toBe(0)
  })

  it('borrar (null) también viaja y textos demasiado largos se rechazan', () => {
    const caixa = clauCaixa('p11.milhora.mestres.musica')
    const actuals = { a1: { [musica1]: { v: 2 as const, t: 1, de: 'e' } } }
    const r = fusionar(actuals, { v: 1, alumnes: { a1: { [musica1]: [null, 5], [caixa]: ['x'.repeat(5000), 5] } } }, especialista, 'e', 10)
    expect(r.canvis.a1[musica1].v).toBeNull()
    expect(r.rebutjats).toBe(1)
  })

  it('una aportación con forma extraña no rompe nada', () => {
    expect(fusionar({}, { v: 2 } as unknown as Aportacio, especialista, 'e', 1).aplicats).toBe(0)
    expect(fusionar({}, { v: 1, alumnes: { a1: 'x' } } as unknown as Aportacio, especialista, 'e', 1).rebutjats).toBe(1)
  })

  it('progreso por columna', () => {
    const camps = campsDeColumna('escala', 'musica', [])
    expect(progres(camps, undefined)).toEqual({ fets: 0, total: 9 })
    expect(progres(camps, { [musica1]: { v: 0, t: 1, de: 'e' }, [clauCaixa('p11.milhora.mestres.musica')]: { v: '', t: 1, de: 'e' } })).toEqual({ fets: 1, total: 9 })
  })
})
