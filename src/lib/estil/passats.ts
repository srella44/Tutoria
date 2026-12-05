// «Semblant a…» (decisión 0036): buscar alumnado de otros años por nombre, sugerir los más parecidos al alumno actual
// (similitud léxica simple, sin embeddings de pago) y preparar la adaptación de su texto con la IA: el alumno de otro
// año → [ALUMNE_A], el actual → [ALUMNE]; los nombres vuelven solo en el dispositivo. Nada de salud sale hacia la IA.
import { anonimitzarExemple } from './anonimitzar'
import { mots } from './recuperar'
import { esSalut, treireSalut } from './salut'
import { frases, plegar } from './text'
import type { AlumnePassat, TextPassat } from './tipus'

export const MARCA_PASSAT = '[ALUMNE_A]'

/** Busca por nombre (sin acentos ni mayúsculas; cada palabra escrita debe estar en el nombre). Lo más reciente primero. */
export function cercarPassats(passats: AlumnePassat[], q: string, seccio?: string): AlumnePassat[] {
  const ws = plegar(q).split(/[^a-z0-9]+/).filter(Boolean)
  return passats
    .filter((p) => (!seccio || p.seccions.some((s) => s.seccio === seccio)) && ws.every((w) => plegar(`${p.nom} ${p.curs ?? ''} ${p.classa ?? ''}`).includes(w)))
    .sort((a, b) => (b.curs ?? '').localeCompare(a.curs ?? '') || (b.trimestre ?? 0) - (a.trimestre ?? 0) || a.nom.localeCompare(b.nom))
}

/** Texto de una sección (o de todas, juntas) de un alumno de otro año. */
export const textDe = (p: AlumnePassat, seccio?: string) =>
  (seccio ? p.seccions.filter((s) => s.seccio === seccio) : p.seccions).map((s) => s.text).join('\n')

export interface Suggeriment { passat: AlumnePassat; punts: number; /** Palabras en común (como están escritas en el texto antiguo). */ claus: string[] }

/**
 * Los alumnos de otros años más parecidos al texto actual (notas, evidencias, borrador): coseno con pesos idf sobre las
 * palabras con contenido. Se enseña por qué (las palabras en común). El tutor elige siempre.
 */
export function suggerirSemblants(passats: AlumnePassat[], text: string, o: { k?: number; seccio?: string; excloure?: string } = {}): Suggeriment[] {
  const docs = passats.filter((p) => !o.excloure || (p.alumnoId !== o.excloure && p.id !== o.excloure)).map((p) => ({ p, t: textDe(p, o.seccio) })).filter((d) => d.t.trim())
  const q = mots(text)
  if (!q.size || !docs.length) return []
  const df = new Map<string, number>()
  const mDocs = docs.map((d) => { const m = mots(d.t); for (const w of m) df.set(w, (df.get(w) ?? 0) + 1); return m })
  const idf = (w: string) => Math.log(1 + docs.length / (df.get(w) ?? 1))
  const normaQ = Math.sqrt([...q].reduce((s, w) => s + idf(w) ** 2, 0))
  return docs.map((d, i) => {
    const m = mDocs[i]
    let dot = 0
    const comuns: string[] = []
    for (const w of q) if (m.has(w)) { dot += idf(w) ** 2; comuns.push(w) }
    const norma = Math.sqrt([...m].reduce((s, w) => s + idf(w) ** 2, 0))
    const punts = dot / (normaQ * norma || 1)
    const claus = comuns.sort((a, b) => idf(b) - idf(a)).slice(0, 5).map((w) => formaOriginal(d.t, w))
    return { passat: d.p, punts, claus }
  }).filter((s) => s.punts > 0).sort((a, b) => b.punts - a.punts).slice(0, o.k ?? 5)
}

/** La primera palabra del texto con esa raíz, tal como está escrita. */
function formaOriginal(text: string, arrel: string): string {
  for (const w of text.match(/\p{L}+/gu) ?? []) if (plegar(w).startsWith(arrel)) return w.toLocaleLowerCase()
  return arrel
}

/** Trozos de un texto con las frases de salud marcadas (la interfaz las resalta; nunca van a la IA). */
export function trossosSalut(text: string): { t: string; salut: boolean }[] {
  return text.split('\n').flatMap((linia, i) => [...(i ? [{ t: '\n', salut: false }] : []), ...frases(linia).map((f, j) => ({ t: (j ? ' ' : '') + f, salut: esSalut(f) }))])
}

export type Genere = 'f' | 'm'

/** Cómo se pide la concordancia de género en aranés. */
export const frasaGenere = (g?: Genere) =>
  g === 'f' ? 'Er alumne actuau ei ua alumna: hè era concordança en femenin (p. ex. «satisfèta», «atentiva», «era»).'
    : g === 'm' ? 'Er alumne actuau ei un alumne: hè era concordança en masculin (p. ex. «satisfèt», «atentiu», «eth»).'
      : 'Non se sap eth genre der alumne actuau: emplega formes neutres o damb barra («satisfèt/a»).'

export interface Adaptacio { text: string; context: string; mapa: Record<string, string>; salut: number }

/**
 * Lo que se envía para adaptar un texto de otro año al alumno actual. Ya anonimizado: el nombre del alumno antiguo →
 * [ALUMNE_A]; el actual → [ALUMNE]; otros nombres conocidos → [NÒM]. Sin frases de salud (ni del texto ni de las
 * evidencias). `mapa` devuelve [ALUMNE] (y [ALUMNE_A], si la IA lo deja) al nombre del alumno actual.
 */
export function prepararAdaptacio(o: {
  textPassat: string
  nomPassat: string
  nomActual: string
  /** Cómo se llama al alumno actual en el texto (normalmente el nombre de pila). */
  curtActual: string
  genere?: Genere
  titol: string
  evidencies: string[]
  altres: string[]
  classa?: string
}): Adaptacio {
  const s1 = treireSalut(o.textPassat)
  const a = anonimitzarExemple(s1.text, { propis: [o.nomPassat], altres: [o.nomActual, ...o.altres] })
  const text = a.text.split('[ALUMNE]').join(MARCA_PASSAT)
  let salut = s1.trets + a.salut
  const evid = o.evidencies.map((e) => {
    const s = treireSalut(e)
    salut += s.trets
    return anonimitzarExemple(s.text, { propis: [o.nomActual], altres: [o.nomPassat, ...o.altres] }).text
  }).filter((x) => x.trim())
  const context = [
    `Seccion: ${o.titol}.${o.classa ? ` Cors der alumne actuau: ${o.classa}.` : ''}`,
    `Eth tèxte ei d'un aute alumne (${MARCA_PASSAT}). Adapta-lo entar alumne actuau ([ALUMNE]): mantén era estructura, eth to e era longitud; cambia ${MARCA_PASSAT} per [ALUMNE]; cambia es fets que non corresponen damb es evidéncies der alumne actuau e trèi çò que non se pòt sostier.`,
    frasaGenere(o.genere),
    evid.length ? `Evidéncies der alumne actuau (sonque çò que i ei):\n${evid.map((e) => `• ${e}`).join('\n')}` : 'Non i a evidéncies der alumne actuau: mantén sonque çò generau e marca [PENDENT: …] çò que calgue confirmar.',
  ].join('\n')
  return { text, context, mapa: { '[ALUMNE]': o.curtActual, [MARCA_PASSAT]: o.curtActual }, salut }
}

/** Alumno de Tutoria con el mismo nombre (nombre de pila y un apellido, o el nombre completo). */
export function alumneDeNom<T extends { id: string; nombre: string; apellidos: string }>(nom: string, alumnos: T[]): T | undefined {
  const ws = new Set(plegar(nom).split(/[^a-z]+/).filter((w) => w.length >= 2))
  const candidats = alumnos.filter((a) => {
    const pila = plegar(a.nombre).split(/[^a-z]+/).filter(Boolean)
    const cognoms = plegar(a.apellidos).split(/[^a-z]+/).filter((w) => w.length >= 2)
    return pila.every((w) => ws.has(w)) && (cognoms.length === 0 || cognoms.some((w) => ws.has(w)))
  })
  return candidats.length === 1 ? candidats[0] : undefined
}

export type { TextPassat }
