// Notas finales del T3 (decisión 0038). Datos ficticios.
import { describe, expect, it } from 'vitest'
import fontDb from '../../data/db.ts?raw'
import fontSync from '../../../functions/api/sync.ts?raw'
import fontStore from '../../data/store.tsx?raw'
import fontTaula from '../../components/notes/TaulaNotes.tsx?raw'
import { AREES_DEFECTE, completColumna, completFila, nomCurt, type NotesAlumne } from './arees'
import { AREES_DE_PART, aAcceptar, alertes, areesDeBloc, llegirPrepausaIA, notaDePunts, prepausar, type EvidNotes } from './prepausa'
import { csvNotes, htmlNotes, taulaNotes, textAlertes, tsvNotes } from './exportar'
import { evidNotes } from './evidencia'
import { totsElsCamps } from '../informe/model'
import type { CampNivell } from '../informe/model'
import type { InformeAlumne, InformeTrimestral } from '../../data/types'

const buida: EvidNotes = { marques: [], blocs: [], textos: [] }
const nota = (v: NotesAlumne[string]['v']) => ({ v, t: 1, de: 'tutor' as const })
const arees = AREES_DEFECTE

describe('áreas de Esfer@', () => {
  it('las 12 áreas oficiales, con religión/valores opcional', () => {
    expect(arees.map((a) => a.id)).toEqual(['aranes', 'catalan', 'castelhan', 'frances', 'angles', 'matematiques', 'natural', 'social', 'artistica', 'fisica', 'religio', 'digital'])
    expect(arees.find((a) => a.id === 'artistica')?.ca).toBe('Educació artística (visual i plàstica, música i dansa)')
    expect(arees.filter((a) => a.opcional).map((a) => a.id)).toEqual(['religio'])
    expect(nomCurt(arees[0])).toBe('Aranés')
    expect(nomCurt({ ...arees[0], oc: 'Aranés (oral)' })).toBe('Aranés (oral)')
  })
  it('completitud por fila (lo opcional no cuenta) y por columna', () => {
    const n: NotesAlumne = Object.fromEntries(arees.filter((a) => !a.opcional).map((a) => [a.id, nota('AS')]))
    expect(completFila(arees, n)).toEqual({ fetes: 12, total: 12 })
    expect(completFila(arees, { aranes: nota('AN') })).toEqual({ fetes: 2, total: 12 })
    expect(completColumna(arees[0], [n, undefined, { catalan: nota('AE') }])).toBe(1)
  })
})

describe('propuesta orientativa', () => {
  it('escala del T1 → áreas (entorno a natural y social; música y plástica a artística)', () => {
    expect(AREES_DE_PART.entorn).toEqual(['natural', 'social'])
    expect(AREES_DE_PART.musica).toEqual(['artistica'])
    const p = prepausar(arees, { ...buida, marques: [{ part: 'matematiques', v: 3 }, { part: 'matematiques', v: 3 }, { part: 'entorn', v: 0 }, { part: 'entorn', v: 1 }] })
    expect(p.matematiques?.nota).toBe('AE')
    expect(p.matematiques?.per).toMatch(/T1: 2 marques/)
    expect(p.natural?.nota).toBe('NA')
    expect(p.social?.nota).toBe('NA')
  })
  it('sin evidencias suficientes, «—» (null)', () => {
    const p = prepausar(arees, { ...buida, marques: [{ part: 'angles', v: 2 }] })
    expect(p.angles).toBeNull()
    expect(p.digital).toBeNull()
  })
  it('bloques de Scenaris por el título; áreas añadidas por su nombre', () => {
    expect(areesDeBloc('Matemàtiques: càlcul', arees)).toEqual(['matematiques'])
    expect(areesDeBloc('Competència digital', arees)).toEqual(['digital'])
    expect(areesDeBloc('Robòtica educativa', [{ id: 'a-1', oc: 'Robotica', ca: 'Robòtica' }])).toEqual(['a-1'])
    const p = prepausar(arees, { ...buida, blocs: [{ titol: 'Matemàtiques', forts: 4, treballar: 0, altres: 0 }] })
    expect(p.matematiques).toMatchObject({ nota: 'AE' })
    expect(p.matematiques?.per).toContain('Scenaris: 4 fòrts')
  })
  it('los textos del T2 pesan menos que el nivel', () => {
    const p = prepausar(arees, { ...buida, marques: [{ part: 'fisica', v: 1 }, { part: 'fisica', v: 1 }], textos: [{ seccio: 'educacion-fisica', text: 'Participa molt ben e damb interès en totes es activitats.' }] })
    expect(p.fisica?.nota).toBe('AS')
  })
  it('umbrales de la media 0–3', () => {
    expect([0, 0.74, 0.75, 1.59, 1.6, 2.39, 2.4, 3].map(notaDePunts)).toEqual(['NA', 'NA', 'AS', 'AS', 'AN', 'AN', 'AE', 'AE'])
  })
  it('nunca se aplica sola: «Acceptar totes» solo llena casillas vacías', () => {
    const p = prepausar(arees, { ...buida, marques: [{ part: 'aranes', v: 3 }, { part: 'aranes', v: 3 }, { part: 'catalan', v: 0 }, { part: 'catalan', v: 0 }] })
    expect(aAcceptar(arees, { aranes: nota('AS') }, p)).toEqual({ catalan: 'NA' })
    expect(aAcceptar(arees, undefined, {})).toEqual({})
    // La tabla no llama a posar() al calcular: solo en un toque o tras confirmar.
    expect(fontTaula).toMatch(/window\.confirm\(t\.notesAcceptarConfirmar/)
    expect(fontTaula.match(/d\.posar\(/g)?.length).toBe(2)
  })
})

describe('evidencias del curso', () => {
  it('niveles del maestro del T1 y textos del T2 del mismo curso; nada de otros cursos ni del T3', () => {
    const camp = totsElsCamps('escala').find((c): c is CampNivell => c.tipus === 'nivell' && c.grop === 'mestres' && c.part === 'matematiques')!
    const inf = (cursoId: string, trimestre: 1 | 2 | 3, mode: InformeTrimestral['mode']): InformeTrimestral => ({ id: `${cursoId}:${trimestre}`, cursoId, trimestre, mode })
    const fila = (informeId: string, valors: InformeAlumne['valors']): InformeAlumne => ({ id: `${informeId}|al1`, informeId, alumnoId: 'al1', valors })
    const informes = [inf('c26', 1, 'escala'), inf('c25', 1, 'escala'), inf('c26', 3, 'escala')]
    const informesAlumnes = informes.map((i) => fila(i.id, { [camp.clau]: { v: 3, t: 1, de: 'tutor' } }))
    const e = evidNotes({ cursoId: 'c26', alumnoId: 'al1', informes, informesAlumnes, blocs: [{ titol: 'Matemàtiques', forts: ['x', 'y'], treballar: [], altres: 1 }] })
    expect(e.marques).toEqual([{ part: 'matematiques', v: 3 }])
    expect(e.blocs).toEqual([{ titol: 'Matemàtiques', forts: 2, treballar: 0, altres: 1 }])
  })
})

describe('alertas para la sesión', () => {
  it('alumnos con NA y notas a dos niveles o más de la propuesta', () => {
    const r = alertes(arees, [
      { alumnoId: 'a', notes: { aranes: nota('NA') }, prepauses: {} },
      { alumnoId: 'b', notes: { matematiques: nota('AE') }, prepauses: { matematiques: { nota: 'AS', punts: 1, per: '' } } },
      { alumnoId: 'c', notes: { matematiques: nota('AN') }, prepauses: { matematiques: { nota: 'AS', punts: 1, per: '' } } },
    ])
    expect(r).toEqual([
      { alumnoId: 'a', na: ['aranes'], diferents: [] },
      { alumnoId: 'b', na: [], diferents: [{ area: 'matematiques', nota: 'AE', prepausa: 'AS' }] },
    ])
  })
  it('texto para el acta', () => {
    expect(textAlertes('Títol', [{ nom: 'Ona Fictícia Prova', na: ['Matematiques'], diferents: ['Anglés: AE (evidéncies: AS)'] }]))
      .toBe('Títol:\n- Ona Fictícia Prova: NA (Matematiques); Anglés: AE (evidéncies: AS).')
  })
})

describe('Prepausa IA', () => {
  it('lee una línea por área e ignora lo demás', () => {
    const r = llegirPrepausaIA('aranes: AN — participa e escriu ben\n- matematiques: AS - calcul a melhorar\ninventada: AE — x\nfisica: — — sense pro evidéncies\nHola', arees)
    expect(Object.keys(r)).toEqual(['aranes', 'matematiques'])
    expect(r.aranes).toMatchObject({ nota: 'AN', per: 'participa e escriu ben' })
  })
})

describe('exportar', () => {
  const files = [{ nom: 'Pol Inventat Exemple', notes: { aranes: nota('AE'), matematiques: nota('AS') } }, { nom: 'Biel Simulat Demo' }]
  const dues = arees.slice(4, 6)
  it('TSV: alumno y áreas con el nombre oficial en catalán', () => {
    expect(taulaNotes(dues, files)[0]).toEqual(['Alumne', 'Segona llengua estrangera: anglès', 'Matemàtiques'])
    expect(tsvNotes(arees.slice(5, 6), files)).toBe('Alumne\tMatemàtiques\nPol Inventat Exemple\tAS\nBiel Simulat Demo\t')
  })
  it('CSV con BOM, «;» y CRLF; comillas si hace falta', () => {
    const c = csvNotes([{ id: 'x', oc: 'X', ca: 'Àrea; nova' }], [{ nom: 'Tecla "Prova" Antiga' }])
    expect(c).toBe('﻿Alumne;"Àrea; nova"\r\n"Tecla ""Prova"" Antiga";\r\n')
  })
  it('impresión: tabla y leyenda', () => {
    const h = htmlNotes('Notes <finals>', dues, files)
    expect(h).toContain('Notes &lt;finals&gt;')
    expect(h).toContain('Assoliment excel·lent')
  })
})

describe('guardado: curso en el id, cifrado y sincronizado', () => {
  it('ids con el curso escolar y tablas nuevas en la base local y en la sincronización', () => {
    expect(fontStore).toContain("const id = `${cursoId}:${alumnoId}`")
    expect(fontDb).toMatch(/this\.version\(11\)\.stores\(\{ notesFinals: 'id', areesNotes: 'id' \}\)/)
    expect(fontSync).toMatch(/'notesFinals'/)
    expect(fontSync).toMatch(/'areesNotes'/)
  })
})
