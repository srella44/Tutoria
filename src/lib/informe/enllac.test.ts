import { describe, expect, it } from 'vitest'
import { contexteSegell, desxifrarAbast, desxifrarEsborrany, hashToken, llegirFragment, novaClau, novaParellaClaus, nouToken, obrirSegell, segellar, urlEnllac, xifrarAbast, xifrarEsborrany } from './enllac'
import type { Abast, Aportacio } from './tipus'

const abast = (publica: JsonWebKey): Abast => ({
  v: 1, tipus: 'especialista', titol: 'Música · 4au B', curs: '2026-27', trimestre: 1, mode: 'escala',
  grops: ['mestres'], parts: ['musica'], alumnes: [{ id: 'a1', nom: 'Aina Ficticia' }], publica, expira: Date.now() + 86_400_000,
})
const aportacio: Aportacio = { v: 1, alumnes: { a1: { 'n|interpretacion.1|mestres|musica': [2, 1000], 'c|p11.milhora.mestres.musica': ['Escote damb atencion.', 1001] } } }

describe('enlaces de aportación', () => {
  it('URL con todo en el fragmento y lectura de vuelta', () => {
    const token = nouToken()
    const clau = novaClau()
    const url = urlEnllac('https://tutoria.pretzhet.app/', token, clau)
    expect(url).toBe(`https://tutoria.pretzhet.app/aportar/#${token}.${clau}`)
    expect(new URL(url).pathname).toBe('/aportar/')
    expect(llegirFragment(new URL(url).hash)).toEqual({ token, clau })
    expect(llegirFragment('#nada')).toBeNull()
    expect(llegirFragment(`#${token}.corta`)).toBeNull()
  })

  it('tokens y claves aleatorios; el hash no revela el token', async () => {
    const a = nouToken()
    expect(a).not.toBe(nouToken())
    const h = await hashToken(a)
    expect(h).toMatch(/^[0-9a-f]{64}$/)
    expect(h).not.toContain(a)
    expect(await hashToken(a)).toBe(h)
  })

  it('abast: ida y vuelta con la clave; con otra clave falla', async () => {
    const { publica } = await novaParellaClaus()
    const clau = novaClau()
    const a = abast(publica)
    const x = await xifrarAbast(clau, a)
    expect(x.c).not.toContain('Aina')
    expect(await desxifrarAbast(clau, x)).toEqual(a)
    await expect(desxifrarAbast(novaClau(), x)).rejects.toThrow()
  })

  it('respuesta sellada: solo la abre la clave privada del tutor y con el mismo contexto', async () => {
    const tutor = await novaParellaClaus()
    const ctx = contexteSegell('a'.repeat(64), 'aparelh-1')
    const s = await segellar(tutor.publica, ctx, aportacio)
    expect(JSON.stringify(s)).not.toContain('Escote')
    expect(await obrirSegell(tutor.privada, ctx, s)).toEqual(aportacio)
    const altre = await novaParellaClaus()
    await expect(obrirSegell(altre.privada, ctx, s)).rejects.toThrow()
    // Movida a otro enlace o aparato: no se abre.
    await expect(obrirSegell(tutor.privada, contexteSegell('b'.repeat(64), 'aparelh-1'), s)).rejects.toThrow()
    await expect(obrirSegell(tutor.privada, ctx, { ...s, c: s.c.slice(0, -4) + 'AAAA' })).rejects.toThrow()
  })

  it('borrador local cifrado con la clave del enlace', async () => {
    const clau = novaClau()
    const x = await xifrarEsborrany(clau, { a: 1 })
    expect(await desxifrarEsborrany(clau, x)).toEqual({ a: 1 })
  })
})
