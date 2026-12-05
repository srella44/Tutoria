// @vitest-environment jsdom
// Rúbricas de Scenaris importadas de Word (decisión 0034). El .docx se GENERA aquí, con la misma disposición que las
// rúbricas en papel (celdas combinadas incluidas) y datos 100 % ficticios: nombres, escenarios desconocidos e indicadores.
import { strToU8, zipSync } from 'fflate'
import fontSync from '../../functions/api/sync.ts?raw'
import fontDb from '../data/db.ts?raw'
import fontEnllac from '../data/useScenaris.ts?raw'
import { describe, expect, it } from 'vitest'
import { cifrar, descifrar } from './cripto'
import {
  avisosRubrica, combinarTrimestres, editarEscenaris, emparellarFitxers, escenarisAGuardar, ESTAT_SENSE_RUBRICA, fitxersDeSeleccio,
  cursoDeRubrica, idRubrica, llegirDocx, migrarRubriques, rubriquesDelCurs, llegirRubrica, nomPerCercar, normalitzarEscenari, resumImportat, trimestresAmbImportats, type RubricaImportada,
} from './rubriquesWord'
import { evidenciesScenaris, resumTrimestre, type ExportScenaris } from './scenaris'

// ── Generador de .docx ficticio ─────────────────────────────────────────────
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const p = (s: string) => `<w:p><w:r><w:t xml:space="preserve">${esc(s)}</w:t></w:r></w:p>`
type C = { t?: string; span?: number; vm?: 'restart' | 'continue' }
const tc = ({ t = '', span = 1, vm }: C) =>
  `<w:tc><w:tcPr>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${vm ? (vm === 'restart' ? '<w:vMerge w:val="restart"/>' : '<w:vMerge/>') : ''}</w:tcPr>${t ? t.split('\n').map(p).join('') : '<w:p/>'}</w:tc>`
const tr = (cells: C[], gridBefore = 0) => `<w:tr>${gridBefore ? `<w:trPr><w:gridBefore w:val="${gridBefore}"/></w:trPr>` : ''}${cells.map(tc).join('')}</w:tr>`
/** Fila de indicador: «x» en (grupo 0–2, nivel 4–1). */
const ind = (text: string, marques: [number, number][] = [], vmLabel?: 'restart' | 'continue') => tr([
  { t: vmLabel === 'continue' ? '' : text, vm: vmLabel },
  ...Array.from({ length: 12 }, (_, k) => ({ t: marques.some(([g, n]) => g === Math.floor(k / 4) && n === 4 - (k % 4)) ? 'X' : '' })),
])
const capBloc = (titol: string) => tr([{ t: titol }, ...Array.from({ length: 12 }, (_, k) => ({ t: String(4 - (k % 4)) }))])

function docx(op: { nom?: string; escenaris: [string, string, string]; titol?: string }) {
  const files = [
    tr([{ t: `Nòm: ${op.nom ?? ''}`, span: 5 }, { t: 'Cors: 4au B', span: 8 }]),
    tr([{ t: '2 au CICLE  SCENARIS' }, ...op.escenaris.map((t) => ({ t, span: 4 }))]),
    tr([{ t: 'DATA' }, { t: '07/10/2026', span: 4 }, { t: '', span: 4 }, { t: '02/12/2026\n03/12/2026', span: 4 }]),
    tr([{ t: 'ÀREA PRIMÈRA FICTÍCIA', span: 13 }]),
    capBloc('BLÒC DE PRÒVA U'),
    ind('Indicador fictici un.', [[0, 4], [1, 3], [2, 1]]),
    ind('Indicador fictici dus.', [[0, 4], [0, 2], [1, 2]]), // dues «x» en eth grop 1
    ind('Indicador fictici tres.', [[0, 3]]),
    capBloc('BLÒC DE PRÒVA DUS'),
    ind('Indicador fictici quate', [[0, 1], [1, 4]], 'restart'),
    ind('', [], 'continue'), // continuación de una celda combinada en vertical: no es un indicador
    tr([{ t: '', span: 5 }, ...Array.from({ length: 8 }, () => ({}))]),
    tr([{ t: 'ÀREA SEGONA FICTÍCIA', span: 13 }]),
    capBloc('BLÒC DE PRÒVA TRES'),
    ind('Indicador fictici cinc.', [[0, 2], [1, 1]]),
    // Celdas combinadas en horizontal: la «x» cuenta por su columna en la rejilla (4 = nivel 1 del turno 1).
    tr([{ t: 'Indicador fictici sies.' }, { span: 3 }, { t: 'x' }, { span: 4 }, { span: 4 }]),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${p(op.titol ?? '1èr trimèstre  2au CICLE AVALORACION RUBRICA SCENARIS')}${p('1-Jamés; 2- A còps;  3- Soent;  4- Tostemp')}<w:tbl><w:tblGrid>${'<w:gridCol/>'.repeat(13)}</w:tblGrid>${files.join('')}</w:tbl></w:body></w:document>`
  return zipSync({ '[Content_Types].xml': strToU8('<Types/>'), 'word/document.xml': strToU8(xml) })
}

const llegeix = async (d: Uint8Array) => { const { paragrafs, taules } = await llegirDocx(d); return llegirRubrica(paragrafs, taules[0]) }

describe('leer la rúbrica de un .docx generado', () => {
  it('nombre, curso, trimestre, escenarios normalizados por turno, fechas e indicadores por bloque', async () => {
    const r = await llegeix(docx({ nom: 'Arnau Pròva', escenaris: ['GUTTEMBERG', 'PPICASSO', 'Era hèsta inventada'] }))
    expect(r.nomEscrit).toBe('Arnau Pròva')
    expect(r.cors).toBe('4au B')
    expect(r.trimestre).toBe(1)
    expect(r.torns.map((t) => [t.torn, t.nom, t.conegut])).toEqual([[1, 'Gutenberg', true], [2, 'Pablo Picasso', true], [3, 'Era hèsta inventada', false]])
    expect(r.torns[0].data).toBe('07/10/2026')
    expect(r.torns[2].data).toBe('02/12/2026\n03/12/2026')
    expect(r.indicadors.map((i) => [i.codi, i.bloc, i.area])).toEqual([['1', 'A1', 'A'], ['2', 'A1', 'A'], ['3', 'A1', 'A'], ['4', 'A2', 'A'], ['5', 'B1', 'B'], ['6', 'B1', 'B']])
    expect(r.indicadors[3]).toMatchObject({ texte: 'Indicador fictici quate', blocTitol: 'BLÒC DE PRÒVA DUS', areaTitol: 'ÀREA PRIMÈRA FICTÍCIA' })
  })
  it('una «x» por indicador y turno da el nivel; dos «x» se avisan y no entran; celdas combinadas por posición', async () => {
    const r = await llegeix(docx({ escenaris: ['Marie Curie', 'Coco Chanel', 'Gaudí'] }))
    const [t1, t2, t3] = r.torns
    expect(t1.notes).toEqual({ 'word:1': 4, 'word:3': 3, 'word:4': 1, 'word:5': 2, 'word:6': 1 })
    expect(t1.dobles).toEqual(['Indicador fictici dus.'])
    expect(t1.marques).toBe(7)
    expect(t2.notes).toEqual({ 'word:1': 3, 'word:2': 2, 'word:4': 4, 'word:5': 1 })
    expect(t3.notes).toEqual({ 'word:1': 1 })
    expect(avisosRubrica(r).dobles).toEqual([{ torn: 1, indicadors: ['Indicador fictici dus.'] }])
  })
  it('turno con nombre y sin marcas, y marcas sin nombre', async () => {
    const r = await llegeix(docx({ escenaris: ['', 'julia Otero', 'Elisabetta Dami'], titol: '2au trimèstre RUBRICA' }))
    expect(r.trimestre).toBe(2)
    expect(avisosRubrica(r).senseNom).toEqual([1])
    const r2 = await llegeix(docx({ escenaris: ['Gutenberg', 'Arzak', 'Shakespeare'] }))
    // El tercer grupo solo tiene una «x»: con otro documento sin marcas en un turno con nombre.
    expect(avisosRubrica({ torns: r2.torns.map((t) => (t.torn === 3 ? { ...t, marques: 0, notes: {} } : t)) }).senseMarques).toEqual([3])
  })
  it('del .zip solo se leen los .docx, con su carpeta (fotos, __MACOSX y ~$ se ignoran)', async () => {
    const zip = zipSync({
      'Rubriques/ARNAU /Avaloracion SCENARIS.docx': docx({ escenaris: ['Gutenberg', '', ''] }),
      'Rubriques/ARNAU /IMG_0001.HEIC': new Uint8Array([1, 2, 3]),
      'Rubriques/LAIA/~$aloracion.docx': new Uint8Array([1]),
      '__MACOSX/Rubriques/._x.docx': new Uint8Array([1]),
    })
    const fitxers = await fitxersDeSeleccio([new File([zip], 'drive.zip'), new File([docx({ escenaris: ['', '', ''] })], 'Laia.docx'), new File(['x'], 'foto.jpg')])
    expect(fitxers.map((f) => [f.carpeta, f.nom])).toEqual([['ARNAU', 'Avaloracion SCENARIS.docx'], ['', 'Laia.docx']])
    const r = await llegeix(fitxers[0].dades)
    expect(nomPerCercar(r, fitxers[0])).toBe('ARNAU')
    expect(nomPerCercar({ nomEscrit: '' }, fitxers[1])).toBe('laia')
    expect(nomPerCercar({ nomEscrit: 'Laia Exemple' }, fitxers[1])).toBe('Laia Exemple')
  })
})

describe('nombres de escenario', () => {
  it('normaliza las formas escritas a mano y deja los desconocidos', () => {
    for (const [escrit, nom] of [['GUTTEMBERG', 'Gutenberg'], ['PPICASSO', 'Pablo Picasso'], ['julia Otero', 'Júlia Otero'], ['ARZAK', 'Juan Mari Arzak'],
      ['Miyamoto', 'Shigeru Miyamoto'], ['GAUDÍ', 'Antoni Gaudí'], ['SHAKESPEARE', 'William Shakespeare'], ['ELISABETTA DAMI', 'Elisabetta Dami'],
      ['coco chanel', 'Coco Chanel'], ['Marie Curie', 'Marie Curie']]) expect(normalitzarEscenari(escrit)).toBe(nom)
    expect(normalitzarEscenari('Era hèsta inventada')).toBeNull()
    expect(normalitzarEscenari('')).toBeNull()
  })
})

describe('emparejar con el alumnado (misma regla que el enlace)', () => {
  const al = (id: string, nombre: string, apellidos: string, grupo = '4au B') => ({ id, nombre, apellidos, grupo })
  const alumnos = [al('a1', 'Arnau', 'Pròva Fictícia'), al('a2', 'Pau Andreu', 'Imaginari'), al('a3', 'Pau Miquèu', 'Inventat'), al('a4', 'Laia', 'Exemple'), al('a5', 'Nil', 'Simulat', '4au A')]
  it('automático solo si es único; nombre de pila compartido → a mano con sugerencias; el grupo filtra', () => {
    const r = emparellarFitxers([
      { clau: 'k1', nom: 'ARNAU', cors: '4au B' },
      { clau: 'k2', nom: 'PAU', cors: '4AU 26/27' },
      { clau: 'k3', nom: 'pau miquèu', cors: '' },
      { clau: 'k4', nom: 'Nil', cors: '4 au B' },
      { clau: 'k5', nom: 'Laia Exemple', cors: '' },
    ], alumnos)
    expect(r.automatics).toEqual({ k1: 'a1', k3: 'a3', k5: 'a4' })
    expect(r.suggeriments.k2).toEqual(['a2', 'a3'])
    expect(r.suggeriments.k4).toEqual([])
  })
  it('un candidato que es el único de dos ficheros no es automático', () => {
    const r = emparellarFitxers([{ clau: 'x', nom: 'Laia', cors: '' }, { clau: 'y', nom: 'LAIA', cors: '' }], alumnos)
    expect(r.automatics).toEqual({})
    expect(r.suggeriments).toEqual({ x: ['a4'], y: ['a4'] })
  })
})

describe('qué se guarda', () => {
  it('sin marcas → «sense rubrica»; marcas sin nombre → se omiten salvo que se escriba el nombre; omitir a mano', async () => {
    const r = await llegeix(docx({ escenaris: ['', 'Gutenberg', 'Shakespeare'] }))
    r.torns[1] = { ...r.torns[1], notes: {}, marques: 0 }
    expect(escenarisAGuardar(r).map((e) => [e.torn, e.nom, Object.keys(e.notes).length])).toEqual([[2, 'Gutenberg', 0], [3, 'William Shakespeare', 1]])
    expect(escenarisAGuardar(r, { 1: { nom: 'ppicasso' } })[0]).toMatchObject({ torn: 1, nom: 'Pablo Picasso', data: '07/10/2026' })
    expect(escenarisAGuardar(r, { 1: { nom: 'Inventat' }, 3: { ometre: true } }).map((e) => e.nom)).toEqual(['Inventat', 'Gutenberg'])
  })
  it('escenarios a mano: crear, renombrar sin perder notas, quitar solo los que no tienen rúbrica', () => {
    const nou = editarEscenaris(undefined, 'c26', 'a1', 1, { 1: 'gaudi', 2: '', 3: '' }, '2026-12-04T10:00:00Z')!
    expect(nou).toMatchObject({ id: 'c26:a1:1', cursoId: 'c26', origen: 'manual', escenaris: [{ torn: 1, nom: 'Antoni Gaudí', notes: {} }] })
    const amb: RubricaImportada = { ...nou, origen: 'word', escenaris: [{ torn: 1, nom: 'Gutenberg', notes: { 'word:1': 3 } }, { torn: 2, nom: 'Marie Curie', notes: {} }] }
    const ed = editarEscenaris(amb, 'c26', 'a1', 1, { 1: '', 2: '', 3: 'Coco Chanel' }, 'x')!
    expect(ed.escenaris).toEqual([{ torn: 1, nom: 'Gutenberg', notes: { 'word:1': 3 } }, { torn: 3, nom: 'Coco Chanel', notes: {} }])
    expect(editarEscenaris(undefined, 'c26', 'a1', 2, { 1: ' ' }, 'x')).toBeNull()
  })
})

// ── Con el enlace con Scenaris ──────────────────────────────────────────────
const exp: ExportScenaris = {
  versio: 1, generat: '2026-12-04T10:00:00Z', curs: { id: 'c', nom: '2026-2027' },
  trimestres: [{ id: 't1', numero: 1, nom: 'Prumèr trimèstre', mode: 'rubrica', barrat: false }, { id: 't2', numero: 2, nom: 'Dusau trimèstre', mode: 'rubrica', barrat: false }],
  classes: [], alumnes: [{ id: 's1', nom: 'Arnau', cognoms: 'Pròva', nomComplet: 'Arnau Pròva', classeId: 'k' }],
  escenaris: [{ id: 'e1', nom: 'Marie Curie' }],
  indicadors: [{ id: 'i1', codi: '1', texte: 'Indicador deth enllaç', bloc: 'A1', blocTitol: 'Blòc', area: 'A', areaTitol: 'Àrea' }],
  participacions: [{ alumneId: 's1', trimestreId: 't2', torn: 1, escenariId: 'e1', estat: 'avaluat', notes: { i1: 4 } }],
  informes: [{ alumneId: 's1', trimestreId: 't1', estat: 'esborrany', texteCompartit: 'Comentari fictici.', texteFamilies: null }],
}
const importada = (trimestre: 1 | 2 | 3): RubricaImportada => ({
  id: idRubrica('c26', 'a1', trimestre), cursoId: 'c26', alumnoId: 'a1', trimestre, origen: 'word', fitxer: 'ARNAU/Rubrica.docx', importat: '2026-12-04T09:00:00Z',
  indicadors: [
    { id: 'word:1', codi: '1', texte: 'Indicador fictici un.', bloc: 'A1', blocTitol: 'BLÒC U', area: 'A', areaTitol: 'ÀREA' },
    { id: 'word:2', codi: '2', texte: 'Indicador fictici dus.', bloc: 'A1', blocTitol: 'BLÒC U', area: 'A', areaTitol: 'ÀREA' },
  ],
  escenaris: [{ torn: 1, nom: 'Gutenberg', notes: {} }, { torn: 2, nom: 'Pablo Picasso', data: '01/12/2026', notes: { 'word:1': 4, 'word:2': 1 } }],
})
const nomT = (n: 1 | 2 | 3) => `T${n}`
const enllac = exp.trimestres.map((t) => resumTrimestre(exp, 's1', t.id)!)

describe('trimestres importados y enlace', () => {
  it('mismo resumen que el enlace; «sense rubrica» se ve pero no cuenta en punts fòrts / a trabalhar', () => {
    const r = resumImportat(importada(1), { id: 'word-1', numero: 1, nom: 'T1', mode: 'rubrica', barrat: true })
    expect(r.importat).toBe(true)
    expect(r.escenaris).toEqual([{ torn: 1, nom: 'Gutenberg', estat: ESTAT_SENSE_RUBRICA }, { torn: 2, nom: 'Pablo Picasso', estat: 'importat' }])
    expect(r.blocs).toEqual([{ bloc: 'A1', titol: 'BLÒC U', forts: ['Indicador fictici un.'], treballar: ['Indicador fictici dus.'], altres: 0 }])
    expect(r.avaluats).toBe(2)
    expect(evidenciesScenaris(r).map((e) => e.id)).toEqual(['escenaris', 'rubrica'])
  })
  it('si el enlace tiene escenarios en el trimestre, gana el enlace; si no, lo importado con el trimestre e informe del enlace', () => {
    const out = combinarTrimestres(enllac, [importada(1), importada(2)], nomT, exp.trimestres)
    expect(out.map((r) => [r.trimestre.id, r.importat ?? false])).toEqual([['t1', true], ['t2', false]])
    expect(out[0].informe?.texteCompartit).toBe('Comentari fictici.')
    expect(out[1].escenaris.map((e) => e.nom)).toEqual(['Marie Curie'])
  })
  it('sin enlace: trimestres propios; la lectura del enlace no cambia ni borra lo importado', () => {
    const guardades = [importada(1), importada(3)]
    const copia = structuredClone(guardades)
    expect(combinarTrimestres([], guardades, nomT).map((r) => [r.trimestre.id, r.trimestre.nom])).toEqual([['word-1', 'T1'], ['word-3', 'T3']])
    // Una nueva lectura del enlace (con el T1 ya evaluado en Scenaris) solo cambia qué se muestra.
    const exp2: ExportScenaris = { ...exp, participacions: [...exp.participacions, { alumneId: 's1', trimestreId: 't1', torn: 1, escenariId: 'e1', estat: 'avaluat', notes: { i1: 2 } }] }
    const out = combinarTrimestres(exp2.trimestres.map((t) => resumTrimestre(exp2, 's1', t.id)!), guardades, nomT, exp2.trimestres)
    expect(out.map((r) => [r.trimestre.numero, r.importat ?? false])).toEqual([[1, false], [2, false], [3, true]])
    expect(guardades).toEqual(copia)
    expect(trimestresAmbImportats(exp.trimestres, guardades, nomT).map((t) => t.id)).toEqual(['t1', 't2', 'word-3'])
  })
  it('se sincroniza en su propia tabla, que el enlace no toca', () => {
    expect(fontSync).toMatch(/'rubriquesScenaris'/)
    expect(fontDb).toMatch(/rubriquesScenaris: 'id'/)
    expect(fontEnllac).not.toMatch(/guardarRubriques|borrarRubrica/)
  })
})

describe('curso escolar en el id (decisión 0037)', () => {
  it('el T1 del curso que viene no pisa el de este', () => {
    expect(idRubrica('c27', 'a1', 1)).not.toBe(idRubrica('c26', 'a1', 1))
    const dos = [importada(1), { ...importada(1), id: idRubrica('c27', 'a1', 1), cursoId: 'c27' }]
    expect(rubriquesDelCurs(dos, 'c26').map((r) => r.id)).toEqual(['c26:a1:1'])
    expect(rubriquesDelCurs(dos, 'c27').map((r) => r.id)).toEqual(['c27:a1:1'])
  })
  it('migra las filas antiguas al curso del alumno, de forma determinista; sin nada que migrar, null', () => {
    const vella = (t: 1 | 2 | 3, importat = '2026-12-04T09:00:00Z'): RubricaImportada => {
      const { cursoId: _, ...r } = importada(t)
      return { ...r, id: `a1:${t}`, importat }
    }
    const m = migrarRubriques([vella(1), vella(2), importada(3)], (r) => cursoDeRubrica(r, [{ id: 'c26', anyo: '2026-27' }, { id: 'c27', anyo: '2027-28' }], [{ id: 'a1', cursoId: 'c27' }], 'c27'))!
    expect(m.map((r) => [r.id, r.cursoId]).sort()).toEqual([['c26:a1:1', 'c26'], ['c26:a1:2', 'c26'], ['c26:a1:3', 'c26']])
    expect(migrarRubriques(m, () => 'x')).toBeNull()
    // Sin curso de ese año: el del alumno.
    expect(cursoDeRubrica({ importat: '2024-10-01T00:00:00Z', alumnoId: 'a1' }, [{ id: 'c26', anyo: '2026-27' }], [{ id: 'a1', cursoId: 'c26' }], 'x')).toBe('c26')
    // Si un aparato ya la migró y otro trae la vieja, se queda una sola fila (la más reciente).
    const dup = migrarRubriques([importada(1), vella(1, '2026-12-05T09:00:00Z')], () => 'c26')!
    expect(dup).toHaveLength(1)
    expect(dup[0].importat).toBe('2026-12-05T09:00:00Z')
  })
})

describe('guardado cifrado', () => {
  it('ida y vuelta con la llave de datos (contexto tabla:id) y el mismo resumen después', async () => {
    const dek = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    const r = importada(1)
    const xifrat = await cifrar(dek, `rubriquesScenaris:${r.id}`, r)
    expect(new TextDecoder().decode(xifrat.c)).not.toContain('Gutenberg')
    const llegida = await descifrar<RubricaImportada>(dek, `rubriquesScenaris:${r.id}`, xifrat)
    expect(llegida).toEqual(r)
    await expect(descifrar(dek, `rubriquesScenaris:a2:1`, xifrat)).rejects.toThrow()
    const tr = { id: 'word-1', numero: 1 as const, nom: 'T1', mode: 'rubrica' as const, barrat: true }
    expect(resumImportat(llegida, tr)).toEqual(resumImportat(r, tr))
  })
})
