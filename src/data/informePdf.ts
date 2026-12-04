// PDF del informe en el aparelh (decisión 0034): un alumno o toda la clase en un zip. pdf-lib y fflate se cargan
// solo al generar.
import type { SeccioInforme } from '../lib/informe/seccions'
import type { ValorsAlumne } from '../lib/informe/tipus'
import type { InformeTrimestral } from './types'

export const deDataUrl = (u: string) => Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), (c) => c.charCodeAt(0))

export interface EntradaPdf {
  nom: string
  valors: ValorsAlumne
  /** JPEG recortado (data URL), solo si la autorización de imagen lo permite. */
  foto?: string | null
}

export async function pdfAlumne(informe: InformeTrimestral, e: EntradaPdf, op: { plantilla: Uint8Array | null; curs: string; logo?: string; seccions: SeccioInforme[] }): Promise<Uint8Array> {
  const portada = e.foto ? { tipus: 'foto' as const, jpeg: deDataUrl(e.foto) } : { tipus: 'neutra' as const }
  if (informe.mode === 'qualitatiu') {
    const { generarInformeQualitatiu } = await import('../lib/informe/pdfQualitatiu')
    return generarInformeQualitatiu({
      nom: e.nom, curs: op.curs, escola: informe.escola ?? '', trimestre: informe.trimestre, seccions: op.seccions, valors: e.valors, portada,
      logo: op.logo?.startsWith('data:image/png') ? deDataUrl(op.logo) : undefined,
    })
  }
  const { generarInforme, PlantillaInformeError } = await import('../lib/informe/pdf')
  if (!op.plantilla) throw new PlantillaInformeError('plantilla')
  return generarInforme({ plantilla: op.plantilla, nom: e.nom, valors: e.valors, portada })
}

export async function zipInformes(fitxers: { nom: string; bytes: Uint8Array }[]): Promise<Uint8Array> {
  const { zipSync } = await import('fflate')
  const usats = new Set<string>()
  const entrades: Record<string, Uint8Array> = {}
  for (const f of fitxers) {
    let nom = f.nom
    for (let i = 2; usats.has(nom); i++) nom = f.nom.replace(/\.pdf$/, ` (${i}).pdf`)
    usats.add(nom)
    entrades[nom] = f.bytes
  }
  // Los PDF ya van comprimidos: se guardan tal cual.
  return zipSync(entrades, { level: 0 })
}

export function baishar(bytes: Uint8Array, nom: string, tipus: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: tipus }))
  const a = document.createElement('a')
  a.href = url
  a.download = nom
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Recorta una foto a la proporción del marco de la portada (centrada) y la deja en JPEG de tamaño contenido. */
export async function retallarFoto(fitxer: Blob, [x0, y0, x1, y1]: [number, number, number, number], alt = 1200): Promise<string> {
  const img = await createImageBitmap(fitxer)
  const ratio = (x1 - x0) / (y1 - y0)
  let sw = img.width
  let sh = img.width / ratio
  if (sh > img.height) { sh = img.height; sw = img.height * ratio }
  const h = Math.min(alt, Math.round(sh))
  const w = Math.round(h * ratio)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h)
  img.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}
