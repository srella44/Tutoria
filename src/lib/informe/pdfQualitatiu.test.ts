import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { MAPA } from './mapa'
import { clauSeccio } from './model'
import { generarInformeQualitatiu } from './pdfQualitatiu'
import { SECCIONS_QUALITATIU, frasaAssistencia, textScenaris, titolTrimestre } from './seccions'
import type { ValorsAlumne } from './tipus'

const JPEG = Uint8Array.from(atob('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAALAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC7RRRXach//9k='), (c) => c.charCodeAt(0))
const valors = (paraules: number): ValorsAlumne => Object.fromEntries(SECCIONS_QUALITATIU.filter((s) => s.text).map((s) => [clauSeccio(s.id), {
  v: s.format === 'columna' ? 'Sò curiosa\nM’agrade liéger\nMe còste esperar' : 'Tèxte fictici de pròva. '.repeat(paraules), t: 1, de: 'tutor',
}]))

describe('PDF cualitativo', () => {
  it('portada + secciones; textos largos pasan a más páginas', async () => {
    const curt = await generarInformeQualitatiu({ nom: 'Aina Ficticia', curs: '2026-27', escola: 'Escòla', trimestre: 2, seccions: SECCIONS_QUALITATIU, valors: valors(10), portada: { tipus: 'foto', jpeg: JPEG } })
    const llarg = await generarInformeQualitatiu({ nom: 'Aina Ficticia', curs: '2026-27', escola: 'Escòla', trimestre: 2, seccions: SECCIONS_QUALITATIU, valors: valors(80), portada: { tipus: 'neutra' } })
    const a = await PDFDocument.load(curt)
    const b = await PDFDocument.load(llarg)
    expect(a.getPageCount()).toBeGreaterThanOrEqual(2)
    expect(b.getPageCount()).toBeGreaterThan(a.getPageCount())
    for (const p of b.getPages()) { expect(p.getWidth()).toBeCloseTo(MAPA.amplada, 1); expect(p.getHeight()).toBeCloseTo(MAPA.alcada, 1) }
  })
  it('sin textos solo sale la portada y una página', async () => {
    const pdf = await generarInformeQualitatiu({ nom: 'B', curs: '2026-27', escola: 'E', trimestre: 2, seccions: SECCIONS_QUALITATIU, valors: {}, portada: { tipus: 'neutra' } })
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(2)
  })
  it('ayudas: trimestre, asistencia y Scenaris', () => {
    expect(titolTrimestre(2)).toBe('2AU TRIMÈSTRE')
    expect(frasaAssistencia(3)).toBe('Era assisténcia ei regulara, a 3 faltes.')
    expect(frasaAssistencia(0)).toContain('cap falta')
    expect(textScenaris([{ nom: 'Era hèsta' }, { nom: 'Eth mercat' }, { nom: 'Era hèsta' }])).toBe('Aguest trimèstre auem trabalhat es scenaris Era hèsta e Eth mercat.')
    expect(textScenaris([])).toBe('')
  })
})
