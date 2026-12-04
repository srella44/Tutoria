import { describe, expect, it } from 'vitest'
import { aportacioDe, canviar, esEsborrany, nouEsborrany, pendent, valorsDe } from './esborrany'
import { desxifrarEsborrany, novaClau, xifrarEsborrany } from './enllac'

describe('brolhon de la página de aportaciones', () => {
  it('apunta cada cambio con su momento y sabe si queda algo por mandar', () => {
    let e = nouEsborrany()
    expect(esEsborrany(e)).toBe(true)
    expect(pendent(e)).toBe(false)
    e = canviar(e, 'a1', 'n|x|mestres|musica', 2, 100)
    e = canviar(e, 'a1', 's|s16', 'Text', 150)
    expect(pendent(e)).toBe(true)
    expect(aportacioDe(e)).toEqual({ v: 1, alumnes: { a1: { 'n|x|mestres|musica': [2, 100], 's|s16': ['Text', 150] } } })
    expect(valorsDe(e, 'a1')['s|s16']).toEqual({ v: 'Text', t: 150, de: 'jo' })
    expect(pendent({ ...e, enviat: 150 })).toBe(false)
  })
  it('se guarda cifrado con la clave del enlace y no se abre con otra', async () => {
    const clau = novaClau()
    const e = canviar(nouEsborrany(), 'a1', 'c|caixa', 'Sò content', 1)
    const x = await xifrarEsborrany(clau, e)
    expect(JSON.stringify(x)).not.toContain('content')
    expect(await desxifrarEsborrany(clau, x)).toEqual(e)
    await expect(desxifrarEsborrany(novaClau(), x)).rejects.toThrow()
  })
  it('rechaza un brolhon con otra forma', () => {
    expect(esEsborrany({ v: 1, client: 'x', alumnes: {} })).toBe(false)
    expect(esEsborrany(null)).toBe(false)
  })
})
