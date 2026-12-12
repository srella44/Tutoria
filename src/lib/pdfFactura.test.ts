import { describe, expect, it } from 'vitest'
import { repartirFilas } from './pdfFactura'

const forma = (filas: ReturnType<typeof repartirFilas>) => filas.map((f) => f.map((c) => c.indice))

describe('repartirFilas', () => {
  it('sin tamaños elegidos: una sola, de dos en dos con 2 o 4, de tres en tres con 3, 5 o más', () => {
    expect(forma(repartirFilas([undefined]))).toEqual([[0]])
    expect(forma(repartirFilas([undefined, undefined, undefined, undefined]))).toEqual([[0, 1], [2, 3]])
    expect(forma(repartirFilas(Array(5).fill(undefined)))).toEqual([[0, 1, 2], [3, 4]])
  })
  it('con tamaños elegidos: van por orden mientras quepan en el ancho', () => {
    expect(forma(repartirFilas(['grande', 'mediana', 'mediana', 'pequena', 'pequena', 'pequena']))).toEqual([[0], [1, 2], [3, 4, 5]])
    expect(forma(repartirFilas(['mediana', 'pequena', 'grande', 'pequena']))).toEqual([[0, 1], [2], [3]])
  })
  it('mezcla elegidas y automáticas (que toman el tamaño según cuántas hay)', () => {
    const filas = repartirFilas(['grande', undefined, undefined])
    expect(forma(filas)).toEqual([[0], [1, 2]])
    expect(filas[1][0].fraccion).toBeCloseTo(1 / 3)
  })
})
