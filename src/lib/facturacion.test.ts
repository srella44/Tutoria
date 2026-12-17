import { describe, expect, it } from 'vitest'
import type { ClienteRegistrado, DocumentoVenta, FilaFacturacion, Quehacer } from '../data/types'
import { comoBorrador, facturaCompleta, faltaFactura, calcularTotales, clientesConocidos, documentoNuevo, documentosDe, documentosDeCliente, registrarCliente, facturaDePresupuesto, firmaDe, firmasDe, imagenesDe, marcaDe, numeroRepetido, siguienteNumero } from './facturacion'

const doc = (x: Partial<DocumentoVenta>): DocumentoVenta => ({
  id: crypto.randomUUID(), tipo: 'factura', numero: 'F2026-001', fecha: '2026-12-12', cliente: { nombre: 'Cliente' },
  lineas: [], iva: 21, preciosConIva: false, creado: '2026-12-12T10:00:00Z', ...x,
})
const linea = (cantidad: number, precio: number) => ({ id: crypto.randomUUID(), concepto: 'Cosa', cantidad, precio })

describe('emisión de facturas', () => {
  it('el aviso del editor señala la primera línea incompleta y salta las vacías', () => {
    const vacia = { ...linea(1, 0), concepto: '' }
    const sinCantidad = linea(0, 5)
    const sinTexto = { ...linea(1, 8), concepto: ' ' }
    const incompleta = doc({ lineas: [vacia, sinCantidad, sinTexto] })
    expect(faltaFactura(incompleta)).toEqual({ campo: 'cantidad', id: sinCantidad.id })
    expect(faltaFactura(doc({ lineas: [vacia, sinTexto] }))).toEqual({ campo: 'concepto', id: sinTexto.id })
    expect(faltaFactura(doc({ lineas: [linea(1, 0)] }))?.campo).toBe('total')
    expect(faltaFactura(doc({ cliente: { nombre: '' } }))?.campo).toBe('cliente')
    expect(faltaFactura(doc({ lineas: [vacia, linea(1, 5)] }))).toBeNull()
  })

  it('un borrador conserva sus datos sin reservar un número ni cambiar los anteriores', () => {
    const previa = doc({})
    const nueva = facturaDePresupuesto(doc({ tipo: 'presupuesto', lineas: [linea(2, 4)] }), [previa], previa.fecha)
    const b = comoBorrador(nueva)
    expect(b.numero).toBe('')
    expect(b.borrador).toBe(true)
    expect(b.presupuestoId).toBe(nueva.presupuestoId)
    expect(b.lineas).toEqual(nueva.lineas)
    expect(siguienteNumero([previa, b], 'factura', previa.fecha)).toBe('F2026-002')
    expect(numeroRepetido([previa, b], nueva)).toBe(false)
    expect(numeroRepetido([previa, b], { ...nueva, numero: previa.numero })).toBe(true)
  })

  it('requiere cliente, líneas con concepto y cantidad válida y un total positivo', () => {
    expect(facturaCompleta(doc({}))).toBe(false)
    expect(facturaCompleta(doc({ cliente: { nombre: ' ' }, lineas: [linea(1, 100)] }))).toBe(false)
    for (const l of [linea(1, 0), linea(0, 4), linea(-1, -3), linea(1, NaN), { ...linea(1, 45), concepto: ' ' }]) {
      expect(facturaCompleta(doc({ lineas: [l] }))).toBe(false)
    }
    expect(facturaCompleta(doc({ lineas: [linea(1, 4), { ...linea(1, 0), concepto: '' }] }))).toBe(true)
  })
})

describe('calcularTotales', () => {
  it('sin IVA incluido: suma el IVA a la base', () => {
    const t = calcularTotales(doc({ lineas: [linea(100, 2), linea(1, 15.5)] }))
    expect(t.base).toBe(215.5)
    expect(t.cuotaIva).toBe(45.26)
    expect(t.total).toBe(260.76)
  })
  it('con IVA incluido: el total es lo que paga el cliente y la base sale de él', () => {
    const t = calcularTotales(doc({ preciosConIva: true, lineas: [linea(100, 2)] }))
    expect(t.total).toBe(200)
    expect(t.base).toBe(165.29)
    expect(t.cuotaIva).toBe(34.71)
    expect(t.lineas[0].importe).toBe(165.29)
    expect(t.lineas[0].precioSinIva).toBeCloseTo(1.6529, 4)
  })
  it('resta la retención de IRPF de la base', () => {
    const t = calcularTotales(doc({ irpf: 15, lineas: [linea(1, 100)] }))
    expect([t.base, t.cuotaIva, t.cuotaIrpf, t.total]).toEqual([100, 21, 15, 106])
  })
  it('IVA 0: el total es la base', () => {
    const t = calcularTotales(doc({ iva: 0, preciosConIva: true, lineas: [linea(3, 9.99)] }))
    expect([t.base, t.cuotaIva, t.total]).toEqual([29.97, 0, 29.97])
  })
})

describe('numeración', () => {
  const docs = [doc({ numero: 'F2026-001' }), doc({ numero: 'F2026-007' }), doc({ numero: 'F2025-020' }), doc({ tipo: 'presupuesto', numero: 'P2026-003' })]
  it('sigue la serie del tipo y del año', () => {
    expect(siguienteNumero(docs, 'factura', '2026-12-12')).toBe('F2026-008')
    expect(siguienteNumero(docs, 'presupuesto', '2026-12-12')).toBe('P2026-004')
    expect(siguienteNumero(docs, 'factura', '2027-01-02')).toBe('F2027-001')
  })
  it('detecta un número repetido del mismo tipo', () => {
    expect(numeroRepetido(docs, doc({ numero: 'F2026-007' }))).toBe(true)
    expect(numeroRepetido(docs, doc({ numero: 'F2026-008' }))).toBe(false)
    expect(numeroRepetido(docs, doc({ tipo: 'presupuesto', numero: 'F2026-007' }))).toBe(false)
  })
})

describe('documentos nuevos', () => {
  const q: Quehacer = {
    id: 'q1', seccion: 'pretzhet', titulo: 'Imanes boda', etapa: 0, cliente: 'Ana', creado: '2026-12-01T00:00:00Z',
    pasos: [{ id: 'p1', texto: 'imanes', hecho: false, cantidad: 100, precio: 2 }, { id: 'p2', texto: 'diseño', hecho: false }],
  }
  it('un encargo con cosas con precio da una línea por cosa', () => {
    const d = documentoNuevo('presupuesto', [], q, '2026-12-12')
    expect(d.numero).toBe('P2026-001')
    expect(d.lineas.map((l) => [l.concepto, l.cantidad, l.precio])).toEqual([['imanes', 100, 2]])
    expect(d.cliente.nombre).toBe('Ana')
    expect(d.validoHasta).toBe('2027-01-11')
    expect(d.quehacerId).toBe('q1')
    expect(d.asunto).toBe('Imanes boda')
    expect(d.preciosConIva).toBe(false)
  })
  it('un encargo con precio escrito a mano da una sola línea', () => {
    const d = documentoNuevo('factura', [], { ...q, precio: 180, precioFijo: true }, '2026-12-12')
    expect(d.lineas.map((l) => [l.concepto, l.cantidad, l.precio])).toEqual([['Imanes boda', 1, 180]])
    expect(d.validoHasta).toBeUndefined()
  })
  it('toma del emisor el IVA por defecto y recuerda los datos del cliente', () => {
    const previo = doc({ cliente: { nombre: 'Ana', nif: '00000000T', direccion: 'Carrèr Major 1' } })
    const d = documentoNuevo('factura', [previo, { id: 'emisor', tipo: 'emisor', nombre: 'X', nif: 'Y', direccion: 'Z', iva: 10, irpf: 15, preciosConIva: true, diasPago: 15, lengua: 'oc' }], q, '2026-12-12')
    expect(d.iva).toBe(10)
    expect(d.irpf).toBe(15)
    expect(d.preciosConIva).toBe(true)
    expect(d.diasPago).toBe(15)
    expect(d.lengua).toBe('oc')
    expect(d.cliente.nif).toBe('00000000T')
    expect(d.numero).toBe('F2026-002')
  })
  it('una factura a partir de un presupuesto copia líneas y cliente con número nuevo', () => {
    const p = documentoNuevo('presupuesto', [], q, '2026-12-12')
    const f = facturaDePresupuesto(p, [p], '2026-12-20')
    expect(f.tipo).toBe('factura')
    expect(f.numero).toBe('F2026-001')
    expect(f.presupuestoId).toBe(p.id)
    expect(f.validoHasta).toBeUndefined()
    expect(f.lineas[0].concepto).toBe('imanes')
  })
  it('clientes conocidos: los últimos datos de cada uno', () => {
    const cs = clientesConocidos([
      doc({ cliente: { nombre: 'Ana', nif: 'A' }, creado: '2026-01-01' }),
      doc({ cliente: { nombre: 'ana', direccion: 'Nueva' }, creado: '2026-02-01' }),
      doc({ cliente: { nombre: 'Bea' } }),
    ])
    expect(cs).toEqual([{ nombre: 'ana', nif: 'A', direccion: 'Nueva' }, { nombre: 'Bea' }])
  })
})

describe('filas de facturación', () => {
  it('separa documentos, emisor e imágenes', () => {
    const d = doc({ id: 'd1' })
    const filas: FilaFacturacion[] = [d, { id: 'emisor', tipo: 'emisor' as const, nombre: 'X', nif: 'Y', direccion: 'Z', iva: 21, preciosConIva: false },
      { id: 'i2', tipo: 'imagen' as const, documentoId: 'd1', datos: 'b', orden: 2 }, { id: 'i1', tipo: 'imagen' as const, documentoId: 'd1', datos: 'a', orden: 1 },
      { id: 'i3', tipo: 'imagen' as const, documentoId: 'otro', datos: 'c', orden: 0 }]
    expect(documentosDe(filas)).toEqual([d])
    expect(imagenesDe(filas, 'd1').map((i) => i.id)).toEqual(['i1', 'i2'])
  })
})

describe('marcas', () => {
  const emisor = { id: 'emisor' as const, tipo: 'emisor' as const, nombre: 'X', nif: 'Y', direccion: 'Z', iva: 21, preciosConIva: false,
    marcas: [{ id: 'ink', nombre: 'Ink', color: '#f26a50' }, { id: 'laser', nombre: 'Làser', color: '#f2b111' }] }
  it('un documento nuevo usa la marca del último documento del cliente, o la primera', () => {
    const previo = doc({ cliente: { nombre: 'Ana' }, marcaId: 'laser' })
    const q: Quehacer = { id: 'q', seccion: 'pretzhet', titulo: 'Trofeos', etapa: 0, cliente: 'ana', precio: 10, creado: '' }
    expect(documentoNuevo('factura', [emisor, previo], q).marcaId).toBe('laser')
    expect(documentoNuevo('factura', [emisor, previo], { ...q, cliente: 'Bea' }).marcaId).toBe('ink')
    expect(documentoNuevo('factura', [previo], q).marcaId).toBeUndefined()
  })
  it('si la marca elegida ya no existe, va la primera', () => {
    expect(marcaDe(emisor, { marcaId: 'laser' })?.nombre).toBe('Làser')
    expect(marcaDe(emisor, { marcaId: 'borrada' })?.nombre).toBe('Ink')
    expect(marcaDe(undefined, {})).toBeUndefined()
  })
  it('firma: automática (sello de la marca o la general), elegida o ninguna', () => {
    const conSellos = { ...emisor, firma: 'general', marcas: [{ ...emisor.marcas[0], firma: 'sello-ink' }, emisor.marcas[1]] }
    expect(firmasDe(conSellos).map((f) => f.id)).toEqual(['emisor', 'ink'])
    expect(firmaDe(conSellos, { marcaId: 'ink' })).toBe('sello-ink')
    expect(firmaDe(conSellos, { marcaId: 'laser' })).toBe('general')
    expect(firmaDe(conSellos, { marcaId: 'laser', firmaId: 'ink' })).toBe('sello-ink')
    expect(firmaDe(conSellos, { marcaId: 'ink', firmaId: 'emisor' })).toBe('general')
    expect(firmaDe(conSellos, { marcaId: 'ink', firmaId: 'ninguna' })).toBeUndefined()
    expect(firmaDe(conSellos, { marcaId: 'ink', firmaId: 'borrada' })).toBe('sello-ink')
    expect(firmaDe(emisor, { marcaId: 'ink' })).toBeUndefined()
  })
})

describe('clientes registrados', () => {
  const ana: ClienteRegistrado = { id: 'c-ana', tipo: 'cliente', nombre: 'Ana', nif: 'A1', direccion: 'Carrèr 1', telefono: '600' }
  it('los registrados van primero en los conocidos y llevan su id', () => {
    const cs = clientesConocidos([ana, doc({ cliente: { nombre: 'ana', nif: 'VIEJO' } }), doc({ cliente: { nombre: 'Bea', email: 'b@x' } })])
    expect(cs).toEqual([{ id: 'c-ana', nombre: 'Ana', nif: 'A1', direccion: 'Carrèr 1' }, { nombre: 'Bea', email: 'b@x' }])
  })
  it('al guardar un documento, un cliente nuevo queda registrado', () => {
    const r = registrarCliente([ana], { nombre: ' Bea ', email: 'b@x' })
    expect(r.fila).toMatchObject({ tipo: 'cliente', nombre: 'Bea', email: 'b@x' })
    expect(r.cliente.id).toBe(r.fila!.id)
  })
  it('a uno ya registrado se le completan los datos, sin perder los que no están en el documento', () => {
    const r = registrarCliente([ana], { nombre: 'ana', email: 'ana@x' })
    expect(r.fila).toMatchObject({ id: 'c-ana', nombre: 'ana', nif: 'A1', direccion: 'Carrèr 1', email: 'ana@x', telefono: '600' })
    expect(registrarCliente([ana], { id: 'c-ana', nombre: 'Ana', nif: 'A1' }).fila).toBeUndefined()
    expect(registrarCliente([ana], { nombre: '  ' })).toEqual({ cliente: { nombre: '  ' } })
  })
  it('documentos de un cliente: por id y, los de antes, por nombre', () => {
    const d1 = doc({ cliente: { id: 'c-ana', nombre: 'Ana María' } })
    const d2 = doc({ cliente: { nombre: 'ANA' } })
    const d3 = doc({ cliente: { id: 'otro', nombre: 'Ana' } })
    expect(documentosDeCliente([ana, d1, d2, d3], ana)).toEqual([d1, d2])
  })
  it('un documento nuevo para un cliente registrado lleva sus datos', () => {
    expect(documentoNuevo('presupuesto', [ana], undefined, '2026-12-13', 'es', ana).cliente).toEqual({ id: 'c-ana', nombre: 'Ana', nif: 'A1', direccion: 'Carrèr 1' })
  })
})
