// Ahèrs › Pretzhet: cálculos de presupuestos y facturas (decisión 0043). Todo en céntimos para no arrastrar decimales.
import { esDocumentoVenta, esEmisor, totalPasos, type ClienteDocumento, type DatosEmisor, type DocumentoVenta, type FilaFacturacion, type ImagenDocumento, type LineaDocumento, type MarcaEmisor, type Quehacer, type TipoDocumento } from '../data/types'

const cent = (n: number) => Math.round(n * 100)

export interface LineaCalculada extends LineaDocumento {
  /** Precio por unidad sin IVA (€, sin redondear). */
  precioSinIva: number
  /** Importe de la línea sin IVA (€, redondeado a céntimos). */
  importe: number
}
export interface Totales {
  lineas: LineaCalculada[]
  base: number
  cuotaIva: number
  cuotaIrpf: number
  total: number
}

/**
 * Base, IVA, IRPF y total. Con `preciosConIva`, lo que se cobra (cantidad × precio) es el total con IVA
 * y la base sale de él; si no, el IVA se suma a la base. La retención de IRPF se resta de la base.
 */
export function calcularTotales(doc: Pick<DocumentoVenta, 'lineas' | 'iva' | 'irpf' | 'preciosConIva'>): Totales {
  const factor = 1 + (doc.iva || 0) / 100
  const lineas = doc.lineas.map((l) => {
    const precioSinIva = doc.preciosConIva ? l.precio / factor : l.precio
    return { ...l, precioSinIva, importe: cent(l.cantidad * precioSinIva) / 100 }
  })
  let base: number, cuotaIva: number
  if (doc.preciosConIva) {
    const conIva = doc.lineas.reduce((s, l) => s + cent(l.cantidad * l.precio), 0)
    base = Math.round(conIva / factor)
    cuotaIva = conIva - base
  } else {
    base = lineas.reduce((s, l) => s + cent(l.importe), 0)
    cuotaIva = Math.round((base * (doc.iva || 0)) / 100)
  }
  const cuotaIrpf = Math.round((base * (doc.irpf || 0)) / 100)
  return { lineas, base: base / 100, cuotaIva: cuotaIva / 100, cuotaIrpf: cuotaIrpf / 100, total: (base + cuotaIva - cuotaIrpf) / 100 }
}

const PREFIJO: Record<TipoDocumento, string> = { presupuesto: 'P', factura: 'F' }

/** Siguiente número de la serie del tipo y del año de `fecha`: «F2026-001», «F2026-002»… */
export function siguienteNumero(docs: DocumentoVenta[], tipo: TipoDocumento, fecha: string) {
  const serie = `${PREFIJO[tipo]}${fecha.slice(0, 4)}-`
  const usados = docs
    .filter((d) => d.tipo === tipo && d.numero.startsWith(serie))
    .map((d) => Number(d.numero.slice(serie.length)))
    .filter(Number.isFinite)
  return `${serie}${String(Math.max(0, ...usados) + 1).padStart(3, '0')}`
}

/** ¿Hay otro documento del mismo tipo con ese número? (las facturas no pueden repetirlo). */
export const numeroRepetido = (docs: DocumentoVenta[], doc: DocumentoVenta) =>
  docs.some((d) => d.id !== doc.id && d.tipo === doc.tipo && d.numero.trim() === doc.numero.trim())

export const documentosDe = (filas: FilaFacturacion[]) => filas.filter(esDocumentoVenta)
export const imagenesDe = (filas: FilaFacturacion[], documentoId: string) =>
  filas.filter((f): f is ImagenDocumento => f.tipo === 'imagen' && f.documentoId === documentoId).sort((a, b) => a.orden - b.orden)
export const emisorDe = (filas: FilaFacturacion[]) => filas.find(esEmisor)

/** Últimos datos usados con cada cliente (por nombre), para no tener que escribirlos otra vez. */
export function clientesConocidos(docs: DocumentoVenta[]): ClienteDocumento[] {
  const porNombre = new Map<string, ClienteDocumento>()
  for (const d of [...docs].sort((a, b) => a.creado.localeCompare(b.creado))) {
    const nombre = d.cliente.nombre.trim()
    if (nombre) porNombre.set(nombre.toLocaleLowerCase(), { ...porNombre.get(nombre.toLocaleLowerCase()), ...d.cliente, nombre })
  }
  return [...porNombre.values()].sort((a, b) => a.nombre.localeCompare(b.nombre))
}

const hoyLocal = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const masDias = (fecha: string, dias: number) => {
  const d = new Date(`${fecha}T12:00`)
  d.setDate(d.getDate() + dias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Documento nuevo, vacío o a partir de un encargo de Pretzhet (sus cosas con precio, o el título y el precio). */
export function documentoNuevo(tipo: TipoDocumento, filas: FilaFacturacion[], q?: Quehacer, fecha = hoyLocal(), lengua: 'oc' | 'es' = 'es'): DocumentoVenta {
  const docs = documentosDe(filas)
  const emisor = emisorDe(filas)
  const conPrecio = q?.pasos?.filter((p) => p.precio !== undefined) ?? []
  const usarPasos = q && conPrecio.length > 0 && !q.precioFijo && totalPasos(q.pasos) !== undefined
  const lineas: LineaDocumento[] = usarPasos
    ? conPrecio.map((p) => ({ id: crypto.randomUUID(), concepto: p.texto, cantidad: p.cantidad ?? 1, precio: p.precio! }))
    : q ? [{ id: crypto.randomUUID(), concepto: q.titulo, cantidad: 1, precio: q.precio ?? 0 }] : []
  const marcaId = marcaParaCliente(docs, emisor, q?.cliente)
  const conocido = q?.cliente && clientesConocidos(docs).find((c) => c.nombre.toLocaleLowerCase() === q.cliente!.trim().toLocaleLowerCase())
  return {
    id: crypto.randomUUID(),
    tipo,
    numero: siguienteNumero(docs, tipo, fecha),
    fecha,
    cliente: conocido || { nombre: q?.cliente?.trim() ?? '' },
    lineas: lineas.length ? lineas : [{ id: crypto.randomUUID(), concepto: '', cantidad: 1, precio: 0 }],
    iva: emisor?.iva ?? 21,
    ...(emisor?.irpf && { irpf: emisor.irpf }),
    preciosConIva: emisor?.preciosConIva ?? false,
    lengua: emisor?.lengua ?? lengua,
    ...(marcaId && { marcaId }),
    ...(emisor?.diasPago && { diasPago: emisor.diasPago }),
    ...(q && { asunto: q.titulo }),
    ...(tipo === 'presupuesto' && { validoHasta: masDias(fecha, 30) }),
    ...(q && { quehacerId: q.id }),
    creado: new Date().toISOString(),
  }
}

/** Factura a partir de un presupuesto: mismas líneas y cliente, número y fecha nuevos. */
export function facturaDePresupuesto(p: DocumentoVenta, filas: FilaFacturacion[], fecha = hoyLocal()): DocumentoVenta {
  return {
    ...p,
    id: crypto.randomUUID(),
    tipo: 'factura',
    numero: siguienteNumero(documentosDe(filas), 'factura', fecha),
    fecha,
    validoHasta: undefined,
    presupuestoId: p.id,
    lineas: p.lineas.map((l) => ({ ...l, id: crypto.randomUUID() })),
    creado: new Date().toISOString(),
  }
}

export const emisorVacio = (lengua: 'oc' | 'es' = 'es'): DatosEmisor => ({ id: 'emisor', tipo: 'emisor', nombre: '', nif: '', direccion: '', iva: 21, preciosConIva: false, diasPago: 30, lengua })
export const emisorCompleto = (e?: DatosEmisor) => Boolean(e?.nombre.trim() && e.nif.trim() && e.direccion.trim())

/** Nombre del archivo: «Factura F2026-001 - Cliente.pdf». */
export const nombreArchivo = (doc: DocumentoVenta, etiqueta: string) =>
  `${etiqueta} ${doc.numero}${doc.cliente.nombre ? ` - ${doc.cliente.nombre}` : ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-')

/** Marca de un documento: la elegida o, si ya no existe, la primera. */
export const marcaDe = (emisor: DatosEmisor | undefined, doc: Pick<DocumentoVenta, 'marcaId'>): MarcaEmisor | undefined =>
  emisor?.marcas?.find((m) => m.id === doc.marcaId) ?? emisor?.marcas?.[0]

/** Para un documento nuevo: la marca del último documento de ese cliente; si no hay, la primera. */
export function marcaParaCliente(docs: DocumentoVenta[], emisor: DatosEmisor | undefined, cliente?: string) {
  const marcas = emisor?.marcas ?? []
  const nombre = cliente?.trim().toLocaleLowerCase()
  const previo = nombre && [...docs].sort((a, b) => b.creado.localeCompare(a.creado))
    .find((d) => d.cliente.nombre.trim().toLocaleLowerCase() === nombre && marcas.some((m) => m.id === d.marcaId))
  return previo ? previo.marcaId : marcas[0]?.id
}
