import { esClaustre, tiposAmassada, type ActaFirmada, type Registro } from '../data/types'
import { deBase64, huella } from './actas'

export const carpetasNas = ['Claustre', 'T’escoti', 'Familhes', 'Auti'] as const
export type CarpetaNas = (typeof carpetasNas)[number]

export function destinoNas(tipo: Registro['tipo']): CarpetaNas | undefined {
  if (esClaustre(tipo)) return 'Claustre'
  if (tipo === 'teEscoti') return 'T’escoti'
  if (tipo === 'reunionFamilia') return 'Familhes'
  if (tiposAmassada.some((t) => t === tipo)) return 'Auti'
}

export async function prepararNas(base: FileSystemDirectoryHandle) {
  const nombre = base.name.normalize('NFC').toLowerCase()
  if (!['escola', 'escòla', 'amassades'].includes(nombre)) return
  const raiz = nombre === 'amassades' ? base : await base.getDirectoryHandle('amassades', { create: true })
  for (const carpeta of carpetasNas) await raiz.getDirectoryHandle(carpeta, { create: true })
  return raiz
}

/** Conserva el título con los límites de Windows y del volumen compartido. */
export function basePdfNas(titulo: string, version: number) {
  const limpio = titulo.normalize('NFC').trim().replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|]/g, '-')
  let base = ''
  const encoder = new TextEncoder()
  for (const letra of limpio) {
    if (encoder.encode(base + letra).length > 180) break
    base += letra.charCodeAt(0) < 32 ? '-' : letra
  }
  base = base.replace(/[. ]+$/, '')
  if (!base) return ''
  if (/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(\.|$)/i.test(base)) base = '_' + base
  return version > 1 ? base + ' - v' + Number(version) : base
}

export async function copiarPdf(raiz: FileSystemDirectoryHandle, destino: CarpetaNas, acta: ActaFirmada, signal: AbortSignal, titulo = '') {
  const datos = deBase64(acta.pdf)
  if (!datos.length || await huella(datos) !== acta.huella) throw new Error('PDF')
  const carpeta = await raiz.getDirectoryHandle(destino)
  const fecha = new Date(acta.fecha).toISOString().slice(0, 10)
  const base = basePdfNas(titulo, acta.version)
  const anterior = fecha + '-v' + Number(acta.version) + '-' + acta.huella.slice(0, 24)
  const coincide = async (pdf: File) =>
    pdf.size === datos.length && await huella(new Uint8Array(await pdf.arrayBuffer())) === acta.huella
  let archivo: FileSystemFileHandle
  for (let n = 1; ; n++) {
    signal.throwIfAborted()
    const nombre = (base || anterior) + (n === 1 ? '' : ' (' + n + ')') + '.pdf'
    archivo = await carpeta.getFileHandle(nombre, { create: true })
    const previo = await archivo.getFile()
    if (!previo.size) break
    if (await coincide(previo)) return
    if (!base || n >= 1000) throw new Error('PDF')
  }
  signal.throwIfAborted()
  const salida = await archivo.createWritable()
  try {
    await salida.write(datos)
    signal.throwIfAborted()
    await salida.close()
  } catch (e) {
    await salida.abort().catch(() => {})
    throw e
  }
  if (!await coincide(await archivo.getFile())) throw new Error('PDF')
}
