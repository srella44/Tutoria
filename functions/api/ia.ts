// Ayuda de IA (Fase 5, decisión 0028) con Workers AI de Cloudflare (plan gratuito, sin cuotas).
// Solo recibe texto ya anonimizado y revisado por el tutor en el dispositivo. No guarda nada.
// La IA ordena y redacta lo escrito: no inventa, no evalúa, no diagnostica (principio 2).
// Protegida por Cloudflare Access como el resto de /api.

interface Env { AI?: Ai; IA_MODEL?: string }

type Tasca = 'corregir' | 'redactar' | 'informe' | 'resumir' | 'revisar' | 'punts' | 'ordre'
// Modelo por defecto (decisión 0032: se mantiene tras compararlo; el mejor aranés probado). IA_MODEL permite probar,
// SIN tocar código, otro modelo de la asignación gratuita; solo de esta lista, para no gastar neuronas de más por error.
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const MODELS_PERMESI = new Set([MODEL, '@cf/google/gemma-3-12b-it', '@cf/mistralai/mistral-small-3.1-24b-instruct', '@cf/openai/gpt-oss-20b'])
// Tope de salida por tarea: la salida es lo que más neuronas gasta (decisión 0032).
const MAX_TOKENS: Record<string, number> = { informe: 900, resumir: 500, punts: 400, ordre: 400, revisar: 600 }
const MAX = 6000
const json = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), { status, headers: { 'content-type': 'application/json' } })

const ARANES = `Escriu sempre en aranés dera Val d'Aran (normativa der Institut d'Estudis Aranesi), non en catalan, castelhan ni occitan generau.
Formes de referéncia (glossari de Prètzhèt Digitau): eth/era/es (articles), deth/dera/des, ath/ara/as, damb, aguest/aguesta, sonque, entà, dempús, aué, deman, veir, gésser (ges, gesserà), ahíger, trèir, eliminar, enregistrar, brolhon, hèsta, hèt, compde, taula, colomna, capçalera, contrasenha, corrèu electronic, amassada, familha, alumne/alumna, mèstre/mèstra. Non: apondre, escafar, après, festiu, surt, eixir, fet, tabla, entèsta, compte, véder.
Es marques entre claudàtors ([ALUMNE 1], [FAMILHA 1], [PROFESSIONAU 1], [MÈSTRE], [TELEFÒN], [CORRÈU]) son noms amagats: copia-les exactament, sense cambiar-les ni traduir-les.`

const LIMITS = `Regles: non inventes fets, dates, noms ni acòrds que non i sigan en tèxte. Non evalues ni diagnostiques ni metes nòtes. Se manque ua informacion importanta, non l'inventes: marca-la damb [PENDENT: ...].
Respon sonque damb eth tèxte resultant, sense introduccions ni comentaris.`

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
  resumir: `Hè un resumit cort (3-5 punts) deth tèxte, damb es acòrds (qui e quan) e es causes de seguiment.`,
  punts: `Eth tèxte ei eth registre recent d'un alumne (observacions, incidéncies, comunicacions, avaloracions, amassades anteriores e acòrds pendents). Prepausa entre 4 e 6 punts a tractar ena amassada (damb era familha, er EAP o es professionaus, segons eth tipe deth context). Un punt per linha, numerat, cada un cort (maxim 15 paraules). Comence per un aspècte positiu, inclòu eth seguiment des acòrds pendents e acabe damb un punt d'acòrds e prepauses. Basa't sonque en registre (se ei buit, prepausa ua estructura basica entath tipe d'amassada indicat en context); non repetisques es punts ja previstos.`,
  ordre: `Prepausa er orde deth dia d'ua session de centre (Claustre, Cicle, Mentoria…) a partir des sessions anteriores e des ahèrs pendents (pòt èster buit: alavetz prepausa ua estructura basica). Entre 5 e 8 punts, numeradi, cada un cort. Comence per «Aprobacion dera acta dera amassada anteriora» se i a sessions anteriores, inclòu eth seguiment des ahèrs pendents e acabe damb «Torn dubèrt de paraules». Non repetisques es punts ja previstos.`,
  revisar: `Non tornes a escríuer eth tèxte. Dona ua lista corta (maxim 6 punts) de suggeriments concrets entà melhorar-lo: informacion que manque (responsables, dates, acòrds), frases subjectives o etiquetes a cambiar e com, interferéncies de lengua, e se i a dades massa sensibles entà un document compartit.`,
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.AI) return json({ error: 'sense-ia' }, 503)
  let cos: { tasca?: Tasca; text?: string; context?: string }
  try { cos = await request.json<typeof cos>() } catch { return json({ error: 'peticion' }, 400) }
  const tasca = cos.tasca && cos.tasca in INSTRUCCIONS ? cos.tasca : null
  const text = (cos.text ?? '').trim()
  const context = (cos.context ?? '').trim().slice(0, 5000)
  if (!tasca || !text) return json({ error: 'peticion' }, 400)
  if (text.length > MAX) return json({ error: 'massa-long' }, 413)
  // Segunda barrera: si algo se escapó de la anonimización del dispositivo, no sale hacia el modelo.
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(text + context) || /(?:\d[\s.-]?){9,}/.test(text + context)) return json({ error: 'dades-personaus' }, 422)
  const sistema = [ARANES, INSTRUCCIONS[tasca], LIMITS].join('\n\n')
  const usuari = context ? `Context:\n${context}\n\nTèxte:\n${text}` : text
  try {
    const model = env.IA_MODEL && MODELS_PERMESI.has(env.IA_MODEL) ? env.IA_MODEL : MODEL
    const r = await env.AI.run(model as Parameters<Ai['run']>[0], {
      messages: [{ role: 'system', content: sistema }, { role: 'user', content: usuari }],
      max_tokens: MAX_TOKENS[tasca] ?? 1500,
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
