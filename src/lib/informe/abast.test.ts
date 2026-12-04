import { describe, expect, it } from 'vitest'
import { abastDe, juntarPlantilla, MIDA_TROS, partirPlantilla } from './abast'
import { clausPermeses, fusionar } from './model'
import { SECCIONS_QUALITATIU } from './seccions'
import { PARTS } from './tipus'

const publica = { kty: 'EC' }
const alumnes = [{ id: 'a1', nom: 'Aina Ficticia' }, { id: 'a2', nom: 'Biel Ficticio' }]
const informe = { trimestre: 1 as const, mode: 'escala' as const, partsAlumnat: PARTS, publica }

describe('abast de cada enlace', () => {
  it('especialista: su área, columna MÈSTRES, toda la clase', () => {
    const a = abastDe(informe, { tipus: 'especialista', parts: ['musica'], alumnoIds: ['a1', 'a2'], expira: 9 }, alumnes, 'Musica', '2026-27')
    expect(a).toMatchObject({ grops: ['mestres'], parts: ['musica'], alumnes, expira: 9 })
    expect([...clausPermeses(a).keys()].every((k) => k.includes('|mestres|musica') || k.includes('.mestres.musica'))).toBe(true)
  })
  it('alumno: solo su nombre y ALUMNAT; familia: FAMILHES de las transversales', () => {
    const al = abastDe(informe, { tipus: 'alumne', parts: [], alumnoIds: ['a2'], expira: 9 }, alumnes, 'Biel', '2026-27')
    expect(al.alumnes).toEqual([{ id: 'a2', nom: 'Biel Ficticio' }])
    expect([...clausPermeses(al).values()].every((c) => c.grop === 'alumnat')).toBe(true)
    const fa = abastDe(informe, { tipus: 'familha', parts: ['musica'], alumnoIds: ['a1'], expira: 9 }, alumnes, 'Familha', '2026-27')
    expect(fa.parts).toEqual(['transversal'])
    expect([...clausPermeses(fa).values()].every((c) => c.grop === 'familhes')).toBe(true)
  })
  it('un enlace no puede escribir en otro alumno aunque lo intente', () => {
    const al = abastDe(informe, { tipus: 'alumne', parts: [], alumnoIds: ['a2'], expira: 9 }, alumnes, 'Biel', '2026-27')
    const clau = [...clausPermeses(al).keys()][0]
    const r = fusionar({}, { v: 1, alumnes: { a1: { [clau]: [1, 1] }, a2: { [clau]: [1, 1] } } }, al, 'e', 5)
    expect(Object.keys(r.canvis)).toEqual(['a2'])
  })
  it('modo cualitativo: el abast solo lleva las secciones del enlace', () => {
    const q = { ...informe, mode: 'qualitatiu' as const, seccions: SECCIONS_QUALITATIU }
    expect(abastDe(q, { tipus: 'especialista', parts: ['fisica'], alumnoIds: ['a1'], expira: 9 }, alumnes, 'EF', '2026-27').seccions?.map((s) => s.titol)).toEqual(['EDUCACION FISICA'])
    expect(abastDe(q, { tipus: 'alumne', parts: [], alumnoIds: ['a1'], expira: 9 }, alumnes, 'A', '2026-27').seccions?.map((s) => s.titol)).toEqual(['COMA SÒ'])
    expect(abastDe(q, { tipus: 'familha', parts: [], alumnoIds: ['a1'], expira: 9 }, alumnes, 'F', '2026-27').seccions).toEqual([])
  })
})

describe('plantilla en trozos', () => {
  it('parte y junta sin perder bytes; si falta un trozo, null', () => {
    const bytes = Uint8Array.from({ length: MIDA_TROS * 2 + 123 }, (_, i) => (i * 7) % 256)
    const t = partirPlantilla(bytes, 'p1', 'plantilha.pdf')
    expect(t).toHaveLength(3)
    expect(juntarPlantilla([...t].reverse(), 'p1')).toEqual(bytes)
    expect(juntarPlantilla(t.slice(1), 'p1')).toBeNull()
    expect(juntarPlantilla(t, 'altra')).toBeNull()
  })
})
