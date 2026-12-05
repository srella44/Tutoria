// Lectura de los informes antiguos EN EL NAVEGADOR (decisión 0036): PDF con pdf.js (carga diferida: no engorda la app),
// Word con fflate + DOMParser y .zip con carpetas (como los baja Google Drive). Los ficheros no salen del aparelh.
import { llegirDocx } from '../rubriquesWord'
import type { FitxerLlegit } from './importar'
import { segmentarDocx, segmentarPdf, type PaginaText } from './segmentar'

export interface FitxerEntrada { nom: string; carpetes: string[]; dades: Uint8Array }

const admes = (ruta: string) => {
  const base = ruta.split('/').pop() ?? ''
  return /\.(pdf|docx)$/i.test(base) && !base.startsWith('~$') && !base.startsWith('.') && !ruta.split('/').includes('__MACOSX')
}

/** Ficheros de la selección: PDF y Word sueltos, de una carpeta o dentro de .zip (también zips dentro de zips). */
export async function fitxersDeSeleccio(seleccio: File[]): Promise<{ fitxers: FitxerEntrada[]; ignorats: number }> {
  const { unzipSync } = await import('fflate')
  const fitxers: FitxerEntrada[] = []
  let ignorats = 0
  const afegir = (ruta: string, dades: Uint8Array, prefix: string[]) => {
    const parts = ruta.split('/').filter(Boolean)
    const nom = parts.pop() ?? ruta
    if (/\.zip$/i.test(nom)) {
      const zip = unzipSync(dades)
      for (const [r, d] of Object.entries(zip).sort(([a], [b]) => a.localeCompare(b))) if (!r.endsWith('/')) afegir(r, d, [...prefix, ...parts, nom.replace(/\.zip$/i, '')])
    } else if (admes(ruta)) fitxers.push({ nom, carpetes: [...prefix, ...parts], dades })
    else ignorats++
  }
  for (const f of seleccio) {
    const ruta = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
    afegir(ruta, new Uint8Array(await f.arrayBuffer()), [])
  }
  return { fitxers, ignorats }
}

/** Lo mínimo de pdf.js que se usa (así las pruebas pueden pasar el pdf.js de Node). */
export interface DocPdf { numPages: number; getPage(n: number): Promise<{ getTextContent(): Promise<{ items: unknown[] }> }> }

/** Trozos de texto con posición de cada página. */
export async function paginesDePdf(doc: DocPdf): Promise<PaginaText[]> {
  const out: PaginaText[] = []
  for (let n = 1; n <= doc.numPages; n++) {
    const tc = await (await doc.getPage(n)).getTextContent()
    const items = (tc.items as { str?: string; transform?: number[]; width?: number }[])
      .filter((it) => typeof it.str === 'string' && it.str.trim() && it.transform)
      .map((it) => ({ x: it.transform![4], y: it.transform![5], w: it.width ?? 0, mida: Math.abs(it.transform![0]) || Math.abs(it.transform![3]) || 10, s: it.str! }))
    out.push({ items })
  }
  return out
}

let pdfjs: Promise<{ getDocument: (o: object) => { promise: Promise<DocPdf>; destroy(): Promise<void> } }> | null = null
/** pdf.js solo se descarga la primera vez que hace falta (chunk aparte, fuera de la precaché del service worker). */
function carregarPdfjs() {
  pdfjs ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]).then(([m, w]) => {
    // En producción `?url` da la URL del worker; el servidor de desarrollo da el módulo: entonces pdf.js lo usa en el
    // hilo principal (más lento, solo en desarrollo).
    if (typeof w.default === 'string') m.GlobalWorkerOptions.workerSrc = w.default
    else (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = w
    return m as unknown as Awaited<NonNullable<typeof pdfjs>>
  })
  return pdfjs
}

export async function llegirFitxer(f: FitxerEntrada): Promise<FitxerLlegit> {
  const base = { nom: f.nom, carpetes: f.carpetes }
  try {
    if (/\.docx$/i.test(f.nom)) {
      const { paragrafs, taules } = await llegirDocx(f.dades)
      return { ...base, seg: segmentarDocx(paragrafs, taules.map((t) => t.map((fila) => fila))) }
    }
    if (/\.pdf$/i.test(f.nom)) {
      const { getDocument } = await carregarPdfjs()
      // Se cierra la tarea de carga (en pdf.js 6 el documento no tiene destroy()).
      const tasca = getDocument({ data: f.dades.slice(), disableFontFace: true, useSystemFonts: false, verbosity: 0 })
      try {
        const pagines = await paginesDePdf(await tasca.promise)
        if (!pagines.some((p) => p.items.length)) return { ...base, seg: null, error: 'sense-text' }
        return { ...base, seg: segmentarPdf(pagines) }
      } finally { await tasca.destroy() }
    }
    return { ...base, seg: null, error: 'format' }
  } catch {
    return { ...base, seg: null, error: 'illegible' }
  }
}
