// @vitest-environment jsdom
// Lectura y segmentación de informes (decisión 0036). Los PDF y Word se GENERAN aquí con datos 100 % ficticios
// (nombres inventados, textos inventados), con la disposición en columnas de los informes de Canva.
import { strToU8, zipSync } from 'fflate'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { llegirDocx } from '../rubriquesWord'
import { docxActa } from './actaDocx'
import { prepararImportacio, type FitxerLlegit } from './importar'
import { paginesDePdf, type DocPdf } from './llegir'
import { cursDeRuta, segmentarDocx, segmentarPdf } from './segmentar'

type Text = [x: number, y: number, s: string, mida?: number]

async function pdf(pagines: Text[][]): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (const textos of pagines) {
    const p = doc.addPage([842, 595])
    for (const [x, y, s, mida = 10] of textos) p.drawText(s, { x, y, size: mida, font })
  }
  return doc.save()
}

async function llegirPdf(dades: Uint8Array) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const tasca = getDocument({ data: dades, verbosity: 0 })
  try { return await paginesDePdf((await tasca.promise) as unknown as DocPdf) } finally { await tasca.destroy() }
}

/** Informe cualitativo ficticio: dos columnas en la primera página y un ámbito en la segunda. */
const qualitatiu: Text[][] = [[
  [40, 560, 'INFORME 2AU TRIMESTRE', 16],
  [40, 535, 'Nòm: Lia Prova Inventada'],
  [40, 520, 'Cors: 2023-2024'],
  [40, 480, 'COMA SÒ', 14],
  [40, 460, 'Me shaute dessenhar.'],
  [40, 446, 'Sò curiosa.'],
  [430, 480, 'ADAPTACION/TORNADA', 14],
  [430, 460, 'Lia a tornat damb ganes e a hèt naui amics en grop.'],
  [430, 446, 'Era sua actitud ei positiva e participe ena classa.'],
], [
  [40, 560, 'AMBIT LINGÜISTIC', 14],
  [40, 530, 'SCENARIS', 12],
  [40, 512, 'A participat damb interès en scenari deth mercat inventat.'],
  [430, 530, 'MUSICA', 12],
  [430, 512, 'Cante damb seguretat e seguís eth ritme.'],
  [40, 300, 'UN DESIR/PROPÒSIT', 12],
  [40, 282, 'CONTINUA AXI!'],
]]

describe('segmentar PDF de Canva (ficticio)', () => {
  it('asigna cada columna a su título y saca nombre y curso', async () => {
    const seg = segmentarPdf(await llegirPdf(await pdf(qualitatiu)))
    expect(seg.noms).toEqual(['Lia Prova Inventada'])
    expect(seg.curs).toBe('2023-24')
    const per = Object.fromEntries(seg.blocs.map((b) => [b.seccio, b.text]))
    expect(per['coma-so']).toMatch(/dessenhar[\s\S]*curiosa/)
    expect(per['coma-so']).not.toMatch(/tornat/)
    expect(per.adaptacion).toMatch(/^Lia a tornat .* participe ena classa\.$/)
    expect(per.scenaris).toMatch(/mercat inventat/)
    expect(per.musica).toMatch(/ritme/)
    expect(per.desir).toBe('CONTINUA AXI!')
    expect(seg.blocs.find((b) => b.seccio === 'adaptacion')?.votz).toBeUndefined()
  })

  it('un título desconocido no rompe: su texto sigue al título anterior o va a «general»', async () => {
    const seg = segmentarPdf(await llegirPdf(await pdf([[
      [40, 540, 'COMPETENCIES TRANSVERSALS', 14],
      [40, 520, 'Trabalhe ben en equip e ajude as companhs.'],
    ]])))
    expect(seg.blocs).toEqual([expect.objectContaining({ seccio: 'general' })])
  })

  it('rúbrica: solo Satisfaccion/Milhora; la primera es del alumno y la segunda del maestro', async () => {
    const seg = segmentarPdf(await llegirPdf(await pdf([[
      [40, 560, 'MUSICA', 12], [300, 560, 'PLASTICA', 12],
      [40, 520, 'Indicador de plantilha que non ei tèxte.'],
      [40, 400, 'SATISFACCION:', 11], [40, 385, 'Sò content de cantar.'],
      [40, 300, 'MILHORA:', 11], [40, 285, 'Vau escotar mès.'],
      [430, 400, 'SATISFACCION:', 11], [430, 385, 'Participe damb entosiasme.'],
      [430, 300, 'MILHORA:', 11], [430, 285, 'A de cuedar eth material.'],
      [40, 100, 'Un aute indicador lunhèc dera caisha.'],
    ]])))
    expect(seg.blocs.map((b) => b.seccio).sort()).toEqual(['milhora', 'milhora', 'satisfaccion', 'satisfaccion'])
    expect(seg.blocs.every((b) => !/Indicador|indicador/.test(b.text))).toBe(true)
    expect(seg.blocs.find((b) => b.text.includes('cantar'))?.votz).toBe('alumne')
    expect(seg.blocs.find((b) => b.text.includes('entosiasme'))?.votz).toBe('mestre')
  })

  it('curso desde la carpeta de Drive', () => {
    expect(cursDeRuta(['Informes', '23_24', 'T2'])).toBe('2023-24')
  })
})

describe('Word: acta y secciones (ficticio)', () => {
  it('el acta que genera Tutoria se vuelve a leer como acta (tabla Alumne | Observacion)', async () => {
    const bytes = docxActa({
      trimestre: 2, curs: '2026-27', classa: '4au B', tutor: 'Tutora Inventada', data: '2027-03-10',
      grop: 'Eth grop a trabalhat ben e a melhorat era convivéncia en pati.',
      files: [{ nom: 'Pau Ficticí', obs: 'A progressat fòrça en lectura e participe mès.' }, { nom: 'Ona Inventada', obs: 'Cau reforçar era ortografia en casa.', acords: 'Revisar en un mes.' }],
    })
    const { paragrafs, taules } = await llegirDocx(bytes)
    const seg = segmentarDocx(paragrafs, taules)
    const alumnes = seg.blocs.filter((b) => b.seccio === 'acta-alumne')
    expect(alumnes.map((b) => b.nom)).toEqual(['Pau Ficticí', 'Ona Inventada'])
    expect(alumnes[1].text).toMatch(/ortografia/)
  })

  it('títulos en párrafos de Word → secciones', async () => {
    const p = (s: string) => `<w:p><w:r><w:t xml:space="preserve">${s}</w:t></w:r></w:p>`
    const xml = `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${[
      'COMUNICACION ORAU', 'S’exprèsse damb claretat e escote as auti.', 'ORTOGRAFIA', 'A de cuedar es accents enes paraules naues.',
    ].map(p).join('')}</w:body></w:document>`
    const { paragrafs, taules } = await llegirDocx(zipSync({ 'word/document.xml': strToU8(xml) }))
    const seg = segmentarDocx(paragrafs, taules)
    expect(seg.blocs.map((b) => b.seccio)).toEqual(['comunicacion-orau', 'ortografia'])
  })
})

describe('agrupar alumnado de otros años', () => {
  it('un documento = un alumno con nombre, curso y textos originales; el ejemplo va anonimizado', async () => {
    const seg = segmentarPdf(await llegirPdf(await pdf(qualitatiu)))
    const f: FitxerLlegit = { nom: '05 Lia Prova Inventada.pdf', carpetes: ['24_25'], seg }
    let n = 0
    const { passats, propostes } = prepararImportacio([f], { coneguts: [], existents: [], ara: 1, id: () => `id${++n}` })
    expect(passats).toHaveLength(1)
    const p = passats[0].passat
    expect(p.nom).toBe('Lia Prova Inventada')
    expect(p.curs).toBe('2023-24')
    expect(p.seccions.find((s) => s.seccio === 'adaptacion')?.text).toMatch(/^Lia a tornat/)
    const ex = propostes.find((x) => x.exemple.seccio === 'adaptacion')!.exemple
    expect(ex.text).toMatch(/^\[ALUMNE\] a tornat/)
    expect(ex.doc).toBe(p.id)
  })

  it('un acta da un alumno por fila (el párrafo del grupo no es de nadie)', async () => {
    const bytes = docxActa({ trimestre: 1, curs: '2025-26', classa: '3au A', tutor: 'X', data: '2025-12-15', grop: 'Grop tranquil e trabalhador ena classa de cada dia.', files: [
      { nom: 'Nil Prova', obs: 'Nil a de méter mès atencion en tèxtes longs.' }, { nom: 'Mar Inventada', obs: 'Trabalhe de forma autonòma e ordenada.' },
    ] })
    const { paragrafs, taules } = await llegirDocx(bytes)
    const { passats } = prepararImportacio([{ nom: 'Acta T1.docx', carpetes: [], seg: segmentarDocx(paragrafs, taules) }], { coneguts: [], existents: [], ara: 1 })
    expect(passats.map((x) => x.passat.nom).sort()).toEqual(['Mar Inventada', 'Nil Prova'])
    expect(passats.every((x) => x.passat.font === 'acta')).toBe(true)
  })
})
