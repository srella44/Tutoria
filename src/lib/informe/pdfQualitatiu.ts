// PDF del informe cualitativo (decisión 0034): portada y secciones de texto, con los colores de la plantilla del
// centro, generado en el aparelh con pdf-lib. Portada: «INFORME», «<N> TRIMÈSTRE», Nòm, Cors, escuela, logo y foto.
// «COMA SÒ» va en una columna lateral de la primera página; «UN DESIR/PROPÒSIT…» al final, en grande.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { MAPA } from './mapa'
import { clauSeccio } from './model'
import { CREMA, MARRO, TINTA, linies, netejar, portadaNeutra } from './pdf'
import { titolTrimestre, type SeccioInforme } from './seccions'
import type { ValorsAlumne } from './tipus'

export interface DadesQualitatiu {
  nom: string
  curs: string
  escola: string
  trimestre: 1 | 2 | 3
  seccions: SeccioInforme[]
  valors: ValorsAlumne
  portada: { tipus: 'foto'; jpeg: Uint8Array } | { tipus: 'neutra' }
  /** Logo de la escuela (PNG), si se ha cargado en Cursos. */
  logo?: Uint8Array
}

const A = MAPA.amplada
const H = MAPA.alcada
const MARGE = 44
const BLANC = rgb(1, 1, 1)
const ROSAT = rgb(0.69, 0.55, 0.53)

const textDe = (d: DadesQualitatiu, s: SeccioInforme) => {
  const v = d.valors[clauSeccio(s.id)]?.v
  return typeof v === 'string' ? v.trim() : ''
}

function portada(doc: PDFDocument, d: DadesQualitatiu, f: { b: PDFFont; n: PDFFont }, foto: Awaited<ReturnType<PDFDocument['embedJpg']>> | null, logo: Awaited<ReturnType<PDFDocument['embedPng']>> | null) {
  const p = doc.addPage([A, H])
  p.drawRectangle({ x: 0, y: H * 0.34, width: A, height: H * 0.66, color: MARRO })
  p.drawText('INFORME', { x: 38, y: H - 118, size: 46, font: f.b, color: BLANC })
  p.drawText('EDUCACION PRIMÀRIA', { x: 38, y: H - 148, size: 16, font: f.b, color: BLANC })
  p.drawText(titolTrimestre(d.trimestre), { x: 38, y: H - 185, size: 16, font: f.b, color: BLANC })
  p.drawRectangle({ x: 38, y: H - 225, width: 86, height: 6, color: BLANC })
  const nom = netejar(d.nom, f.b)
  let mida = 11
  while (mida > 6 && f.b.widthOfTextAtSize(`Nòm: ${nom}`, mida) > 330) mida -= 0.25
  p.drawText(`Nòm: ${nom}`, { x: 38, y: 150, size: mida, font: f.b, color: TINTA })
  p.drawText(netejar(`Cors: ${d.curs}`, f.b), { x: 38, y: 128, size: 10, font: f.b, color: TINTA })
  if (logo) {
    const esc = Math.min(110 / logo.width, 45 / logo.height)
    p.drawImage(logo, { x: 50, y: 62, width: logo.width * esc, height: logo.height * esc })
  }
  p.drawText(netejar(d.escola, f.b), { x: 38, y: 38, size: 14, font: f.b, color: TINTA })
  const [x0, y0, x1, y1] = MAPA.portada.foto
  if (foto) p.drawImage(foto, { x: x0, y: y0, width: x1 - x0, height: y1 - y0 })
  else portadaNeutra(p, MAPA.portada.foto)
}

/** Escribe las secciones con saltos de página. Devuelve el número de páginas de contenido. */
function contingut(doc: PDFDocument, d: DadesQualitatiu, f: { b: PDFFont; n: PDFFont }) {
  const columna = d.seccions.find((s) => s.format === 'columna' && textDe(d, s))
  const destacat = d.seccions.filter((s) => s.format === 'destacat' && textDe(d, s))
  const cos = d.seccions.filter((s) => !s.format)
  let pagina: PDFPage
  let y = 0
  let x0 = MARGE
  let pagines = 0
  const nova = (ambColumna: boolean) => {
    pagina = doc.addPage([A, H])
    pagines++
    pagina.drawRectangle({ x: 0, y: H - 10, width: A, height: 10, color: MARRO })
    pagina.drawText(netejar(`${d.nom} · ${titolTrimestre(d.trimestre)}`, f.n), { x: MARGE, y: 18, size: 7, font: f.n, color: ROSAT })
    x0 = MARGE
    y = H - 42
    if (ambColumna && columna) {
      const ample = 200
      pagina.drawRectangle({ x: A - MARGE - ample, y: 34, width: ample, height: H - 34 - 30, color: CREMA })
      pagina.drawText(netejar(columna.titol, f.b), { x: A - MARGE - ample + 14, y: H - 62, size: 13, font: f.b, color: MARRO })
      let cy = H - 86
      for (const frase of textDe(d, columna).split('\n').map((x) => x.trim()).filter(Boolean)) {
        for (const l of linies(netejar(frase.toLocaleUpperCase('oc'), f.b), f.b, 9, ample - 28)) {
          if (cy < 44) break
          pagina.drawText(l, { x: A - MARGE - ample + 14, y: cy, size: 9, font: f.b, color: TINTA })
          cy -= 12
        }
        cy -= 6
      }
    }
  }
  nova(true)
  const ampleCos = () => A - MARGE - x0 - (pagines === 1 && columna ? 220 : 0)
  const cal = (alt: number) => { if (y - alt < 40) nova(false) }
  for (const s of cos) {
    const text = textDe(d, s)
    // Un título sin texto propio solo sale si alguna sección suya tiene texto.
    if (!s.text || !text) {
      const fills = cos.slice(cos.indexOf(s) + 1)
      const fi = fills.findIndex((x) => x.nivell <= s.nivell)
      if (!(fi < 0 ? fills : fills.slice(0, fi)).some((x) => textDe(d, x))) continue
    }
    if (s.nivell === 1) {
      cal(60)
      y -= 6
      pagina!.drawRectangle({ x: x0, y: y - 6, width: ampleCos(), height: 20, color: MARRO })
      pagina!.drawText(netejar(s.titol, f.b), { x: x0 + 8, y: y, size: 11, font: f.b, color: BLANC })
      y -= 26
    } else {
      cal(40)
      const mida = s.nivell === 2 ? 10 : 9
      pagina!.drawText(netejar(s.titol, f.b), { x: x0 + (s.nivell === 3 ? 10 : 0), y, size: mida, font: f.b, color: s.nivell === 2 ? MARRO : TINTA })
      y -= mida + 6
    }
    if (!text) continue
    const sang = s.nivell === 3 ? 10 : 0
    for (const l of linies(netejar(text, f.n), f.n, 9.5, ampleCos() - sang)) {
      cal(14)
      pagina!.drawText(l, { x: x0 + sang, y, size: 9.5, font: f.n, color: TINTA })
      y -= 13
    }
    y -= 8
  }
  for (const s of destacat) {
    const ls = linies(netejar(textDe(d, s).toLocaleUpperCase('oc'), f.b), f.b, 15, A - 2 * MARGE - 80)
    const alt = 46 + ls.length * 20
    cal(alt + 10)
    const ample = A - 2 * MARGE
    pagina!.drawRectangle({ x: MARGE, y: y - alt + 10, width: ample, height: alt, color: CREMA })
    pagina!.drawText(netejar(s.titol, f.b), { x: MARGE + 16, y: y - 10, size: 10, font: f.b, color: MARRO })
    ls.forEach((l, i) => pagina!.drawText(l, { x: MARGE + (ample - f.b.widthOfTextAtSize(l, 15)) / 2, y: y - 34 - i * 20, size: 15, font: f.b, color: MARRO }))
    y -= alt + 10
  }
  return pagines
}

export async function generarInformeQualitatiu(d: DadesQualitatiu): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.setTitle(`Informe trimestrau · ${d.nom}`)
  doc.setCreator('TUTOR-ia')
  doc.setProducer('TUTOR-ia (pdf-lib)')
  doc.setLanguage('oc')
  const f = { b: await doc.embedFont(StandardFonts.HelveticaBold), n: await doc.embedFont(StandardFonts.Helvetica) }
  const foto = d.portada.tipus === 'foto' ? await doc.embedJpg(d.portada.jpeg) : null
  const logo = d.logo ? await doc.embedPng(d.logo).catch(() => null) : null
  portada(doc, d, f, foto, logo)
  contingut(doc, d, f)
  return doc.save()
}
