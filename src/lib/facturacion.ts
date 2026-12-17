// Ahèrs › Pretzhet: cálculos de presupuestos y facturas (decisión 0043). Todo en céntimos para no arrastrar decimales.
import { esCliente, esDocumentoVenta, esEmisor, totalPasos, type ClienteDocumento, type ClienteRegistrado, type DatosEmisor, type DocumentoVenta, type FilaFacturacion, type ImagenDocumento, type LineaDocumento, type MarcaEmisor, type Quehacer, type TipoDocumento } from '../data/types'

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
    .filter((d) => !d.borrador && d.tipo === tipo && d.numero.startsWith(serie))
    .map((d) => Number(d.numero.slice(serie.length)))
    .filter(Number.isFinite)
  return `${serie}${String(Math.max(0, ...usados) + 1).padStart(3, '0')}`
}

/** ¿Hay otro documento del mismo tipo con ese número? (las facturas no pueden repetirlo). */
export const numeroRepetido = (docs: DocumentoVenta[], doc: DocumentoVenta) =>
  docs.some((d) => !d.borrador && d.id !== doc.id && d.tipo === doc.tipo && d.numero.trim() === doc.numero.trim())

/** Primera corrección necesaria. El editor y la emisión comparten las mismas reglas. */
export function faltaFactura(d: DocumentoVenta) {
  if (!d.fecha) return { campo: 'fecha' } as const
  if (!d.cliente.nombre.trim()) return { campo: 'cliente' } as const
  const lineas = d.lineas.filter((l) => l.concepto.trim() || l.precio !== 0)
  if (!lineas.length) return { campo: 'concepto', id: d.lineas[0]?.id } as const
  for (const l of lineas) {
    if (!l.concepto.trim()) return { campo: 'concepto', id: l.id } as const
    if (!Number.isFinite(l.cantidad) || l.cantidad <= 0) return { campo: 'cantidad', id: l.id } as const
    if (!Number.isFinite(l.precio)) return { campo: 'precio', id: l.id } as const
  }
  const { total } = calcularTotales(d)
  return Number.isFinite(total) && total > 0 ? null : { campo: 'total', id: lineas[0].id } as const
}

export const facturaCompleta = (d: DocumentoVenta) => faltaFactura(d) === null

export function comoBorrador(d: DocumentoVenta): DocumentoVenta {
  return { ...d, borrador: true, numero: '' }
}

export const documentosDe = (filas: FilaFacturacion[]) => filas.filter(esDocumentoVenta)
export const imagenesDe = (filas: FilaFacturacion[], documentoId: string) =>
  filas.filter((f): f is ImagenDocumento => f.tipo === 'imagen' && f.documentoId === documentoId).sort((a, b) => a.orden - b.orden)
export const emisorDe = (filas: FilaFacturacion[]) => filas.find(esEmisor)

const clave = (nombre: string) => nombre.trim().toLocaleLowerCase()

/** Clientes registrados, por nombre. */
export const clientesRegistrados = (filas: FilaFacturacion[]) =>
  filas.filter(esCliente).sort((a, b) => a.nombre.localeCompare(b.nombre))

/** Datos de un cliente registrado para copiarlos en un documento. */
export const datosParaDocumento = (c: ClienteRegistrado): ClienteDocumento =>
  ({ id: c.id, nombre: c.nombre, nif: c.nif, direccion: c.direccion, email: c.email })

/**
 * Clientes para elegir: los registrados y, de los que aún no lo están, los últimos datos usados en un documento
 * (los de antes del registro de clientes), para no tener que escribirlos otra vez.
 */
export function clientesConocidos(filas: FilaFacturacion[]): ClienteDocumento[] {
  const porNombre = new Map<string, ClienteDocumento>()
  for (const d of documentosDe(filas).sort((a, b) => a.creado.localeCompare(b.creado))) {
    const nombre = d.cliente.nombre.trim()
    if (nombre) porNombre.set(clave(nombre), { ...porNombre.get(clave(nombre)), ...d.cliente, id: undefined, nombre })
  }
  for (const c of clientesRegistrados(filas)) porNombre.set(clave(c.nombre), datosParaDocumento(c))
  return [...porNombre.values()].sort((a, b) => a.nombre.localeCompare(b.nombre))
}

/** El cliente registrado de un documento: por su id o, si no lo tiene, por el nombre. */
export const registradoDe = (filas: FilaFacturacion[], c: ClienteDocumento) => {
  const registrados = clientesRegistrados(filas)
  return registrados.find((r) => r.id === c.id) ?? (c.nombre.trim() ? registrados.find((r) => clave(r.nombre) === clave(c.nombre)) : undefined)
}

/**
 * Al guardar un documento, su cliente queda registrado: si es nuevo se crea y, si ya estaba, se completan sus datos
 * con los del documento. Devuelve la fila que hay que guardar (o nada si no cambia) y el cliente con su id.
 */
export function registrarCliente(filas: FilaFacturacion[], c: ClienteDocumento): { fila?: ClienteRegistrado; cliente: ClienteDocumento } {
  const nombre = c.nombre.trim()
  if (!nombre) return { cliente: c }
  const previo = registradoDe(filas, c)
  const datos = { nombre, nif: c.nif || previo?.nif, direccion: c.direccion || previo?.direccion, email: c.email || previo?.email }
  const fila: ClienteRegistrado = { ...previo, id: previo?.id ?? crypto.randomUUID(), tipo: 'cliente', ...datos }
  const igual = previo && (['nombre', 'nif', 'direccion', 'email'] as const).every((k) => (previo[k] ?? '') === (fila[k] ?? ''))
  return { fila: igual ? undefined : fila, cliente: { ...c, id: fila.id, nombre } }
}

/** Documentos de un cliente registrado (por id o, los de antes, por nombre). */
export const documentosDeCliente = (filas: FilaFacturacion[], c: ClienteRegistrado) =>
  documentosDe(filas).filter((d) => d.cliente.id === c.id || (!d.cliente.id && clave(d.cliente.nombre) === clave(c.nombre)))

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
export function documentoNuevo(tipo: TipoDocumento, filas: FilaFacturacion[], q?: Quehacer, fecha = hoyLocal(), lengua: 'oc' | 'es' = 'es', paraCliente?: ClienteRegistrado): DocumentoVenta {
  const docs = documentosDe(filas)
  const emisor = emisorDe(filas)
  const conPrecio = q?.pasos?.filter((p) => p.precio !== undefined) ?? []
  const usarPasos = q && conPrecio.length > 0 && !q.precioFijo && totalPasos(q.pasos) !== undefined
  const lineas: LineaDocumento[] = usarPasos
    ? conPrecio.map((p) => ({ id: crypto.randomUUID(), concepto: p.texto, cantidad: p.cantidad ?? 1, precio: p.precio! }))
    : q ? [{ id: crypto.randomUUID(), concepto: q.titulo, cantidad: 1, precio: q.precio ?? 0 }] : []
  const marcaId = marcaParaCliente(docs, emisor, paraCliente?.nombre ?? q?.cliente)
  const conocido = q?.cliente && clientesConocidos(filas).find((c) => clave(c.nombre) === clave(q.cliente!))
  return {
    id: crypto.randomUUID(),
    tipo,
    numero: siguienteNumero(docs, tipo, fecha),
    fecha,
    cliente: paraCliente ? datosParaDocumento(paraCliente) : conocido || { nombre: q?.cliente?.trim() ?? '' },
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

/** Firmas que se pueden elegir en un documento (decisión 0049): la general y el sello de cada marca que lo tenga. */
export const firmasDe = (emisor: DatosEmisor | undefined): { id: string; imagen: string; marca?: MarcaEmisor }[] => [
  ...(emisor?.firma ? [{ id: 'emisor', imagen: emisor.firma }] : []),
  ...(emisor?.marcas ?? []).filter((m) => m.firma).map((m) => ({ id: m.id, imagen: m.firma!, marca: m })),
]

/** Firma que lleva el PDF: la elegida; si no hay elección (o ya no existe), el sello de su marca o la general. */
export function firmaDe(emisor: DatosEmisor | undefined, doc: Pick<DocumentoVenta, 'marcaId' | 'firmaId'>): string | undefined {
  if (doc.firmaId === 'ninguna') return undefined
  const elegida = doc.firmaId ? firmasDe(emisor).find((f) => f.id === doc.firmaId) : undefined
  return elegida?.imagen ?? marcaDe(emisor, doc)?.firma ?? emisor?.firma
}

/** Para un documento nuevo: la marca del último documento de ese cliente; si no hay, la primera. */
export function marcaParaCliente(docs: DocumentoVenta[], emisor: DatosEmisor | undefined, cliente?: string) {
  const marcas = emisor?.marcas ?? []
  const nombre = cliente?.trim().toLocaleLowerCase()
  const previo = nombre && [...docs].sort((a, b) => b.creado.localeCompare(a.creado))
    .find((d) => d.cliente.nombre.trim().toLocaleLowerCase() === nombre && marcas.some((m) => m.id === d.marcaId))
  return previo ? previo.marcaId : marcas[0]?.id
}
