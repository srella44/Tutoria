// Ayuda de IA (Fase 5, decisión 0028) con Workers AI de Cloudflare (plan gratuito, sin cuotas).
// Solo recibe texto ya anonimizado y revisado por el tutor en el dispositivo. No guarda nada.
// La IA ordena y redacta lo escrito: no inventa, no evalúa, no diagnostica (principio 2).
// Protegida por Cloudflare Access como el resto de /api.

interface Env { AI?: Ai }

type Tasca = 'corregir' | 'redactar' | 'informe' | 'resumir'
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const MAX = 6000
const json = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), { status, headers: { 'content-type': 'application/json' } })

const ARANES = `Escriu sempre en aranés dera Val d'Aran (normativa der Institut d'Estudis Aranesi), non en catalan, castelhan ni occitan generau.
Formes de referéncia: eth/era/es (articles), deth/dera/des, ath/ara/as, damb, aguest/aguesta, sonque, entà, dempús, aué, ahíger, trèir, enregistrar, brolhon, amassada, familha, alumne/alumna, mèstre/mèstra.
Es marques entre claudàtors ([ALUMNE 1], [FAMILHA 1], [PROFESSIONAU 1], [MÈSTRE], [TELEFÒN], [CORRÈU]) son noms amagats: copia-les exactament, sense cambiar-les ni traduir-les.`

const LIMITS = `Regles: non inventes fets, dates, noms ni acòrds que non i sigan en tèxte. Non evalues ni diagnostiques ni metes nòtes. Se quauquarren non ei clar, deisha-lo coma ei.
Respon sonque damb eth tèxte resultant, sense introduccions ni comentaris.`

const INSTRUCCIONS: Record<Tasca, string> = {
  corregir: `Corregís era ortografia, era gramatica e eth vocabulari deth tèxte en aranés. Mantén eth sens, er orde e era longitud; non ahíges arren.`,
  redactar: `Passa aguestes nòtes preses ath vòl a un tèxte clar e formau entà ua acta d'amassada: frases completes, en tèrç persona e en passat quan correspon. Mantén toti es punts e es acòrds que i son, en madeish orde.`,
  informe: `Redacta un paragraf d'informe trimestrau entara familha a partir des observacions e des frases de referéncia. To positiu e respectuós, concret. Sonque çò que diden es observacions: non ahíges capacitats, dificultats ni nòtes que non i sigan.`,
  resumir: `Hè un resumit cort (3-5 punts) deth tèxte, damb es acòrds e es causes de seguiment.`,
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.AI) return json({ error: 'sense-ia' }, 503)
  let cos: { tasca?: Tasca; text?: string; context?: string }
  try { cos = await request.json<typeof cos>() } catch { return json({ error: 'peticion' }, 400) }
  const tasca = cos.tasca && cos.tasca in INSTRUCCIONS ? cos.tasca : null
  const text = (cos.text ?? '').trim()
  const context = (cos.context ?? '').trim().slice(0, 2000)
  if (!tasca || !text) return json({ error: 'peticion' }, 400)
  if (text.length > MAX) return json({ error: 'massa-long' }, 413)
  // Segunda barrera: si algo se escapó de la anonimización del dispositivo, no sale hacia el modelo.
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(text + context) || /(?:\d[\s.-]?){9,}/.test(text + context)) return json({ error: 'dades-personaus' }, 422)
  const sistema = [ARANES, INSTRUCCIONS[tasca], LIMITS].join('\n\n')
  const usuari = context ? `Context:\n${context}\n\nTèxte:\n${text}` : text
  try {
    const r = await env.AI.run(MODEL, {
      messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuari }],
      max_tokens: 1500,
      temperature: tasca === 'corregir' ? 0.1 : 0.3,
    }) as unknown as { response?: string }
    const resposta = (r.response ?? '').trim()
    if (!resposta) return json({ error: 'buida' }, 502)
    return json({ text: resposta })
  } catch (e) {
    const missatge = e instanceof Error ? e.message : ''
    return json({ error: /limit|quota|neuron|429/i.test(missatge) ? 'limit' : 'ia' }, 502)
  }
}
