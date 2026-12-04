// Cola de borradores de toda la clase (decisión 0032): límite diario, red, errores y cambios del tutor a la vez.
import { describe, expect, it } from 'vitest'
import { acabat, acceptar, crearLot, demaMitjanit, editar, enPausa, ometre, processar, recompte, regenerar, textFinal, type LotInformes } from './colaInformes'

const ara = new Date('2026-12-04T10:00:00')
const nou = () => crearLot('L1', { id: 't1', nom: 'Prumèr trimestre' }, ['a1', 'a2', 'a3'].map((id) => ({ alumnoId: id, envio: `Tèxte de [ALUMNE 1] ${id}`, context: '', mapa: { '[ALUMNE 1]': 'Nom' } })), ara)
function banc(lot: LotInformes | null) {
  const b = { lot, desats: 0 }
  return { b, llegir: () => b.lot, actualitzar: (f: (l: LotInformes) => LotInformes) => { if (b.lot) { b.lot = f(b.lot); b.desats++ } } }
}
const error = (codi: string) => Object.assign(new Error(codi), { codi })

describe('cola de informes', () => {
  it('prepara todos en orden y guarda tras cada uno', async () => {
    const { b, ...io } = banc(nou())
    const vistos: string[] = []
    expect(await processar({ ...io, demanar: async (e) => { vistos.push(e.alumnoId); return `Brolhon ${e.alumnoId}` }, ara: () => ara })).toBe('acabat')
    expect(vistos).toEqual(['a1', 'a2', 'a3'])
    expect(b.desats).toBe(3)
    expect(recompte(b.lot!)).toEqual({ preparats: 3, total: 3, pendents: 0, acceptats: 0 })
    expect(acabat(b.lot!)).toBe(true)
  })
  it('al límite diario se para hasta mañana sin perder lo preparado; «Contunhar» lo fuerza', async () => {
    const { b, ...io } = banc(nou())
    let n = 0
    const demanar = async () => { if (++n === 2) throw error('limit'); return 'Brolhon' }
    expect(await processar({ ...io, demanar, ara: () => ara })).toBe('limit')
    expect(b.lot!.elements.map((e) => e.estat)).toEqual(['preparat', 'pendent', 'pendent'])
    expect(b.lot!.pausaFins).toBe(demaMitjanit(ara).toISOString())
    expect(enPausa(b.lot!, ara)).toBe(true)
    expect(enPausa(b.lot!, new Date('2026-12-05T00:01:00'))).toBe(false)
    expect(await processar({ ...io, demanar, ara: () => ara })).toBe('pausa')
    expect(await processar({ ...io, demanar, ara: () => ara, forcar: true })).toBe('acabat')
    expect(b.lot!.pausaFins).toBeUndefined()
    expect(recompte(b.lot!).preparats).toBe(3)
  })
  it('sin red se para sin pausa; otro error marca ese alumno y sigue', async () => {
    const { b, ...io } = banc(nou())
    expect(await processar({ ...io, demanar: async () => { throw error('xarxa') }, ara: () => ara })).toBe('xarxa')
    expect(b.lot!.pausaFins).toBeUndefined()
    expect(b.lot!.elements.every((e) => e.estat === 'pendent')).toBe(true)
    expect(await processar({ ...io, demanar: async (e) => { if (e.alumnoId === 'a2') throw error('dades-personaus'); return 'ok' }, ara: () => ara })).toBe('acabat')
    expect(b.lot!.elements.map((e) => e.estat)).toEqual(['preparat', 'error', 'preparat'])
    expect(b.lot!.elements[1].error).toBe('dades-personaus')
  })
  it('IA ocupada (no agotada): se para sin pausa y el alumno sigue pendiente', async () => {
    const { b, ...io } = banc(nou())
    expect(await processar({ ...io, demanar: async () => { throw error('ocupada') }, ara: () => ara })).toBe('ocupada')
    expect(b.lot!.pausaFins).toBeUndefined()
    expect(b.lot!.elements.every((e) => e.estat === 'pendent')).toBe(true)
  })
  it('no pisa lo que hace el tutor mientras tanto (omitir) y para si se descarta el lote', async () => {
    const { b, ...io } = banc(nou())
    const demanar = async (e: { alumnoId: string }) => { if (e.alumnoId === 'a1') b.lot = ometre(b.lot!, 1); return 'ok' }
    expect(await processar({ ...io, demanar, ara: () => ara })).toBe('acabat')
    expect(b.lot!.elements.map((e) => e.estat)).toEqual(['preparat', 'omes', 'preparat'])
    const c = banc(nou())
    expect(await processar({ ...c, demanar: async () => { c.b.lot = null; return 'ok' }, ara: () => ara })).toBe('aturat')
  })
  it('editar, aceptar y volver a generar', async () => {
    const { b, ...io } = banc(nou())
    await processar({ ...io, demanar: async () => 'Prepausa', ara: () => ara })
    b.lot = editar(b.lot!, 0, 'Prepausa cambiada')
    expect(textFinal(b.lot.elements[0])).toBe('Prepausa cambiada')
    b.lot = acceptar(b.lot, 0, 'r1')
    expect(b.lot.elements[0]).toMatchObject({ estat: 'acceptat', registroId: 'r1' })
    b.lot = regenerar(b.lot, 1)
    expect(b.lot.elements[1].estat).toBe('pendent')
    expect(recompte(b.lot).preparats).toBe(3) // la propuesta anterior se conserva hasta la nueva
    await processar({ ...io, demanar: async () => 'Naua', ara: () => ara })
    expect(textFinal(b.lot!.elements[1])).toBe('Naua')
    expect(recompte(b.lot!).acceptats).toBe(1)
  })
})
