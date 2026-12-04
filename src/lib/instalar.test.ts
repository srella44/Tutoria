import { describe, expect, it } from 'vitest'
import { avisoInstalarVisible, CLAVE_NO_MOSTRAR, detectarPlataforma, estaInstalada, guardarNoMostrar, leerNoMostrar } from './instalar'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const IPAD_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'

describe('aviso de instalar', () => {
  it('detecta iPhone, iPad (también el que se presenta como Mac táctil) y Android; no el ordenador', () => {
    expect(detectarPlataforma(IPHONE, 5)).toBe('ios')
    expect(detectarPlataforma(IPAD_MAC, 5)).toBe('ios')
    expect(detectarPlataforma(IPAD_MAC, 0)).toBeNull() // un Mac de verdad
    expect(detectarPlataforma(ANDROID, 5)).toBe('android')
    expect(detectarPlataforma(WINDOWS, 0)).toBeNull()
  })

  it('reconoce la app ya instalada', () => {
    expect(estaInstalada(true, undefined)).toBe(true)
    expect(estaInstalada(false, true)).toBe(true)
    expect(estaInstalada(false, false)).toBe(false)
  })

  const base = { plataforma: 'ios' as const, instalada: false, noMostrar: false, aplazado: false, bloqueado: false }
  it('se ve en el navegador de un móvil o tableta', () => {
    expect(avisoInstalarVisible(base)).toBe(true)
    expect(avisoInstalarVisible({ ...base, plataforma: 'android' })).toBe(true)
  })
  it('no se ve en ordenador, en la app instalada, tras «Ara non» o «Non tornar a mostrar», ni con la firma o la actualización', () => {
    expect(avisoInstalarVisible({ ...base, plataforma: null })).toBe(false)
    expect(avisoInstalarVisible({ ...base, instalada: true })).toBe(false)
    expect(avisoInstalarVisible({ ...base, aplazado: true })).toBe(false)
    expect(avisoInstalarVisible({ ...base, noMostrar: true })).toBe(false)
    expect(avisoInstalarVisible({ ...base, bloqueado: true })).toBe(false)
  })

  it('«Non tornar a mostrar» se recuerda, y sin almacenamiento no rompe', () => {
    const datos = new Map<string, string>()
    const almacen = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => { datos.set(k, v) } }
    expect(leerNoMostrar(almacen)).toBe(false)
    guardarNoMostrar(almacen)
    expect(datos.get(CLAVE_NO_MOSTRAR)).toBe('1')
    expect(leerNoMostrar(almacen)).toBe(true)
    const roto = { getItem: () => { throw new Error('bloqueado') }, setItem: () => { throw new Error('bloqueado') } }
    expect(leerNoMostrar(roto)).toBe(false)
    expect(() => guardarNoMostrar(roto)).not.toThrow()
    expect(leerNoMostrar(null)).toBe(false)
  })
})
