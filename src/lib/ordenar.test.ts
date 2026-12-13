import { describe, expect, it } from 'vitest'
import { aplicarOrden, mover, ordenImportancia, ordenManual, type Ordenable } from './ordenar'

type X = Ordenable & { n: number }
const base = (a: X, b: X) => a.n - b.n
const ids = (xs: Ordenable[]) => xs.map((x) => x.id).join('')

describe('orden de Ahèrs', () => {
  it('sin orden elegido se ve como antes; lo nuevo, arriba', () => {
    const xs: X[] = [{ id: 'b', n: 2 }, { id: 'a', n: 1 }, { id: 'c', n: 3 }]
    expect(ids(ordenManual(xs, base))).toBe('abc')
    expect(ids(ordenManual([...xs.map((x, i) => ({ ...x, orden: 2 - i })), { id: 'z', n: 9 }], base))).toBe('zcab')
  })

  it('mover hacia abajo y hacia arriba renumera solo lo que cambia', () => {
    const xs: X[] = ['a', 'b', 'c', 'd'].map((id, i) => ({ id, n: i, orden: i }))
    const abajo = mover(xs, 'a', 'c', true)
    expect(ids(ordenManual(aplicarOrden(xs, abajo), base))).toBe('bcad')
    expect([...abajo.keys()].sort().join('')).toBe('abc')
    const arriba = mover(xs, 'd', 'b', false)
    expect(ids(ordenManual(aplicarOrden(xs, arriba), base))).toBe('adbc')
    expect(mover(xs, 'a', 'a', true).size).toBe(0)
  })

  it('por importancia, y al soltar sobre otra toma su importancia', () => {
    const xs: X[] = [{ id: 'a', n: 0, orden: 0 }, { id: 'b', n: 1, orden: 1, importancia: 3 }, { id: 'c', n: 2, orden: 2, importancia: 1 }, { id: 'd', n: 3, orden: 3, importancia: 3 }]
    expect(ids(ordenImportancia(xs, base))).toBe('bdca')
    const c = mover(xs, 'a', 'b', false, { valor: 3 })
    const despues = aplicarOrden(xs, c)
    expect(ids(ordenImportancia(despues, base))).toBe('abdc')
    const sinImp = aplicarOrden(despues, mover(despues, 'b', 'c', true, { valor: undefined }))
    expect(sinImp.find((x) => x.id === 'b')).not.toHaveProperty('importancia')
  })
})
