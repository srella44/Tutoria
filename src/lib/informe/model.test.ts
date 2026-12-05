import { describe, expect, it } from 'vitest'
import { SECCIONS_QUALITATIU } from './seccions'
import { ambText, campsDe, clauSeccio, totsElsCamps } from './model'

describe('campos del informe', () => {
  it('escala: el alumnado solo tiene la columna ALUMNAT', () => {
    const alumne = campsDe('escala', ['alumnat'], 'tot')
    expect(alumne.every((c) => c.grop === 'alumnat')).toBe(true)
    expect(alumne.some((c) => c.tipus === 'text')).toBe(true)
  })
  it('modo cualitativo: un texto por sección con texto, cada una de su responsable', () => {
    expect(totsElsCamps('qualitatiu')).toHaveLength(SECCIONS_QUALITATIU.filter((s) => s.text).length)
    expect(campsDe('qualitatiu', ['mestres'], ['musica']).map((c) => c.tipus === 'text' && c.seccio?.titol)).toEqual(['MUSICA'])
    expect(campsDe('qualitatiu', ['alumnat'], 'tot').map((c) => c.tipus === 'text' && c.seccio?.titol)).toEqual(['COMA SÒ'])
  })
  it('secciones propias definen sus campos; ambText solo cuenta textos no vacíos', () => {
    const seccions = [{ id: 'x1', titol: 'TEATRE', nivell: 2 as const, text: true, propietari: 'musica' as const }]
    expect(campsDe('qualitatiu', ['mestres'], ['musica'], seccions).map((c) => c.clau)).toEqual([clauSeccio('x1')])
    expect(ambText({ [clauSeccio('x1')]: { v: 'Hèt', t: 1, de: 'tutor' } }, clauSeccio('x1'))).toBe(true)
    expect(ambText({ [clauSeccio('x1')]: { v: '', t: 1, de: 'tutor' } }, clauSeccio('x1'))).toBe(false)
  })
})
