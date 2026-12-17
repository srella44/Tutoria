import { describe, expect, it } from 'vitest'
import { resumenVentas } from './ventas'

const hoy = new Date(2027, 0, 25, 12)
const trabajo = { seccion: 'pretzhet', etapa: 4, precio: 13.35, coste: 7.1, cobrado: hoy.toISOString() } as const

describe('Ventas de Pretzhet', () => {
  it('separa los pendientes y descarta encargos sin precio y tareas de otras secciones', () => {
    const r = resumenVentas([trabajo, { ...trabajo, cobrado: undefined }, { ...trabajo, cobrado: undefined, etapa: 1 },
      { ...trabajo, seccion: 'dia' }, { ...trabajo, precio: 0 }], hoy)
    expect(r.actual).toMatchObject({ cobrado: 13.35, coste: 7.1, beneficio: 6.25 })
    expect(r).toMatchObject({ porCobrar: 26.7, nPorCobrar: 2, sinCobrar: 1 })
  })
  it('distingue coste desconocido, cero y pérdidas, y opera en céntimos', () => {
    const r = resumenVentas([trabajo, { ...trabajo, coste: undefined }, { ...trabajo, coste: 0 }, { ...trabajo, coste: 50 }], hoy)
    expect(r.anual).toEqual({ cobrado: 53.4, coste: 57.1, beneficio: -3.7, sinCoste: 1 })
  })
  it('selecciona el año y el mes del cobro en hora local, incluso al cambiar de bloque', () => {
    const diciembre = { ...trabajo, cobrado: new Date(2026, 11, 31, 23, 59).toISOString() }
    const junio = { ...trabajo, cobrado: new Date(2026, 5, 1, 0, 1).toISOString() }
    const ventas = [trabajo, diciembre, junio]
    const r = resumenVentas(ventas, hoy, 1)
    expect(r.actual.fecha).toEqual(new Date(2026, 11, 1))
    expect(r.actual.cobrado).toBe(13.35)
    expect(r.anual.cobrado).toBe(26.7)
    expect(r.meses.map((m) => m.cobrado)).toEqual([0, 0, 0, 0, 13.35, 13.35])
    expect(resumenVentas(ventas, hoy, 7).actual.cobrado).toBe(13.35)
    expect(resumenVentas(ventas, hoy).anual.cobrado).toBe(13.35)
  })
  it('funciona sin cobros ni gastos registrados', () => {
    expect(resumenVentas([], hoy).hayVentas).toBe(false)
    expect(resumenVentas([{ ...trabajo, cobrado: undefined }], hoy).actual).toMatchObject({ cobrado: 0, coste: 0, beneficio: 0, sinCoste: 0 })
  })
})
