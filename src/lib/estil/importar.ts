// De los documentos leídos a ejemplos anonimizados (decisión 0036). Lógica pura: la lectura (pdf.js, Word, zip) está en
// `llegir.ts`, que solo funciona en el navegador. Nada de esto sale del aparelh.
import { anonimitzarExemple, MARCA_ALUMNE, MARCA_NOM, nomsDeFitxer, vocabulariDe } from './anonimitzar'
import { perfilDeText, votzDeText } from './perfil'
import { retallar } from './recuperar'
import { cursDeRuta, trimestreDeText, type DocSegmentat } from './segmentar'
import { defSeccio, fontDeSeccio } from './seccions'
import { empremta } from './text'
import type { AlumnePassat, ExempleEstil, FontEstil } from './tipus'

export interface FitxerLlegit {
  nom: string
  carpetes: string[]
  seg: DocSegmentat | null
  /** sense-text: PDF de imágenes (sin texto); format: tipo no admitido; illegible: no se ha podido abrir. */
  error?: 'sense-text' | 'format' | 'illegible'
}

export interface Proposta { exemple: ExempleEstil; fitxer: number; dubtes: number }
/** Alumno de otro año (con nombre y texto original) de un fichero o de una fila de acta. */
export interface PropostaPassat { passat: AlumnePassat; fitxer: number }

export interface ResumImportacio {
  fitxers: number
  ambExemples: number
  senseText: number
  errors: number
  exemples: number
  perSeccio: Record<string, number>
  perFont: Record<FontEstil, number>
  perVotz: { alumne: number; mestre: number }
  noms: number
  dubtes: number
  salut: number
  dades: number
  repetits: number
  curts: number
}

export const MAX_EXEMPLE = 1500
const minim = (seccio: string) => (seccio === 'coma-so' || seccio === 'desir' ? 8 : 25)
/** Texto sin marcas ni signos: lo que queda de verdad. */
const util = (t: string) => t.replace(/\[[A-ZÀ-Ý ]+\]/g, '').replace(/[^\p{L}]+/gu, '').length

/** Nombre del alumno de un fichero: del nombre del fichero o de su carpeta (Google Drive: una carpeta por alumno). */
export function nomsDeRuta(nom: string, carpetes: string[]): string[] {
  return [nomsDeFitxer(nom), carpetes.length ? nomsDeFitxer(carpetes[carpetes.length - 1]) : null].filter((x): x is string => !!x)
}

export function prepararImportacio(fitxers: FitxerLlegit[], op: { coneguts: string[]; existents: Pick<ExempleEstil, 'text'>[]; ara: number; id?: () => string }):
  { propostes: Proposta[]; passats: PropostaPassat[]; resum: ResumImportacio } {
  const id = op.id ?? (() => crypto.randomUUID())
  const resum: ResumImportacio = {
    fitxers: fitxers.length, ambExemples: 0, senseText: 0, errors: 0, exemples: 0, perSeccio: {},
    perFont: { qualitatiu: 0, rubrica: 0, acta: 0, observacions: 0 }, perVotz: { alumne: 0, mestre: 0 },
    noms: 0, dubtes: 0, salut: 0, dades: 0, repetits: 0, curts: 0,
  }
  // Nombres de todo el lote (ficheros, carpetas, «Nòm:», filas de las actas) y vocabulario en minúscula del lote.
  const nomsLot = new Set<string>(op.coneguts.filter((x) => x.trim().length >= 3))
  for (const f of fitxers) {
    if (!f.seg) continue
    for (const n of [...(f.seg.blocs.some((b) => b.nom) ? [] : nomsDeRuta(f.nom, f.carpetes)), ...f.seg.noms]) nomsLot.add(n)
  }
  const vocabulari = vocabulariDe(fitxers.flatMap((f) => f.seg?.blocs.map((b) => b.text) ?? []))
  const vistes = new Set(op.existents.map((e) => empremta(e.text)))
  const propostes: Proposta[] = []
  const passats: PropostaPassat[] = []
  fitxers.forEach((f, i) => {
    if (f.error === 'sense-text') { resum.senseText++; return }
    if (f.error || !f.seg) { resum.errors++; return }
    const seg = f.seg
    const esActa = seg.blocs.some((b) => b.nom)
    const propisDoc = esActa ? [] : [...nomsDeRuta(f.nom, f.carpetes), ...seg.noms]
    const curs = seg.curs ?? cursDeRuta([...f.carpetes, f.nom])
    const trimestre = seg.trimestre ?? [...f.carpetes, f.nom].map(trimestreDeText).find(Boolean)
    const doc = id()
    // Alumnado de otros años: un registro por documento (o por fila de acta), con nombre y texto originales.
    const files = new Map<string, AlumnePassat>()
    const passatDe = (nom: string) => {
      let p = files.get(nom)
      if (!p) {
        p = { id: esActa ? id() : doc, nom, font: esActa ? 'acta' : 'qualitatiu', seccions: [], t: op.ara, ...(curs ? { curs } : {}), ...(trimestre ? { trimestre } : {}), ...(seg.classa ? { classa: seg.classa } : {}) }
        files.set(nom, p)
      }
      return p
    }
    const nomDoc = propisDoc[0] ?? f.nom.replace(/\.[a-z0-9]{2,4}$/i, '')
    let n = 0
    for (const b of seg.blocs) {
      const passat = b.nom ? passatDe(b.nom) : b.seccio === 'acta-grop' ? null : passatDe(nomDoc)
      if (passat) passat.seccions.push({ seccio: b.seccio, votz: defSeccio(b.seccio).votz ?? votzDeText(b.text, b.votz ?? 'mestre'), text: b.text })
      const propis = b.nom ? [b.nom] : propisDoc
      const altres = [...nomsLot].filter((x) => !propis.includes(x))
      const a = anonimitzarExemple(b.text, { propis, altres, vocabulari })
      resum.noms += a.noms; resum.dubtes += a.dubtes; resum.salut += a.salut; resum.dades += a.dades
      const text = retallar(a.text, MAX_EXEMPLE)
      if (util(text) < minim(b.seccio)) { resum.curts++; continue }
      const k = empremta(text)
      if (vistes.has(k)) { resum.repetits++; continue }
      vistes.add(k)
      const def = defSeccio(b.seccio)
      const votz = def.votz ?? votzDeText(text, b.votz ?? 'mestre')
      const exemple: ExempleEstil = {
        id: `est-${id()}`, seccio: b.seccio, text, font: fontDeSeccio(b.seccio), votz, origen: 'importat', perfil: perfilDeText(text),
        ...(curs ? { curs } : {}), ...(trimestre ? { trimestre } : {}), t: op.ara, doc: passat?.id ?? doc,
      }
      propostes.push({ exemple, fitxer: i, dubtes: a.dubtes })
      resum.perSeccio[b.seccio] = (resum.perSeccio[b.seccio] ?? 0) + 1
      resum.perFont[exemple.font]++
      resum.perVotz[votz]++
      n++
    }
    if (n) resum.ambExemples++
    for (const p of files.values()) {
      if (p.seccions.some((x) => x.seccio === 'satisfaccion' || x.seccio === 'milhora')) p.font = 'rubrica'
      else if (!esActa && p.seccions.every((x) => x.seccio === 'observacions')) p.font = 'observacions'
      passats.push({ passat: p, fitxer: i })
    }
  })
  resum.exemples = propostes.length
  return { propostes, passats, resum }
}

/** Trozos del texto para resaltar las marcas en la revisión. */
export function trossosMarcats(text: string): { t: string; marca?: 'alumne' | 'nom' | 'dada' }[] {
  return text.split(/(\[[A-ZÀ-ÝÒ ]+\])/).filter(Boolean).map((t) => (
    t === MARCA_ALUMNE ? { t, marca: 'alumne' } : t === MARCA_NOM ? { t, marca: 'nom' } : /^\[[A-ZÀ-ÝÒ ]+\]$/.test(t) ? { t, marca: 'dada' } : { t }
  ))
}
