// PDF del informe trimestral (decisión 0034): marcas «X», textos, nombre y foto sobre la plantilla original del
// centro, conservando su diseño y sus 12 páginas. Se genera en el aparelh con pdf-lib.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { MAPA } from './mapa'
import { clauCaixa, clauNivell, clauQualitativa } from './model'
import type { BlocMapa, Grop, MapaPlantilla, Materia, ModeInforme, ValorsAlumne } from './tipus'

const TINTA = rgb(0.11, 0.11, 0.13)
const MARRO = rgb(0.4039, 0.2706, 0.2471)
const CREMA = rgb(0.93, 0.89, 0.87)

export interface DadesPdf {
  plantilla: Uint8Array
  nom: string
  mode: ModeInforme
  valors: ValorsAlumne
  /** JPEG ya recortado a la proporción del marco, o portada neutra. */
  portada: { tipus: 'foto'; jpeg: Uint8Array } | { tipus: 'neutra' }
}

export class PlantillaInformeError extends Error {}

/** ¿Es una plantilla compatible con el mapa? (12 páginas apaisadas del mismo tamaño). */
export async function comprovarPlantilla(bytes: Uint8Array, mapa: MapaPlantilla = MAPA): Promise<boolean> {
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false })
    return doc.getPageCount() === mapa.pagines && doc.getPages().every((p) => {
      const m = p.getMediaBox()
      return Math.abs(m.width - mapa.amplada) < 2 && Math.abs(m.height - mapa.alcada) < 2
    })
  } catch {
    return false
  }
}

/** Quita lo que la fuente estándar (WinAnsi) no puede escribir. */
export function netejar(text: string, font: PDFFont) {
  let out = ''
  for (const ch of text.normalize('NFC').replace(/[\t\r]/g, ' ')) {
    if (ch === '\n') { out += ch; continue }
    try { font.encodeText(ch); out += ch } catch { out += ch === '’' ? "'" : '' }
  }
  return out
}

function linies(text: string, font: PDFFont, mida: number, ample: number) {
  const out: string[] = []
  for (const paragraf of text.split('\n')) {
    let linia = ''
    for (const paraula of paragraf.trim().split(/\s+/)) {
      const prova = linia ? `${linia} ${paraula}` : paraula
      if (linia && font.widthOfTextAtSize(prova, mida) > ample) { out.push(linia); linia = paraula } else linia = prova
    }
    out.push(linia)
  }
  return out
}

/** Escribe un texto que quepa en la caja (de `max` a `min` puntos; si aún no cabe, se corta con «…»). */
export function escriureEnCaixa(pagina: PDFPage, text: string, font: PDFFont, [x0, y0, x1, y1]: [number, number, number, number], max = 9, min = 4.5) {
  const net = netejar(text, font).trim()
  if (!net) return { mida: 0, tallat: false }
  const ample = x1 - x0 - 4
  const alt = y1 - y0 - 2
  for (let mida = max; mida >= min; mida -= 0.25) {
    const ls = linies(net, font, mida, ample)
    const inter = mida * 1.12
    if (ls.length * inter <= alt + 0.5 && ls.every((l) => font.widthOfTextAtSize(l, mida) <= ample)) {
      const total = ls.length * inter
      const dalt = y1 - 1 - Math.max(0, (alt - total) / 2)
      ls.forEach((l, i) => pagina.drawText(l, { x: x0 + 2, y: dalt - mida * 0.92 - i * inter, size: mida, font, color: TINTA }))
      return { mida, tallat: false }
    }
  }
  // No cabe ni a la medida mínima: se escribe lo que cabe y se acaba con «…».
  const inter = min * 1.12
  const max_ = Math.max(1, Math.floor(alt / inter))
  const ls = linies(net, font, min, ample).slice(0, max_)
  let ultima = ls[ls.length - 1]
  while (ultima && font.widthOfTextAtSize(`${ultima}…`, min) > ample) ultima = ultima.slice(0, -1)
  ls[ls.length - 1] = `${ultima}…`
  ls.forEach((l, i) => pagina.drawText(l, { x: x0 + 2, y: y1 - 1 - min * 0.92 - i * inter, size: min, font, color: TINTA }))
  return { mida: min, tallat: true }
}

/** Celda (x0, y0, x1, y1) de un nivel. */
export function celda(bloc: BlocMapa, grop: Grop, materia: Materia | null, indicadorId: string, nivell: number): [number, number, number, number] {
  const xs = bloc.grops[grop]
  const ind = bloc.indicadors.find((i) => i.id === indicadorId)
  const fila = ind?.files[grop]
  if (!xs || !fila) throw new Error(`sense celda ${indicadorId} ${grop}`)
  const k = materia ? bloc.materies.indexOf(materia) : 0
  if (k < 0) throw new Error(`materia ${materia}`)
  const i = k * 4 + nivell
  return [xs[i], fila[0], xs[i + 1], fila[1]]
}

/** Zona del texto cualitativo de un bloque: las 4 columnas de la materia en todas las filas del bloque. */
export function zonaQualitativa(bloc: BlocMapa, grop: Grop, materia: Materia | null): [number, number, number, number] {
  const xs = bloc.grops[grop]!
  const k = materia ? bloc.materies.indexOf(materia) : 0
  const files = bloc.indicadors.map((i) => i.files[grop]).filter((f) => f !== undefined)
  return [xs[k * 4], Math.min(...files.map((f) => f[0])), xs[k * 4 + 4], Math.max(...files.map((f) => f[1]))]
}

function marcar(pagina: PDFPage, [x0, y0, x1, y1]: [number, number, number, number], font: PDFFont) {
  const mida = Math.min(12, (y1 - y0) * 0.7, (x1 - x0) * 0.85)
  const ample = font.widthOfTextAtSize('X', mida)
  const alt = font.heightAtSize(mida, { descender: false })
  pagina.drawText('X', { x: (x0 + x1) / 2 - ample / 2, y: (y0 + y1) / 2 - alt / 2, size: mida, font, color: TINTA })
}

function portadaNeutra(pagina: PDFPage, [x0, y0, x1, y1]: [number, number, number, number]) {
  pagina.drawRectangle({ x: x0, y: y0, width: x1 - x0, height: y1 - y0, color: CREMA })
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  pagina.drawCircle({ x: cx, y: cy + 40, size: 95, color: MARRO, opacity: 0.18 })
  pagina.drawCircle({ x: cx - 70, y: cy - 90, size: 55, color: MARRO, opacity: 0.12 })
  pagina.drawCircle({ x: cx + 90, y: cy - 140, size: 35, color: MARRO, opacity: 0.22 })
}

/** Genera el PDF de un alumno. */
export async function generarInforme(d: DadesPdf, mapa: MapaPlantilla = MAPA): Promise<Uint8Array> {
  const doc = await PDFDocument.load(d.plantilla, { updateMetadata: false })
  if (doc.getPageCount() !== mapa.pagines) throw new PlantillaInformeError('pagines')
  // Los metadatos de la plantilla (título, autor…) no pasan al informe.
  doc.setTitle(`Informe trimestrau · ${d.nom}`)
  doc.setAuthor('')
  doc.setSubject('')
  doc.setKeywords([])
  doc.setCreator('TUTOR-ia')
  doc.setProducer('TUTOR-ia (pdf-lib)')
  const negreta = await doc.embedFont(StandardFonts.HelveticaBold)
  const normal = await doc.embedFont(StandardFonts.Helvetica)
  const pagines = doc.getPages()

  // Portada: foto (ya recortada) o portada neutra, y nombre.
  const p1 = pagines[0]
  const [fx0, fy0, fx1, fy1] = mapa.portada.foto
  if (d.portada.tipus === 'foto') {
    const img = await doc.embedJpg(d.portada.jpeg)
    p1.drawImage(img, { x: fx0, y: fy0, width: fx1 - fx0, height: fy1 - fy0 })
  } else {
    portadaNeutra(p1, mapa.portada.foto)
  }
  const [nx, ny, nmax] = mapa.portada.nom
  const nom = netejar(d.nom, negreta)
  let mida = mapa.portada.midaNom
  while (mida > 5 && negreta.widthOfTextAtSize(nom, mida) > nmax - nx) mida -= 0.25
  p1.drawText(nom, { x: nx, y: ny, size: mida, font: negreta, color: MARRO })

  for (const bloc of mapa.blocs) {
    const pagina = pagines[bloc.pagina - 1]
    for (const grop of Object.keys(bloc.grops) as Grop[]) {
      for (const materia of bloc.materies.length ? bloc.materies : [null]) {
        if (d.mode === 'qualitatiu') {
          const text = d.valors[clauQualitativa(bloc.id, grop, materia)]?.v
          if (typeof text !== 'string' || !text.trim()) continue
          const [x0, y0, x1, y1] = zonaQualitativa(bloc, grop, materia)
          pagina.drawRectangle({ x: x0 + 0.8, y: y0 + 0.8, width: x1 - x0 - 1.6, height: y1 - y0 - 1.6, color: rgb(1, 1, 1) })
          escriureEnCaixa(pagina, text, normal, [x0 + 1, y0 + 1, x1 - 1, y1 - 1], 8, 4)
          continue
        }
        for (const ind of bloc.indicadors) {
          const fila = ind.files[grop]
          if (!fila || fila[2]) continue
          const v = d.valors[clauNivell(ind.id, grop, materia)]?.v
          if (typeof v !== 'number') continue
          marcar(pagina, celda(bloc, grop, materia, ind.id, v), negreta)
        }
      }
    }
  }
  for (const caixa of mapa.caixes) {
    const text = d.valors[clauCaixa(caixa.id)]?.v
    if (typeof text === 'string' && text.trim()) escriureEnCaixa(pagines[caixa.pagina - 1], text, normal, caixa.caixa, 9, 4.5)
  }
  return doc.save()
}

/** Nombre de archivo sin caracteres problemáticos. */
export const nomFitxer = (nom: string, trimestre: number) =>
  `Informe ${trimestre}T - ${nom}`.normalize('NFC').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim() + '.pdf'
