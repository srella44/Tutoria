import { describe, expect, it } from 'vitest'
import { destinoAhers, MENU_AHERS, pantallaAhers, pendientesPorSeccion } from './seccionesAhers'

describe('barra de Ahèrs', () => {
  it('ofrece las cuatro áreas y un acceso directo a la lista de facturas', () => {
    expect(MENU_AHERS.map(({ id }) => id)).toEqual(['todo', 'pretzhet', 'cole', 'dia', 'emma', 'facturas'])
    expect(destinoAhers('facturas')).toBe('?ver=facturas')
    for (const { id } of MENU_AHERS) {
      expect(pantallaAhers(new URLSearchParams(destinoAhers(id)))).toBe(id)
    }
  })

  it('respeta los accesos desde encargos, configuración y enlaces guardados', () => {
    const ver = (busqueda: string) => pantallaAhers(new URLSearchParams(busqueda))
    expect(ver('?s=pretzhet&ver=facturas&nuevo=factura&de=q1')).toBe('facturas')
    expect(ver('?ver=facturas&tipo=clientes')).toBe('facturas')
    expect(ver('?ver=facturas&nuevo=presupuesto')).toBe('facturas')
    expect(ver('?ver=ajustes&s=cole')).toBe('ajustes')
    expect(ver('?s=cole')).toBe('cole')
    expect(ver('?s=desconocido')).toBe('todo')
  })

  it('cuenta los encargos por cobrar y solo las tareas escolares propias abiertas', () => {
    const q = { titulo: 'Encargo de prueba', creado: '2026-01-01' }
    const a = { texto: 'Ejemplo', completado: false }
    expect(pendientesPorSeccion([
      { ...q, id: '1', seccion: 'pretzhet', etapa: 4, precio: 12 },
      { ...q, id: '2', seccion: 'pretzhet', etapa: 4, precio: 12, cobrado: '2026-01-02' },
      { ...q, id: '3', seccion: 'dia', etapa: 0 },
      { ...q, id: '4', seccion: 'emma', etapa: 4 },
    ], [
      { ...a, id: '5' },
      { ...a, id: '6', completado: true },
      { ...a, id: '7', clase: 'nota' },
      { ...a, id: '8', responsable: 'otro' },
    ])).toEqual({ todo: 3, pretzhet: 1, cole: 1, dia: 1, emma: 0 })
  })
})
