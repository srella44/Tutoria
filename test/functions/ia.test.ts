// Cadena de proveedores de la ayuda de IA (decisión 0033): Gemini (gratis) → Gemini de reserva → Workers AI.
// Todo simulado: ni red ni datos reales.
import { describe, expect, it, vi } from 'vitest'
import { CAP_EXEMPLES, contextReserva, demanar, GEMINI_MODEL, MAX_CONTEXT, MAX_CONTEXT_RESERVA, GEMINI_RESERVA, GEMINI_URL, llegirGemini, modelsGemini, onRequestPost, peticio } from '../../functions/api/ia'

const ok = (content: string, finish_reason = 'stop') => new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content }, finish_reason }] }), { status: 200 })
const http = (status: number) => new Response('{}', { status })
/** fetch simulado: responde por modelo y apunta qué se ha pedido. */
function gemini(respostes: Record<string, () => Response | Promise<Response>>) {
  const crides: { model: string; cos: Record<string, unknown>; headers: Record<string, string> }[] = []
  const fer = vi.fn(async (url: string, init: RequestInit) => {
    expect(url).toBe(GEMINI_URL)
    const cos = JSON.parse(String(init.body)) as Record<string, unknown>
    crides.push({ model: String(cos.model), cos, headers: init.headers as Record<string, string> })
    return respostes[String(cos.model)]()
  })
  return { fer: fer as unknown as typeof fetch, crides }
}
const workersAI = (f: () => unknown) => ({ run: vi.fn(async () => f()) }) as unknown as Ai & { run: ReturnType<typeof vi.fn> }
const p = peticio('informe', 'Tèxte fictici de [ALUMNE 1].')
const env = (e: Record<string, unknown> = {}) => ({ GEMINI_API_KEY: 'clau-de-prova', ...e }) as never

describe('lectura de la respuesta de Gemini', () => {
  it('texto normal', () => expect(llegirGemini({ choices: [{ message: { content: '  Bon dia.  ' }, finish_reason: 'stop' }] })).toEqual({ text: 'Bon dia.' }))
  it('cortada por el tope', () => expect(llegirGemini({ choices: [{ message: { content: 'Mieja' }, finish_reason: 'length' }] })).toEqual({ fallada: 'tallada' }))
  it('vacía, sin opciones o filtrada', () => {
    expect(llegirGemini({ choices: [{ message: { content: '' }, finish_reason: 'stop' }] })).toEqual({ fallada: 'buida' })
    expect(llegirGemini({})).toEqual({ fallada: 'buida' })
    expect(llegirGemini(null)).toEqual({ fallada: 'buida' })
    expect(llegirGemini({ choices: [{ message: { content: 'x' }, finish_reason: 'content_filter' }] })).toEqual({ fallada: 'buida' })
  })
})

describe('modelos de Gemini', () => {
  it('por defecto el mejor y después el de reserva', () => expect(modelsGemini({})).toEqual([GEMINI_MODEL, GEMINI_RESERVA]))
  it('GEMINI_MODEL solo de la lista gratuita', () => {
    expect(modelsGemini({ GEMINI_MODEL: 'gemini-3.8-flash' })).toEqual(['gemini-3.8-flash', GEMINI_RESERVA])
    expect(modelsGemini({ GEMINI_MODEL: GEMINI_RESERVA })).toEqual([GEMINI_RESERVA])
    expect(modelsGemini({ GEMINI_MODEL: 'gemini-pro-latest' })).toEqual([GEMINI_MODEL, GEMINI_RESERVA])
  })
})

describe('cadena de proveedores', () => {
  it('responde Gemini: razonamiento bajo, margen de tokens y el mismo prompt', async () => {
    const g = gemini({ [GEMINI_MODEL]: () => ok('Brolhon de Gemini') })
    const AI = workersAI(() => ({ response: 'no' }))
    expect(await demanar(env({ AI }), p, { fer: g.fer })).toEqual({ text: 'Brolhon de Gemini', font: { proveidor: 'gemini', model: GEMINI_MODEL } })
    expect(AI.run).not.toHaveBeenCalled()
    const c = g.crides[0]
    expect(c.headers.authorization).toBe('Bearer clau-de-prova')
    expect(c.cos).toMatchObject({ reasoning_effort: 'low', temperature: 0.3 })
    expect(c.cos.max_tokens).toBeGreaterThan(p.maxTokens + 5000)
    expect((c.cos.messages as { content: string }[])[0].content).toContain('aranés')
  })
  it.each([
    ['429', () => http(429)],
    ['503', () => http(503)],
    ['respuesta cortada', () => ok('Mieja', 'length')],
    ['respuesta vacía', () => ok('   ')],
    ['tiempo agotado', () => Promise.reject(new DOMException('timeout', 'TimeoutError'))],
  ])('si el primero falla (%s) prueba el de reserva', async (_, primer) => {
    const g = gemini({ [GEMINI_MODEL]: primer, [GEMINI_RESERVA]: () => ok('De reserva') })
    expect(await demanar(env({ AI: workersAI(() => ({})) }), p, { fer: g.fer })).toEqual({ text: 'De reserva', font: { proveidor: 'gemini', model: GEMINI_RESERVA } })
    expect(g.crides.map((c) => c.model)).toEqual([GEMINI_MODEL, GEMINI_RESERVA])
  })
  it('Gemini sin cuota → Workers AI, con el aviso «quota» y los topes de la tarea', async () => {
    const g = gemini({ [GEMINI_MODEL]: () => http(429), [GEMINI_RESERVA]: () => http(429) })
    const AI = workersAI(() => ({ response: ' De Cloudflare ' }))
    const r = await demanar(env({ AI }), p, { fer: g.fer })
    expect(r).toEqual({ text: 'De Cloudflare', font: { proveidor: 'cloudflare', model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', gemini: 'quota' } })
    expect(AI.run.mock.calls[0][1]).toMatchObject({ max_tokens: 900 })
  })
  it('Gemini con otro fallo → Workers AI con el aviso «error»', async () => {
    const g = gemini({ [GEMINI_MODEL]: () => http(429), [GEMINI_RESERVA]: () => http(500) })
    const r = await demanar(env({ AI: workersAI(() => ({ response: 'Ok' })) }), p, { fer: g.fer })
    expect(r).toMatchObject({ font: { proveidor: 'cloudflare', gemini: 'error' } })
  })
  it('sin clave de Gemini: exactamente como antes (Workers AI, sin llamar a Google)', async () => {
    const g = gemini({})
    const r = await demanar({ AI: workersAI(() => ({ response: 'Ok' })) } as never, p, { fer: g.fer })
    expect(r).toEqual({ text: 'Ok', font: { proveidor: 'cloudflare', model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast' } })
    expect(g.crides).toHaveLength(0)
  })
  it('«limit» (la cola espera a mañana) solo cuando todo está agotado', async () => {
    const quota = gemini({ [GEMINI_MODEL]: () => http(429), [GEMINI_RESERVA]: () => http(429) })
    const limit = () => workersAI(() => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons') })
    expect(await demanar(env({ AI: limit() }), p, { fer: quota.fer })).toEqual({ error: 'limit', status: 502 })
    expect(await demanar({ AI: limit() } as never, p)).toEqual({ error: 'limit', status: 502 })
    const caiguda = gemini({ [GEMINI_MODEL]: () => http(503), [GEMINI_RESERVA]: () => http(503) })
    expect(await demanar(env({ AI: limit() }), p, { fer: caiguda.fer })).toEqual({ error: 'ocupada', status: 502 })
    const altre = workersAI(() => { throw new Error('boom') })
    expect(await demanar(env({ AI: altre }), p, { fer: quota.fer })).toEqual({ error: 'ia', status: 502 })
  })
  it('sin Workers AI: Gemini solo; si se agota, «limit»', async () => {
    const quota = gemini({ [GEMINI_MODEL]: () => http(429), [GEMINI_RESERVA]: () => http(429) })
    expect(await demanar(env(), p, { fer: quota.fer })).toEqual({ error: 'limit', status: 502 })
  })
  it('respeta el presupuesto de tiempo: si el primero se come casi todo, no prueba el segundo', async () => {
    let t = 0
    const g = gemini({ [GEMINI_MODEL]: () => { t += 80_000; return http(503) }, [GEMINI_RESERVA]: () => ok('no') })
    const r = await demanar(env({ AI: workersAI(() => ({ response: 'Cloudflare' })) }), p, { fer: g.fer, ara: () => t })
    expect(g.crides).toHaveLength(1)
    expect(r).toMatchObject({ text: 'Cloudflare', font: { gemini: 'error' } })
  })
})

describe('función /api/ia', () => {
  const post = (cos: unknown, e: unknown) => onRequestPost({ request: new Request('https://x/api/ia', { method: 'POST', body: JSON.stringify(cos) }), env: e } as never) as Promise<Response>
  it('segunda barrera: correos y teléfonos no salen hacia ningún modelo', async () => {
    const fer = vi.spyOn(globalThis, 'fetch')
    const AI = workersAI(() => ({ response: 'no' }))
    for (const text of ['Escriu a nom@exemple.org', 'Telefon 600 11 22 33']) {
      const r = await post({ tasca: 'redactar', text }, env({ AI }))
      expect(r.status).toBe(422)
      expect(await r.json()).toEqual({ error: 'dades-personaus' })
    }
    expect(fer).not.toHaveBeenCalled()
    expect(AI.run).not.toHaveBeenCalled()
    fer.mockRestore()
  })
  it('sin ningún proveedor: «sense-ia»', async () => {
    expect((await post({ tasca: 'corregir', text: 'Bon dia' }, {})).status).toBe(503)
  })
  it('devuelve el texto y quién ha respondido', async () => {
    const r = await post({ tasca: 'corregir', text: 'Bon dia' }, { AI: workersAI(() => ({ response: 'Bon dia.' })) })
    expect(await r.json()).toEqual({ text: 'Bon dia.', font: { proveidor: 'cloudflare', model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast' } })
  })
})

describe('ejemplos de estilo en el contexto (decisión 0036)', () => {
  const exemples = Array.from({ length: 6 }, (_, i) => `${i + 1}. ${`Exemple fictici ${i} `.repeat(60)}`)
  const context = ['Seccion: ORTOGRAFIA.', 'Notes: escriu ben.', '', CAP_EXEMPLES, ...exemples].join('\n')
  it('Gemini recibe más contexto; Workers AI, el mismo sin pasar de 2 ejemplos y del tope de reserva', () => {
    expect(MAX_CONTEXT).toBeGreaterThan(MAX_CONTEXT_RESERVA)
    const r = contextReserva(context)
    expect(r.length).toBeLessThanOrEqual(MAX_CONTEXT_RESERVA)
    expect(r).toContain('Notes: escriu ben.')
    expect((r.match(/^\d\. /gm) ?? []).length).toBeLessThanOrEqual(2)
  })
  it('sin ejemplos, la reserva es el mismo contexto', () => expect(contextReserva('Seccion: X.')).toBe('Seccion: X.'))
  it('la petición de Workers AI usa la versión corta', async () => {
    const ai = workersAI(() => ({ response: 'Tèxte.' }))
    const pet = { ...peticio('seccio', 'nòtes', context), usuariReserva: peticio('seccio', 'nòtes', contextReserva(context)).usuari }
    await demanar({ AI: ai } as never, pet)
    const missatges = (ai.run.mock.calls[0][1] as { messages: { content: string }[] }).messages
    expect(missatges[1].content.length).toBeLessThan(pet.usuari.length)
  })
})

describe('tarea «notes» (decisión 0038)', () => {
  it('propone una nota por área con su formato y sin la regla de «non metes nòtes»', () => {
    const n = peticio('notes', 'T1 matematiques: Soent', 'Arees (identificador: nòm):\nmatematiques: Matemàtiques')
    expect(n.sistema).toContain('identificador: NOTA — rason')
    expect(n.sistema).not.toContain('ni metes nòtes')
    expect(n.sistema).toContain('salut')
    expect(n.maxTokens).toBe(600)
    expect(peticio('informe', 'x').sistema).toContain('ni metes nòtes')
  })
})
