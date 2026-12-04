import { describe, expect, it, vi } from 'vitest'
import { crearActualizador, hayQueAplazar, PAUSA_ESCRITURA_MS, pantallaVisible, type Opciones } from './actualizacion'
import { esperaReintento, hayQueActualizar, idDeBuild, leerFicheroVersion, rechazoPorVersion } from './version'

const MIA = '2026.12.04-100000-abc1234'
const NOVA = '2026.12.05-090000-def5678'

function montar(op: Partial<Opciones> & { publicada?: string } = {}) {
  let reloj = 1_000_000
  const datos = new Map<string, string>()
  const temporizadores: { f: () => void; ms: number }[] = []
  const recargar = vi.fn()
  const antesDeRecargar = vi.fn(async () => {})
  const activarServiceWorker = vi.fn(async () => {})
  const a = crearActualizador({
    version: MIA,
    pedir: async () => ({ ok: true, json: async () => ({ versio: op.publicada ?? MIA }) }),
    almacen: { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => { datos.set(k, v) }, removeItem: (k) => { datos.delete(k) } },
    ventana: null,
    documento: null,
    ahora: () => reloj,
    temporizador: { poner: (f, ms) => temporizadores.push({ f, ms }), quitar: () => {} },
    recargar,
    antesDeRecargar,
    activarServiceWorker,
    ...op,
  })
  return { a, datos, temporizadores, recargar, antesDeRecargar, activarServiceWorker, avanzar: (ms: number) => { reloj += ms } }
}

describe('versión de cada build', () => {
  it('id único con fecha, hora y commit', () => {
    expect(idDeBuild(new Date('2026-12-04T15:30:12Z'), 'ABC1234ffff')).toBe('2026.12.04-153012-abc1234')
    expect(idDeBuild(new Date('2026-12-04T15:30:12Z'))).toBe('2026.12.04-153012')
  })
  it('cualquier versión distinta obliga, también una vuelta atrás; lo inválido no', () => {
    expect(hayQueActualizar(MIA, NOVA)).toBe(true)
    expect(hayQueActualizar(NOVA, MIA)).toBe(true)
    expect(hayQueActualizar(MIA, MIA)).toBe(false)
    expect(hayQueActualizar(MIA, '<html>')).toBe(false)
    expect(hayQueActualizar(MIA, null)).toBe(false)
    expect(leerFicheroVersion({ versio: NOVA })).toBe(NOVA)
    expect(leerFicheroVersion('<!doctype html>')).toBeNull()
  })
  it('la API rechaza solo a una app de otra versión que manda la cabecera', () => {
    expect(rechazoPorVersion(MIA, NOVA)).toEqual({ error: 'VERSION', versio: NOVA })
    expect(rechazoPorVersion(NOVA, NOVA)).toBeNull()
    expect(rechazoPorVersion(null, NOVA)).toBeNull()
    expect(rechazoPorVersion(MIA, null)).toBeNull()
  })
  it('espera creciente entre reintentos, hasta 60 s', () => {
    expect([1, 2, 3, 10].map(esperaReintento)).toEqual([2_000, 4_000, 8_000, 60_000])
  })
})

describe('cuándo se aplaza la pantalla', () => {
  const base = { retenciones: new Set<string>(), ultimaEscritura: -Infinity, ahora: 1e6, editando: false }
  it('punto seguro: sin retenciones, sin campo activo y sin escribir hace rato', () => {
    expect(hayQueAplazar(base)).toBe(false)
  })
  it('se aplaza con el Mòde firma, escribiendo o justo después de escribir', () => {
    expect(hayQueAplazar({ ...base, retenciones: new Set(['firma']) })).toBe(true)
    expect(hayQueAplazar({ ...base, editando: true })).toBe(true)
    expect(hayQueAplazar({ ...base, ultimaEscritura: base.ahora - 10_000 })).toBe(true)
    expect(hayQueAplazar({ ...base, ultimaEscritura: base.ahora - PAUSA_ESCRITURA_MS })).toBe(false)
  })
})

describe('actualizador', () => {
  it('con la misma versión no pasa nada', async () => {
    const { a } = montar()
    await a.comprobar()
    expect(pantallaVisible(a.estado())).toBe(false)
  })

  it('una versión nueva saca la pantalla en un punto seguro', async () => {
    const { a } = montar({ publicada: NOVA })
    await a.comprobar()
    expect(a.estado()).toMatchObject({ fase: 'nova', publicada: NOVA, aplazada: false })
    expect(pantallaVisible(a.estado())).toBe(true)
  })

  it('durante el Mòde firma se aplaza y sale en cuanto se acaba', async () => {
    const { a } = montar({ publicada: NOVA })
    a.retener('firma', true)
    expect(a.retenido('firma')).toBe(true)
    await a.comprobar()
    expect(a.estado().fase).toBe('nova')
    expect(pantallaVisible(a.estado())).toBe(false)
    // Volver a mirar mientras dura la firma no cambia nada.
    a.revisar()
    await a.comprobar()
    expect(pantallaVisible(a.estado())).toBe(false)
    a.retener('firma', false)
    expect(pantallaVisible(a.estado())).toBe(true)
  })

  it('si llega mientras la pantalla ya se ve y se abre la firma, se aparta (nunca encima de la firma)', async () => {
    const { a } = montar({ publicada: NOVA })
    await a.comprobar()
    a.retener('firma', true)
    expect(pantallaVisible(a.estado())).toBe(false)
  })

  it('tras escribir espera la pausa y sale sola', async () => {
    const { a, avanzar, temporizadores } = montar({ publicada: NOVA })
    a.escritura()
    await a.comprobar()
    expect(pantallaVisible(a.estado())).toBe(false)
    avanzar(PAUSA_ESCRITURA_MS)
    temporizadores.at(-1)!.f()
    expect(pantallaVisible(a.estado())).toBe(true)
  })

  it('con un campo activo se aplaza hasta soltarlo', async () => {
    let editando = true
    const { a } = montar({ publicada: NOVA, editando: () => editando })
    await a.comprobar()
    expect(pantallaVisible(a.estado())).toBe(false)
    editando = false
    a.revisar()
    expect(pantallaVisible(a.estado())).toBe(true)
  })

  it('el aviso del servidor (409) o del service worker también obliga', () => {
    const { a } = montar()
    a.avisar(NOVA)
    expect(a.estado()).toMatchObject({ fase: 'nova', publicada: NOVA })
    const otro = montar().a
    otro.avisar(null)
    expect(otro.estado()).toMatchObject({ fase: 'nova', publicada: '?' })
  })

  it('«Actualizar ara»: acaba de enregistrar, activa el service worker y recarga, en ese orden', async () => {
    const orden: string[] = []
    const { a, datos } = montar({
      publicada: NOVA,
      antesDeRecargar: async () => { orden.push('enregistrar') },
      activarServiceWorker: async () => { orden.push('sw') },
      recargar: () => { orden.push('recargar') },
    })
    await a.comprobar()
    await a.actualizar()
    expect(orden).toEqual(['enregistrar', 'sw', 'recargar'])
    expect(JSON.parse(datos.get('tutoria-actualizacion')!)).toEqual({ objetivo: NOVA, intentos: 1 })
  })

  it('si falla el guardado previo, recarga igual (la cola sigue en el aparelh)', async () => {
    const recargar = vi.fn()
    const { a } = montar({ publicada: NOVA, antesDeRecargar: async () => { throw new Error('x') }, recargar })
    await a.comprobar()
    await a.actualizar()
    expect(recargar).toHaveBeenCalledOnce()
  })

  it('sin bucles: si tras recargar aún llega otra versión, reintenta solo con espera', async () => {
    const { a, datos, temporizadores } = montar({ publicada: NOVA })
    datos.set('tutoria-actualizacion', JSON.stringify({ objetivo: NOVA, intentos: 2 }))
    await a.comprobar()
    expect(a.estado()).toMatchObject({ fase: 'actualizant', espera: 4_000 })
    expect(temporizadores.some((x) => x.ms === 4_000)).toBe(true)
  })

  it('al llegar a la versión buscada se olvida el registro', async () => {
    const { a, datos } = montar()
    datos.set('tutoria-actualizacion', JSON.stringify({ objetivo: MIA, intentos: 1 }))
    await a.comprobar()
    expect(datos.has('tutoria-actualizacion')).toBe(false)
    expect(a.estado().fase).toBe('al-dia')
  })
})

describe('página de aportaciones (decisión 0034)', () => {
  it('mira su propio fichero de versión', async () => {
    const urls: string[] = []
    const { a } = montar({ ruta: '/aportar/version.json', pedir: async (u) => { urls.push(u); return { ok: true, json: async () => ({ versio: NOVA }) } } })
    await a.comprobar()
    expect(urls[0]).toMatch(/^\/aportar\/version\.json\?t=/)
    expect(a.estado().fase).toBe('nova')
  })
})
