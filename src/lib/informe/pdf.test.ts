import { PDFDocument, StandardFonts } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { MAPA } from './mapa'
import { clauCaixa, clauNivell, clauQualitativa, totsElsCamps } from './model'
import { comprovarPlantilla, escriureEnCaixa, generarInforme, netejar, nomFitxer } from './pdf'
import type { ValorsAlumne } from './tipus'

// Plantilla ficticia con la misma geometría (la del centro no está en el repositorio).
async function plantillaFicticia(pagines = 12) {
  const doc = await PDFDocument.create()
  doc.setTitle('Nòm d’ua persona reau')
  doc.setAuthor('Autora')
  const f = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < pagines; i++) doc.addPage([MAPA.amplada, MAPA.alcada]).drawText(`Pagina ${i + 1}`, { x: 30, y: 560, size: 12, font: f })
  return doc.save()
}
const JPEG = Uint8Array.from(atob('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAALAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC7RRRXach//9k='), (c) => c.charCodeAt(0))

function valorsComplets(mode: 'escala' | 'qualitatiu'): ValorsAlumne {
  const v: ValorsAlumne = {}
  totsElsCamps(mode).forEach((c, i) => { v[c.clau] = { v: c.tipus === 'nivell' ? ((i % 4) as 0) : 'Participe damb ganes e escote as companhs. Aguest trimèstre a progressat.', t: 1, de: 'tutor' } })
  return v
}

describe('PDF del informe', () => {
  it('comprueba la plantilla: 12 páginas del tamaño del mapa', async () => {
    expect(await comprovarPlantilla(await plantillaFicticia())).toBe(true)
    expect(await comprovarPlantilla(await plantillaFicticia(11))).toBe(false)
    expect(await comprovarPlantilla(new Uint8Array([1, 2, 3]))).toBe(false)
  })

  it('genera un informe completo (escala) con las mismas páginas y tamaños, sin los metadatos de la plantilla', async () => {
    const plantilla = await plantillaFicticia()
    const pdf = await generarInforme({ plantilla, nom: 'Aina Pujòl Ficticia', mode: 'escala', valors: valorsComplets('escala'), portada: { tipus: 'foto', jpeg: JPEG } })
    const doc = await PDFDocument.load(pdf)
    expect(doc.getPageCount()).toBe(12)
    for (const p of doc.getPages()) {
      expect(p.getWidth()).toBeCloseTo(MAPA.amplada, 1)
      expect(p.getHeight()).toBeCloseTo(MAPA.alcada, 1)
    }
    expect(doc.getTitle()).toBe('Informe trimestrau · Aina Pujòl Ficticia')
    expect(doc.getAuthor()).toBe('')
    expect(pdf.length).toBeGreaterThan(plantilla.length)
  })

  it('modo cualitativo y portada neutra', async () => {
    const pdf = await generarInforme({ plantilla: await plantillaFicticia(), nom: 'Biel Ficticio', mode: 'qualitatiu', valors: valorsComplets('qualitatiu'), portada: { tipus: 'neutra' } })
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(12)
  })

  it('un informe vacío solo añade el nombre; más valores, más contenido', async () => {
    const plantilla = await plantillaFicticia()
    const buit = await generarInforme({ plantilla, nom: 'C', mode: 'escala', valors: {}, portada: { tipus: 'neutra' } })
    const un = await generarInforme({ plantilla, nom: 'C', mode: 'escala', valors: { [clauNivell('unMadeish.2', 'mestres', null)]: { v: 3, t: 1, de: 't' }, [clauCaixa('p4.milhora.mestres')]: { v: 'Organizar eth trabalh.', t: 1, de: 't' }, [clauQualitativa('escotar', 'mestres', 'aranes')]: { v: 'no s’escriu en escala', t: 1, de: 't' } }, portada: { tipus: 'neutra' } })
    expect(un.length).toBeGreaterThan(buit.length)
  })

  it('los textos caben en la caja (se reducen y, si hace falta, se cortan con «…»)', async () => {
    const doc = await PDFDocument.create()
    const p = doc.addPage([MAPA.amplada, MAPA.alcada])
    const f = await doc.embedFont(StandardFonts.Helvetica)
    expect(escriureEnCaixa(p, 'Cort.', f, [60, 100, 700, 116.5])).toEqual({ mida: 9, tallat: false })
    const llarg = escriureEnCaixa(p, 'Tèxte longàs '.repeat(40), f, [60, 100, 700, 116.5])
    expect(llarg.mida).toBeLessThan(9)
    expect(escriureEnCaixa(p, 'paraula '.repeat(600), f, [60, 100, 700, 116.5]).tallat).toBe(true)
    expect(netejar('Hèt 😀 «òc»', f)).toBe('Hèt  «òc»')
  })

  it('nombre de archivo sin caracteres problemáticos', () => {
    expect(nomFitxer('Aina / Pujòl: Ficticia', 1)).toBe('Informe 1T - Aina Pujòl Ficticia.pdf')
  })
})
