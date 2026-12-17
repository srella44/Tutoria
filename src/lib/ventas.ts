import { ULTIMA_ETAPA, type Quehacer } from '../data/types'

type Venta = Pick<Quehacer, 'seccion' | 'etapa' | 'precio' | 'coste' | 'cobrado'>
const centimos = (n: number) => Math.round(n * 100)
const mesDe = (d: Date) => 12 * d.getFullYear() + d.getMonth()

/** Solo encargos con precio. El mes corresponde al cobro local, con independencia de la factura o la entrega. */
export function resumenVentas(quehaceres: Venta[], hoy: Date, desplazamiento = 0) {
  const ventas = quehaceres.filter((q) => q.seccion === 'pretzhet' && (q.precio ?? 0) > 0)
  const pendientes = ventas.filter((q) => !q.cobrado)
  const cobrados = ventas.flatMap((q) => q.cobrado ? [{ ...q, mes: mesDe(new Date(q.cobrado)) }] : [])
  const sumar = (xs: Venta[]) => {
    const ingresos = xs.reduce((s, q) => s + centimos(q.precio ?? 0), 0)
    const gastos = xs.reduce((s, q) => s + centimos(q.coste ?? 0), 0)
    return {
      cobrado: ingresos / 100, coste: gastos / 100, beneficio: (ingresos - gastos) / 100,
      sinCoste: xs.filter((q) => q.coste == null).length,
    }
  }
  // Bloques de seis meses para que el gráfico no salte al seleccionar otra barra.
  const comienzo = Math.floor(desplazamiento / 6) * 6
  const meses = Array.from({ length: 6 }, (_, i) => {
    const offset = comienzo + 5 - i
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - offset, 1)
    return { fecha, offset, ...sumar(cobrados.filter((q) => q.mes === mesDe(fecha))) }
  })
  const actual = meses[5 - (desplazamiento - comienzo)]
  const anyo = actual.fecha.getFullYear()
  return {
    hayVentas: ventas.length > 0, actual, meses,
    anual: sumar(cobrados.filter((q) => Math.floor(q.mes / 12) === anyo)),
    porCobrar: sumar(pendientes).cobrado, nPorCobrar: pendientes.length,
    sinCobrar: pendientes.filter((q) => q.etapa === ULTIMA_ETAPA).length,
  }
}
