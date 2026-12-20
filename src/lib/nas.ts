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

export async function copiarPdf(raiz: FileSystemDirectoryHandle, destino: CarpetaNas, acta: ActaFirmada, signal: AbortSignal) {
  const datos = deBase64(acta.pdf)
  if (!datos.length || await huella(datos) !== acta.huella) throw new Error('PDF')
  const carpeta = await raiz.getDirectoryHandle(destino)
  const fecha = new Date(acta.fecha).toISOString().slice(0, 10)
  const nombre = fecha + '-v' + Number(acta.version) + '-' + acta.huella.slice(0, 24) + '.pdf'
  signal.throwIfAborted()
  const archivo = await carpeta.getFileHandle(nombre, { create: true })
  const comprobar = async (pdf: File) => {
    if (pdf.size !== datos.length || await huella(new Uint8Array(await pdf.arrayBuffer())) !== acta.huella) {
      throw new Error('PDF')
    }
  }
  const previo = await archivo.getFile()
  if (previo.size) return comprobar(previo)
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
  await comprobar(await archivo.getFile())
}
