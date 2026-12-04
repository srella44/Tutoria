// Enlace con Scenaris (decisión 0032): emparejar alumnado, resumen del trimestre y evidencias. Datos 100 % ficticios.
import { describe, expect, it } from 'vitest'
import { darrerTrimestreAmbDades, emparellar, esExportacio, evidenciesScenaris, grupCompatible, normalizar, resumTrimestre, scenarisDe, type ExportScenaris } from './scenaris'

const exp: ExportScenaris = {
  versio: 1, generat: '2026-11-30T10:00:00Z', curs: { id: 'c26', nom: '2026-2027' },
  trimestres: [{ id: 't1', numero: 1, nom: 'Prumèr trimestre', mode: 'rubrica', barrat: false }, { id: 't2', numero: 2, nom: 'Dusau trimestre', mode: 'rubrica', barrat: false }],
  classes: [{ id: 'k4a', nom: '4t A', nivell: '4', grup: 'A' }, { id: 'k4b', nom: '4t B', nivell: '4', grup: 'B' }],
  alumnes: [
    { id: 's1', nom: 'Arnau', cognoms: 'Pròva Fictícia', nomComplet: 'Arnau Pròva Fictícia', classeId: 'k4a' },
    { id: 's2', nom: 'Laia', cognoms: 'Exemple Inventat', nomComplet: 'Laia Exemple Inventat', classeId: 'k4a' },
    { id: 's3', nom: 'Pau', cognoms: 'Imaginari', nomComplet: 'Pau Imaginari', classeId: 'k4a' },
    { id: 's4', nom: 'Nil', cognoms: 'Simulat Dus', nomComplet: 'Nil Simulat Dus', classeId: 'k4b' },
  ],
  escenaris: [{ id: 'e1', nom: 'Era hèsta deth vilatge' }, { id: 'e2', nom: 'Eth mercat' }],
  indicadors: [
    { id: 'i1', codi: 'COM1', texte: 'Exprimís es sues idèes damb claretat', bloc: 'b1', blocTitol: 'Comunicacion', area: 'a', areaTitol: 'Lengua' },
    { id: 'i2', codi: 'COM2', texte: 'Escote as auti', bloc: 'b1', blocTitol: 'Comunicacion', area: 'a', areaTitol: 'Lengua' },
    { id: 'i3', codi: 'AUT1', texte: 'Organize eth sòn trabalh', bloc: 'b2', blocTitol: 'Autonomia', area: 'a', areaTitol: 'Lengua' },
    { id: 'i4', codi: 'AUT2', texte: 'Demane ajuda quan cau', bloc: 'b2', blocTitol: 'Autonomia', area: 'a', areaTitol: 'Lengua' },
  ],
  participacions: [
    { alumneId: 's1', trimestreId: 't1', torn: 2, escenariId: 'e2', estat: 'avaluat', notes: { i1: 4, i2: 2, i3: 1, i4: 'NO' } },
    { alumneId: 's1', trimestreId: 't1', torn: 1, escenariId: 'e1', estat: 'avaluat', notes: { i1: 3, i2: 3, i3: 2 } },
    { alumneId: 's1', trimestreId: 't2', torn: 1, escenariId: 'e1', estat: null, notes: {} },
  ],
  informes: [{ alumneId: 's1', trimestreId: 't1', estat: 'tancat', texteCompartit: 'Arnau a avançat fòrça.', texteFamilies: null }],
}
const al = (id: string, nombre: string, apellidos: string, grupo = '4t A') => ({ id, nombre, apellidos, grupo })

describe('emparejar alumnado', () => {
  it('normaliza acentos, mayúsculas y signos', () => {
    expect(normalizar('  Àrnau  PRÒVA-Fictícia ')).toBe('arnau prova ficticia')
  })
  it('grupo compatible: vacío, nombre de clase o letra', () => {
    expect(grupCompatible('', exp.classes[0])).toBe(true)
    expect(grupCompatible('4t A', exp.classes[0])).toBe(true)
    expect(grupCompatible('A', exp.classes[0])).toBe(true)
    expect(grupCompatible('4t B', exp.classes[0])).toBe(false)
  })
  it('automático con nombre exacto y grupo; sugerencia con iniciales; nada si el grupo no casa', () => {
    const alumnos = [al('a1', 'arnau', 'Prova Ficticia'), al('a2', 'Laia', 'E.'), al('a4', 'Nil', 'Simulat Dus', '4t A')]
    const r = emparellar(exp, alumnos, [])
    expect(r.resolts).toEqual({ s1: 'a1' })
    expect(r.automatics).toEqual([{ id: 's1', alumnoId: 'a1' }])
    expect(r.pendents.find((p) => p.scenarisId === 's2')?.suggeriments).toEqual(['a2'])
    expect(r.pendents.find((p) => p.scenarisId === 's4')?.suggeriments).toEqual([])
    expect(scenarisDe(r.resolts, 'a1')).toBe('s1')
  })
  it('recuerda lo asignado (también «non ei en Tutoria») y no reutiliza ese alumno', () => {
    const alumnos = [al('a1', 'Arnau', 'Pròva Fictícia'), al('a3', 'Pau', 'Imaginari')]
    const r = emparellar(exp, alumnos, [{ id: 's3', alumnoId: 'a1' }, { id: 's2', alumnoId: null }, { id: 'sx', alumnoId: 'a3' }])
    expect(r.resolts).toEqual({ s3: 'a1', s2: null })
    expect(r.pendents.map((p) => p.scenarisId)).toEqual(['s1', 's4'])
  })
  it('olvida una asignación a un alumno borrado y no empareja automáticamente si hay dos candidatos', () => {
    const alumnos = [al('a1', 'Arnau', 'Pròva Fictícia'), al('a9', 'Arnau', 'Prova Ficticia')]
    const r = emparellar(exp, alumnos, [{ id: 's1', alumnoId: 'borrat' }])
    expect(r.resolts).toEqual({})
    expect(r.pendents.find((p) => p.scenarisId === 's1')?.suggeriments).toEqual(['a1', 'a9'])
  })
  it('valida la forma de la exportación', () => {
    expect(esExportacio(exp)).toBe(true)
    expect(esExportacio({ versio: 2 })).toBe(false)
    expect(esExportacio(null)).toBe(false)
  })
})

describe('resumen del trimestre e indicadores', () => {
  it('fuertes = media 3–4, a trabajar = media 1–2, por bloque; «NO» no cuenta; escenarios por turno', () => {
    const r = resumTrimestre(exp, 's1', 't1')!
    expect(r.escenaris.map((e) => e.torn)).toEqual([1, 2])
    expect(r.avaluats).toBe(3)
    expect(r.blocs).toEqual([
      { bloc: 'b1', titol: 'Comunicacion', forts: ['Exprimís es sues idèes damb claretat'], treballar: [], altres: 1 },
      { bloc: 'b2', titol: 'Autonomia', forts: [], treballar: ['Organize eth sòn trabalh'], altres: 0 },
    ])
    expect(r.informe?.estat).toBe('tancat')
  })
  it('trimestre desconocido = null; sin notas = sin bloques', () => {
    expect(resumTrimestre(exp, 's1', 'tx')).toBeNull()
    const r = resumTrimestre(exp, 's1', 't2')!
    expect(r.blocs).toEqual([])
    expect(r.escenaris[0].estat).toBeNull()
  })
  it('evidencias compactas, sin niveles numéricos', () => {
    const ev = evidenciesScenaris(resumTrimestre(exp, 's1', 't1')!)
    expect(ev.map((e) => e.id)).toEqual(['escenaris', 'rubrica', 'comentari'])
    expect(ev[0].text).toBe('Scenaris (Prumèr trimestre): Era hèsta deth vilatge (torn 1), Eth mercat (torn 2).')
    expect(ev[1].text).toContain('- Comunicacion: punts fòrts: Exprimís es sues idèes damb claretat.')
    expect(ev[1].text).toContain('- Autonomia: a trabalhar: Organize eth sòn trabalh.')
    expect(ev[1].text).not.toMatch(/\d/)
    expect(ev[2].text).toBe('Comentari des mèstres de Scenaris: «Arnau a avançat fòrça.»')
  })
  it('quita el punto final de los indicadores (sin «..»)', () => {
    const e2 = { ...exp, indicadors: exp.indicadors.map((i) => ({ ...i, texte: `${i.texte}.` })) }
    const ev = evidenciesScenaris(resumTrimestre(e2, 's1', 't1')!)
    expect(ev[1].text).toContain('punts fòrts: Exprimís es sues idèes damb claretat.')
    expect(ev[1].text).not.toContain('..')
  })
  it('propone el último trimestre con notas o informe', () => {
    expect(darrerTrimestreAmbDades(exp)?.id).toBe('t1')
    expect(darrerTrimestreAmbDades({ ...exp, participacions: [], informes: [] })?.id).toBe('t2')
  })
  it('recorta indicadores y comentarios largos', () => {
    const ev = evidenciesScenaris(resumTrimestre(exp, 's1', 't1')!, { maxIndicador: 10, maxComentari: 8 })
    expect(ev[1].text).toContain('Exprimís …')
    expect(ev[2].text).toBe('Comentari des mèstres de Scenaris: «Arnau a…»')
  })
})
