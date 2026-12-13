// Ayuda de IA (Fase 5, decisiones 0028 y 0033). Primero Google Gemini (plan gratuito de AI Studio, si hay
// GEMINI_API_KEY) y, si no responde, Workers AI de Cloudflare (plan gratuito). Nunca de pago (decisión 0033).
// Solo recibe texto ya anonimizado y revisado por el tutor en el dispositivo. No guarda nada.
// La IA ordena y redacta lo escrito: no inventa, no evalúa, no diagnostica (principio 2).
// Protegida por Cloudflare Access como el resto de /api.

interface Env { AI?: Ai; IA_MODEL?: string; GEMINI_API_KEY?: string; GEMINI_MODEL?: string }

export type Tasca = 'corregir' | 'redactar' | 'informe' | 'resumir' | 'revisar' | 'punts' | 'ordre' | 'seccio' | 'acta' | 'adaptar' | 'estil' | 'notes'
// Modelo por defecto (decisión 0032: se mantiene tras compararlo; el mejor aranés probado). IA_MODEL permite probar,
// SIN tocar código, otro modelo de la asignación gratuita; solo de esta lista, para no gastar neuronas de más por error.
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const MODELS_PERMESI = new Set([MODEL, '@cf/google/gemma-3-12b-it', '@cf/mistralai/mistral-small-3.1-24b-instruct', '@cf/openai/gpt-oss-20b'])
// Tope de salida por tarea: la salida es lo que más neuronas gasta (decisión 0032).
const MAX_TOKENS: Record<string, number> = { seccio: 500, informe: 900, resumir: 500, punts: 400, ordre: 400, revisar: 600, acta: 500, adaptar: 700, estil: 800, notes: 600 }
const MAX = 6000
// Contexto (decisión 0036): con ejemplos de estilo y guía cabe más para Gemini; Workers AI recibe menos (ver `contextReserva`).
export const MAX_CONTEXT = 9000
export const MAX_CONTEXT_RESERVA = 4500
/** Cabecera del bloque de ejemplos de estilo en el contexto (la pone el dispositivo). */
export const CAP_EXEMPLES = 'Exemples der estil deth tutor (non còpies eth contengut):'
const json = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), { status, headers: { 'content-type': 'application/json' } })

const ARANES = `Escriu sempre en aranés dera Val d'Aran (normativa der Institut d'Estudis Aranesi), non en catalan, castelhan ni occitan generau.
Formes de referéncia (glossari de Prètzhèt Digitau): eth/era/es (articles), deth/dera/des, ath/ara/as, damb, aguest/aguesta, sonque, entà, dempús, aué, deman, veir, gésser (ges, gesserà), ahíger, trèir, eliminar, enregistrar, brolhon, hèsta, hèt, compde, taula, colomna, capçalera, contrasenha, corrèu electronic, amassada, familha, alumne/alumna, mèstre/mèstra. Non: apondre, escafar, après, festiu, surt, eixir, fet, tabla, entèsta, compte, véder.
Evita aguesti catalanismes e castelhanismes: «Ath delà» (en sòn lòc: «A mès»), «Atau meteis» («Tanben»), «Encoratjatz» («Animatz»), «Cordialament» (arren), «fet» o «fèt» («hèt»), «véder» («veir»), «pantalla» («pantalha»), «descarregar» («baishar»).
Es marques entre claudàtors ([ALUMNE 1], [ALUMNE], [ALUMNE_A], [NÒM], [FAMILHA 1], [PROFESSIONAU 1], [MÈSTRE], [TELEFÒN], [CORRÈU]) son noms amagats: copia-les exactament, sense cambiar-les ni traduir-les.`

const LIMITS = `Regles: non inventes fets, dates, noms ni acòrds que non i sigan en tèxte. Non evalues ni diagnostiques ni metes nòtes. Se manque ua informacion importanta, non l'inventes: marca-la damb [PENDENT: ...].
Respon sonque damb eth tèxte resultant, sense introduccions, salutacions, formules de comiat ni comentaris.`
const LIMITS_NOTES = `Règles: era prepausa ei orientativa e eth tutor decidís. Non inventes hèts ne nòms. Non diagnostiques. Respon sonque damb es linhes demanades, sense introduccions ne comentaris.`

// Objectiu (Sergio): era IA non a de copiar eth sòn estil, a d'ajudar a hèr es documents MELHORS.
const MELHORAR = `Objectiu: deishar eth document melhor qu'eth originau, non sonque mès net:
- Lengua: trèi es interferéncies de catalan e castelhan (p. ex. «treball», «mestre», «dyslexia», «Mates» → trabalh, mèstre, dislexia, Matematiques) e es abreviatures e sigles sense explicar.
- To objectiu e descriptiu: cambia es jutjaments e etiquetes («vago», «molt dolent», «0 comprenença») per fets observables («li còste acabar es ahèrs», «a dificultats de comprenença lectora»).
- Acòrds utils: cada acòrd damb qui eth hè e quan se revise; se non i ei, ahíg [PENDENT: responsable] o [PENDENT: data de seguiment].
- Ordre clar: fets tractadi, acòrds, seguiment. Frases cortes.`

const INSTRUCCIONS: Record<Tasca, string> = {
  corregir: `Corregís era ortografia, era gramatica e eth vocabulari deth tèxte en aranés, e trèi es interferéncies d'autes lengües. Mantén eth sens, er orde e era longitud; non ahíges arren.`,
  redactar: `Passa aguestes nòtes preses ath vòl a un tèxte d'acta clar e professionau, en tèrç persona e en passat quan correspon. Mantén toti es punts e es acòrds que i son.\n${MELHORAR}`,
  informe: `Redacta un informe trimestrau entara familha a partir des observacions e des evidéncies de Scenaris (es frases de referéncia son sonque inspiracion). Estructura: prumèr es punts fòrts, dempús es aspèctes a melhorar dits en positiu, e enquia 2-3 consells concrets entà casa. To pròche, sense tecnicismes ni etiquetes. Sonque çò que diden es observacions e es evidéncies.
Evidéncies de Scenaris: «Punts fòrts» son indicadors avaloradi a 3-4 e «A trabalhar» a 1-2. Di-les damb paraules de familha (non copies eth codi ni eth nivèu numeric) e non ahíges indicadors, escenaris ni comentaris que non i sigan. Se un bloc non a evidéncies, non ne parles.
Exemple (fictici) d'estil:
Entrada: «• Scenaris (Prumèr trimestre): Era hèsta deth vilatge (torn 1).
• Rubrica de Scenaris, per blòc:
- Comunicacion: punts fòrts: exprimís es sues idèes damb claretat.
- Autonomia: a trabalhar: organizar eth sòn trabalh.»
Sortida: «[ALUMNE 1] a participat damb ganes en escenari dera hèsta deth vilatge. Exprimís es sues idèes damb claretat. Aguest trimestre seguiram trabalhant entà qu'organize eth sòn trabalh de forma mès autonòma. A casa podetz ajudar-lo a preparar eth material deth dia de dempús.»
\n${MELHORAR}`,
  acta: `Redacta eth tèxte indicat en contèxte entara acta dera session d’avaloracion. Pòt èster eth paragraf deth grop o era observacion d’un alumne. Basa-te enes nòtes deth tèxte e en materiau de supòrt. Escriu en tresau persona, damb un ton objectiu e professionau e damb frases cuertes. Includís sonque hèts observables e acòrds de trabalh. Non inventes hèts e non i metes donades de salut, diagnostics o servicis. Utiliza es exemples d’estil sonque entà imitar eth ton.`,
  adaptar: `Eth tèxte ei un comentari sus un aute alumne d’un aute an. Adapta-lo entar alumne actuau en tot tier en compde eth contèxte. Consèrva era estructura, eth ton e era longada deth tèxte. Substituís [ALUMNE_A] per [ALUMNE]. Hè a concordar es adjectius e es participis damb eth genre indicat. Modifica o elimina es hèts que non se corresponen damb es evidéncies der alumne actuau. Non i metes cap de hèt que non cònste enes evidéncies.`,
  notes: `Eth tèxte recuelh es evidéncies anonimizades d’un alumne deth cors actuau (mèrques d’avaloracion, rubriques e comentaris). En contèxte i a era lista des airaus damb er identificador de cada un. Prepausa ua qualificacion finau orientativa entà cada airau segontes era escala NA (No assoliment), AS (Assoliment satisfactori), AN (Assoliment notable), AE (Assoliment excel·lent). Escriu SONQUE ua linha per airau en aguest format exacte: «identificador: NOTA — rason cuerta (maxim 15 paraules)». Se non i a pro evidéncies entà un airau, escriu «identificador: — — sense pro evidéncies». Basa-te sonque enes evidéncies. Non inventes hèts. Evita tota mencion de donades de salut, diagnostics o servicis.`,
  estil: `Eth tèxte conten exemples d’informes anonimizadi qu’a escrit eth madeish tutor. Escriu en aranés ua guida d’estil de 220 paraules coma maxim entà que d’auti tèxtes agen eth madeish estil qu’es deth tutor. Descriu eth ton, era persona gramaticau, era longada abituau de cada seccion, com comence e acabe es informes, quines expressions repetís e çò qu’evite. Non còpies frases sanceres, contenguts referidi as alumnes, nòms ne mèrques.`,
  seccio: `Redacta era seccion indicada en contèxte d'un informe trimestrau qualitatiu, a partir des nòtes deth tèxte (eth material de supòrt e es exemples d'estil son sonque ajuda). Respècta era persona e eth format indicadi en contèxte. To pròche e positiu, sense tecnicismes, sense nivèus numerics ni etiquetes. Sonque çò que diden es nòtes e eth material: non inventes fets.\n${MELHORAR}`,
  resumir: `Hè un resumit cort (3-5 punts) deth tèxte, damb es acòrds (qui e quan) e es causes de seguiment.`,
  punts: `Eth tèxte ei eth registre recent d'un alumne (observacions, incidéncies, comunicacions, avaloracions, amassades anteriores e acòrds pendents). Prepausa entre 4 e 6 punts a tractar ena amassada (damb era familha, er EAP o es professionaus, segons eth tipe deth context). Un punt per linha, numerat, cada un cort (maxim 15 paraules). Comence per un aspècte positiu, inclòu eth seguiment des acòrds pendents e acabe damb un punt d'acòrds e prepauses. Basa't sonque en registre (se ei buit, prepausa ua estructura basica entath tipe d'amassada indicat en context); non repetisques es punts ja previstos.`,
  ordre: `Prepausa er orde deth dia d'ua session de centre (Claustre, Cicle, Mentoria…) a partir des sessions anteriores e des ahèrs pendents (pòt èster buit: alavetz prepausa ua estructura basica). Entre 5 e 8 punts, numeradi, cada un cort. Comence per «Aprobacion dera acta dera amassada anteriora» se i a sessions anteriores, inclòu eth seguiment des ahèrs pendents e acabe damb «Torn dubèrt de paraules». Non repetisques es punts ja previstos.`,
  revisar: `Non tornes a escríuer eth tèxte. Dona ua lista corta (maxim 6 punts) de suggeriments concrets entà melhorar-lo: informacion que manque (responsables, dates, acòrds), frases subjectives o etiquetes a cambiar e com, interferéncies de lengua, e se i a dades massa sensibles entà un document compartit.`,
}

// ── Proveedores (decisión 0033) ───────────────────────────────────────────────────────────────────────────────
// Gemini por su punto compatible con OpenAI. Solo modelos con cuota gratuita (probados el 04/12/2026); GEMINI_MODEL
// permite elegir otro de esta lista sin tocar código. El proyecto de Google NUNCA debe tener facturación.
export const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
export const GEMINI_MODEL = 'gemini-4-hydrogen'
export const GEMINI_RESERVA = 'gemini-3.5-flash'
const GEMINI_PERMESI = new Set([GEMINI_MODEL, GEMINI_RESERVA, 'gemini-3.8-flash'])
// Son modelos «que piensan»: max_tokens cuenta también el razonamiento, así que se da margen (gratis) sobre el tope
// visible de cada tarea y se pide razonamiento bajo. Sin margen, la respuesta visible llegaba cortada.
const RAONAMENT = 7000
// Límites de tiempo: una llamada como mucho 60 s y Gemini en total 90 s, para que siempre quede turno a Workers AI.
export const GEMINI_TEMPS = 60_000
export const GEMINI_PRESSUPOST = 90_000
const TEMPS_MINIM = 15_000

/** Por qué no ha respondido un modelo de Gemini. */
export type Fallada = 'quota' | 'servidor' | 'temps' | 'buida' | 'tallada' | 'model'
type Resultat = { text: string } | { fallada: Fallada }

export function modelsGemini(env: Pick<Env, 'GEMINI_MODEL'>): string[] {
  const triat = env.GEMINI_MODEL && GEMINI_PERMESI.has(env.GEMINI_MODEL) ? env.GEMINI_MODEL : GEMINI_MODEL
  return [...new Set([triat, GEMINI_RESERVA])]
}

/** Lee la respuesta (formato OpenAI) de Gemini: vacía o cortada por el tope cuentan como fallo. */
export function llegirGemini(d: unknown): Resultat {
  const c = (d as { choices?: { message?: { content?: unknown }; finish_reason?: string }[] })?.choices?.[0]
  if (c?.finish_reason === 'length') return { fallada: 'tallada' }
  const text = typeof c?.message?.content === 'string' ? c.message.content.trim() : ''
  if (!text || (c?.finish_reason && c.finish_reason !== 'stop')) return { fallada: 'buida' }
  return { text }
}

export function falladaHttp(status: number): Fallada {
  return status === 429 ? 'quota' : status >= 500 ? 'servidor' : 'model'
}

export interface Peticio {
  sistema: string
  usuari: string
  /** Para Workers AI (reserva): el mismo mensaje con menos ejemplos de estilo (decisión 0036). */
  usuariReserva?: string
  maxTokens: number
  temperatura: number
}

/**
 * Contexto para Workers AI: del bloque de ejemplos de estilo deja los 2 primeros y lo recorta todo a
 * MAX_CONTEXT_RESERVA (Gemini recibe el contexto entero).
 */
export function contextReserva(context: string, n = 2): string {
  const linies = context.split('\n')
  const i = linies.findIndex((l) => l.trim() === CAP_EXEMPLES)
  if (i >= 0) {
    let j = i + 1
    let vistos = 0
    const fora: number[] = []
    for (; j < linies.length && linies[j].trim(); j++) {
      if (/^\d+\.\s/.test(linies[j])) vistos++
      if (vistos > n) fora.push(j)
    }
    for (const k of fora.reverse()) linies.splice(k, 1)
  }
  return linies.join('\n').slice(0, MAX_CONTEXT_RESERVA)
}

async function cridarGemini(model: string, clau: string, p: Peticio, temps: number, fer: typeof fetch): Promise<Resultat> {
  try {
    const r = await fer(GEMINI_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${clau}` },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: p.sistema }, { role: 'user', content: p.usuari }],
        max_tokens: p.maxTokens + RAONAMENT,
        temperature: p.temperatura,
        reasoning_effort: 'low',
      }),
      signal: AbortSignal.timeout(temps),
    })
    if (!r.ok) return { fallada: falladaHttp(r.status) }
    return llegirGemini(await r.json().catch(() => null))
  } catch {
    return { fallada: 'temps' }
  }
}

/** Qué ha respondido: lo ve el tutor como una nota discreta («Gemini», «Cloudflare (Gemini sense quòta aué)»). */
export interface Font { proveidor: 'gemini' | 'cloudflare'; model: string; /** Solo si Gemini estaba configurado y no respondió. */ gemini?: 'quota' | 'error' }
export type Resposta = { text: string; font: Font } | { error: string; status: number }

/**
 * Cadena de proveedores: cada modelo de Gemini (si hay clave) y, al final, Workers AI.
 * «limit» (la cola espera a mañana) solo cuando TODO está agotado: Gemini sin cuota (o sin clave) y Workers AI en su
 * límite. Si Gemini falló por otro motivo, «ocupada» (se puede reintentar enseguida).
 */
export async function demanar(env: Env, p: Peticio, o: { fer?: typeof fetch; ara?: () => number } = {}): Promise<Resposta> {
  const fer = o.fer ?? fetch
  const ara = o.ara ?? Date.now
  const fallades: Fallada[] = []
  if (env.GEMINI_API_KEY) {
    const fi = ara() + GEMINI_PRESSUPOST
    for (const model of modelsGemini(env)) {
      const queda = fi - ara()
      if (queda < TEMPS_MINIM) break
      const r = await cridarGemini(model, env.GEMINI_API_KEY, p, Math.min(GEMINI_TEMPS, queda), fer)
      if ('text' in r) return { text: r.text, font: { proveidor: 'gemini', model } }
      fallades.push(r.fallada)
    }
  }
  const geminiAgotat = fallades.every((f) => f === 'quota')
  const gemini: Font['gemini'] = env.GEMINI_API_KEY ? (fallades.length && geminiAgotat ? 'quota' : 'error') : undefined
  if (!env.AI) return env.GEMINI_API_KEY ? { error: geminiAgotat ? 'limit' : 'ocupada', status: 502 } : { error: 'sense-ia', status: 503 }
  const model = env.IA_MODEL && MODELS_PERMESI.has(env.IA_MODEL) ? env.IA_MODEL : MODEL
  try {
    const r = await env.AI.run(model as Parameters<Ai['run']>[0], {
      messages: [{ role: 'system', content: p.sistema }, { role: 'user', content: p.usuariReserva ?? p.usuari }],
      max_tokens: p.maxTokens,
      temperature: p.temperatura,
    }) as unknown as { response?: string }
    const text = (r?.response ?? '').trim()
    if (!text) return { error: 'buida', status: 502 }
    return { text, font: { proveidor: 'cloudflare', model, ...(gemini ? { gemini } : {}) } }
  } catch (e) {
    const missatge = e instanceof Error ? e.message : ''
    if (!/limit|quota|neuron|429/i.test(missatge)) return { error: 'ia', status: 502 }
    return { error: geminiAgotat ? 'limit' : 'ocupada', status: 502 }
  }
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.AI && !env.GEMINI_API_KEY) return json({ error: 'sense-ia' }, 503)
  let cos: { tasca?: Tasca; text?: string; context?: string }
  try { cos = await request.json<typeof cos>() } catch { return json({ error: 'peticion' }, 400) }
  const tasca = cos.tasca && cos.tasca in INSTRUCCIONS ? cos.tasca : null
  const text = (cos.text ?? '').trim()
  const context = (cos.context ?? '').trim().slice(0, MAX_CONTEXT)
  if (!tasca || !text) return json({ error: 'peticion' }, 400)
  if (text.length > MAX) return json({ error: 'massa-long' }, 413)
  // Segunda barrera: si algo se escapó de la anonimización del dispositivo, no sale hacia ningún modelo.
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(text + context) || /(?:\d[\s.-]?){9,}/.test(text + context)) return json({ error: 'dades-personaus' }, 422)
  const r = await demanar(env, { ...peticio(tasca, text, context), usuariReserva: peticio(tasca, text, contextReserva(context)).usuari })
  return 'text' in r ? json(r) : json({ error: r.error }, r.status)
}

/** Mensajes y topes de una tarea (el mismo prompt para Gemini y Workers AI). */
export function peticio(tasca: Tasca, text: string, context = ''): Peticio {
  return {
    // «notes» sí propone una calificación (orientativa, decisión 0038): no lleva la regla de «non metes nòtes».
    sistema: [ARANES, INSTRUCCIONS[tasca], tasca === 'notes' ? LIMITS_NOTES : LIMITS].join('\n\n'),
    usuari: context ? `Context:\n${context}\n\nTèxte:\n${text}` : text,
    maxTokens: MAX_TOKENS[tasca] ?? 1500,
    temperatura: tasca === 'corregir' ? 0.1 : 0.3,
  }
}
