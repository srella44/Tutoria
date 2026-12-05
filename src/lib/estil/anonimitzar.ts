// Anonimización de los ejemplos de estilo ANTES de guardarlos (decisión 0036). Más estricta que la de la IA (0028):
// - el nombre del alumno del documento → [ALUMNE]; los demás nombres conocidos y los nombres probables → [NÒM];
// - se quitan las frases de salud y servicios, las fechas, los números de faltas, correos, teléfonos y documentos.
// Nombres probables: palabras en mayúscula que no salen nunca en minúscula en el resto de documentos importados
// (el «vocabulario» del lote) y que no son nombres permitidos (lugares, áreas, escenarios…). Heurística conservadora:
// ante la duda se cambia por [NÒM]. El tutor lo revisa antes de guardar.
import { ESCENARIS } from '../rubriquesWord'
import { treireSalut } from './salut'
import { esMajuscules, paraules, plegar, plegarIgual } from './text'

export const MARCA_ALUMNE = '[ALUMNE]'
export const MARCA_NOM = '[NÒM]'

export interface OpcionsAnonim {
  /** Nombre del alumno del documento (fichero, «Nòm:», fila del acta): → [ALUMNE]. */
  propis: string[]
  /** Otros nombres conocidos (alumnado de todos los cursos, familias, profesionales, tutor, nombres del lote): → [NÒM]. */
  altres: string[]
  /** Palabras (plegadas) vistas en minúscula en el lote: una palabra en mayúscula que no está aquí es un nombre probable. */
  vocabulari?: Set<string>
}

export interface ResultatAnonim {
  text: string
  /** Nombres conocidos cambiados. */
  noms: number
  /** Nombres probables (heurística) cambiados. */
  dubtes: number
  /** Frases de salud quitadas. */
  salut: number
  /** Fechas, números de faltas, correos, teléfonos y documentos quitados. */
  dades: number
}

const PARTICULES = new Set(['de', 'del', 'dera', 'deth', 'des', 'la', 'las', 'los', 'el', 'i', 'y', 'e', 'da', 'das', 'do', 'dos', 'van', 'von', 'der', 'di', 'du', 'le'])

/** Palabras con mayúscula que no son nombres de personas (o que lo son de personajes públicos de Scenaris). */
const PERMESES = new Set([
  'aran', 'val', 'vielha', 'mijaran', 'garona', 'lleida', 'catalonha', 'catalunya', 'cataluna', 'espanha', 'espana', 'franca', 'occitania', 'europa',
  'barcelona', 'tolosa', 'pirineus', 'pireneus', 'naut', 'baish', 'arties', 'les', 'bossost', 'salardu', 'escola', 'garona',
  'aranes', 'occitan', 'catalan', 'catala', 'castelhan', 'castella', 'angles', 'frances', 'matematiques', 'musica', 'plastica', 'scenaris', 'exploramat',
  'projecte', 'educacion', 'fisica', 'ambit', 'expression', 'escrita', 'comprenenca', 'lectora', 'comunicacion', 'orau', 'ortografia',
  'nadau', 'carnaval', 'pasqua', 'sant', 'santa', 'tots', 'sants', 'halloween', 'castanhada', 'castanyada',
  'google', 'classroom', 'chromebook', 'canva', 'scratch', 'kahoot', 'ipad', 'tic', 'lego', 'microbit', 'tinkercad', 'genially', 'padlet',
  'dilus', 'dimars', 'dimecres', 'dijaus', 'diuendres', 'dissabte', 'dimenge',
  ...ESCENARIS.flatMap((e) => plegar(e).split(/\s+/)),
])

/** Palabras frecuentes que pueden ir en mayúscula al principio de frase (cuando no hay vocabulario del lote). */
const COMUNS = new Set(('a aguest aguesta aguesti aguestes ath ara as auem an ei es era eth en ena enes entà tanben totun mès mes pòc forca fòrça plan molt '
  + 'cada quan quauque coma ja encara sap pòt pot è sò so me mos li les lo la que se si non i damb dempús abans aué deman tostemp soent a viatges '
  + 'trabalha participe mòstre demostre demòstre gaudís cau ditz hè hèsque ère son seguís continue contunhe aprén aprenen mira muestra '
  + 'en ua un uns unes aguestes açò aciu aquiu alavetz donc pr ath prumèr prumèra dusau darrèr darrèra fin finau bon bona bèth bèra '
  + 'per entad pendent durant dempús tant tan fòrt molt òc òc. tanben enguan aguest trimèstre cors era sua sues eth sòn sons es sòns '
  + 'felicitats felicitacions animatz animam enhorabona endavant ànims anims bravo plan ben totes toti tota tot').split(/\s+/).map(plegar))

/** Diminutivos habituales (forma corta → nombres). */
const DIMINUTIUS: Record<string, string[]> = {
  alex: ['alejandro', 'alexandre', 'alexis', 'alexandra', 'alejandra'], pep: ['josep'], quim: ['joaquim'], xavi: ['xavier'], dani: ['daniel', 'daniela'],
  guille: ['guillermo', 'guillem'], nacho: ['ignacio'], rafa: ['rafael'], edu: ['eduard', 'eduardo'], fran: ['francisco', 'francesc'], paco: ['francisco'],
  pepe: ['jose'], lola: ['dolores'], nuri: ['nuria'], cris: ['cristina', 'cristian', 'christian'], vicky: ['victoria'], santi: ['santiago'],
  javi: ['javier'], jordi: ['jorge'], manu: ['manuel', 'manuela'], migue: ['miguel'], toni: ['antonio', 'antoni'], tete: ['teresa'], isa: ['isabel'],
}

export interface FormaNom { forma: string; marca: string; /** Solo si en el texto empieza en mayúscula. */ majuscula: boolean }

/** Formas de un nombre: completo, cada palabra, pares seguidos, diminutivos y principios del nombre (≥ 3 letras). */
export function formesDeNom(nom: string, marca: string, vocabulari?: Set<string>): FormaNom[] {
  const net = nom.replace(/[(),.;:«»"]/g, ' ').replace(/\s+/g, ' ').trim()
  const parts = net.split(' ').filter((p) => p.length >= 2 && !PARTICULES.has(plegar(p)))
  const out = new Map<string, FormaNom>()
  const comuna = (f: string) => COMUNS.has(f) || PERMESES.has(f) || !!vocabulari?.has(f)
  const afegir = (f: string, majuscula = false) => {
    const k = plegar(f)
    if (k.replace(/[^a-z]/g, '').length < 3) return
    const prev = out.get(k)
    const m = majuscula || comuna(k)
    if (!prev || (prev.majuscula && !m)) out.set(k, { forma: k, marca, majuscula: m })
  }
  if (parts.length) afegir(parts.join(' '))
  for (const p of parts) for (const q of p.split(/[-‐]/)) afegir(q)
  for (const p of parts) afegir(p)
  for (let i = 0; i + 1 < parts.length; i++) afegir(`${parts[i]} ${parts[i + 1]}`)
  const pila = parts[0] ? plegar(parts[0]) : ''
  if (pila.length >= 5) for (let n = 3; n < pila.length; n++) afegir(pila.slice(0, n), true)
  for (const [curt, llargs] of Object.entries(DIMINUTIUS)) if (llargs.includes(pila)) afegir(curt, true)
  return [...out.values()]
}

const LIMIT_ESQ = /[\p{L}\p{N}]/u

/** Cambia las formas de nombre en el texto (las más largas primero, sin solaparse). */
function cambiarNoms(text: string, formes: FormaNom[]): { text: string; n: number } {
  const plegat = plegarIgual(text)
  // Las marcas ya puestas ([ALUMNE], [DATA]…) no se tocan.
  const trossos: { a: number; b: number; marca: string }[] = [...text.matchAll(/\[[A-ZÀ-ÝÒ ]+\]/gu)].map((m) => ({ a: m.index, b: m.index + m[0].length, marca: m[0] }))
  const ocupat = (a: number, b: number) => trossos.some((t) => a < t.b && b > t.a)
  for (const f of [...formes].sort((x, y) => y.forma.length - x.forma.length)) {
    let i = plegat.indexOf(f.forma)
    while (i >= 0) {
      const j = i + f.forma.length
      const ok = !LIMIT_ESQ.test(plegat[i - 1] ?? '') && !LIMIT_ESQ.test(plegat[j] ?? '') && !ocupat(i, j)
        && (!f.majuscula || /\p{Lu}/u.test(text[i]))
      if (ok) trossos.push({ a: i, b: j, marca: f.marca })
      i = plegat.indexOf(f.forma, i + 1)
    }
  }
  if (!trossos.length) return { text, n: 0 }
  let out = ''
  let pos = 0
  for (const t of trossos.sort((x, y) => x.a - y.a)) { out += text.slice(pos, t.a) + t.marca; pos = t.b }
  return { text: out + text.slice(pos), n: trossos.length }
}

const MESOS = 'g[eè]r|gener|enero|hereu[eè]r|herev[eè]r|febrer|febrero|mar[cç]|marzo|abriu|abril|mai|maig|mayo|junh|juny|junio|junhs[eè]ga|juliol|julio|agost|agosto|seteme|setembre|septiembre|octobre|octubre|noveme|novembre|noviembre|deseme|desembre|diciembre'

/** Quita correos, teléfonos, documentos, fechas, años y números de faltas. */
export function treireDades(text: string): { text: string; n: number } {
  let n = 0
  const r = (re: RegExp, per: string | ((...a: string[]) => string)) => { text = text.replace(re, (...a) => { n++; return typeof per === 'string' ? per : per(...(a as string[])) }) }
  r(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[CORRÈU]')
  r(/(?:\+\d{2}\s?)?(?:\d[\s.-]?){9,}/g, '[TELEFÒN]')
  r(/\b\d{8}[A-Z]\b|\b[XYZ]\d{7}[A-Z]\b/gi, '[DOCUMENT]')
  r(new RegExp(`\\b\\d{1,2}\\s+(?:de\\s+|d[’'])\\s*(?:${MESOS})(?:\\s+(?:de\\s+)?\\d{4})?\\b`, 'giu'), '[DATA]')
  r(/\b\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*\d{2,4})?\b/g, '[DATA]')
  r(/\b(?:19|20)\d{2}(?:\s*[-/–]\s*(?:19|20)?\d{2})?\b/g, '[DATA]')
  r(/\b\d+\s+((?:faltes?|faltas?|abs[eè]ncies?|ausencias?|absencias?|retards?|retrasos?|dies|dias|días|jorns?)\b)/giu, (_m, w) => `[N] ${w}`)
  return { text, n }
}

/** Nombres probables: palabras en mayúscula (no al principio de frase si no hay vocabulario) que no son palabras del lote. */
function cambiarProbables(text: string, vocabulari?: Set<string>): { text: string; n: number } {
  let n = 0
  const linies = text.split('\n').map((linia) => {
    if (esMajuscules(linia)) return linia
    return linia.replace(/(^|[.!?…:]\s+|\s|[(«"“'’-])(\p{Lu}[\p{Ll}’']+(?:-\p{Lu}[\p{Ll}]+)?)(?=$|[\s.,;:!?…)»"”'’-])/gu, (m, abans: string, paraula: string, offset: number) => {
      const k = plegar(paraula).replace(/[’']$/, '')
      if (k.length < 3 || PERMESES.has(k) || COMUNS.has(k)) return m
      if (vocabulari) { if (vocabulari.has(k)) return m }
      else {
        const inici = offset === 0 || /[.!?…:]\s+$/.test(abans) || /^\s*$/.test(linia.slice(0, offset + abans.length))
        if (inici) return m
      }
      n++
      return abans + MARCA_NOM
    })
  })
  return { text: linies.join('\n'), n }
}

/** Junta marcas repetidas («[NÒM] [NÒM]» → «[NÒM]»). */
const juntarMarques = (t: string) => t.replace(/(\[(?:ALUMNE|NÒM)\])(?:\s+\1)+/g, '$1').replace(/\[ALUMNE\]\s+\[NÒM\]|\[NÒM\]\s+\[ALUMNE\]/g, MARCA_ALUMNE)

export function anonimitzarExemple(text: string, op: OpcionsAnonim): ResultatAnonim {
  let t = text.normalize('NFC').replace(/[ \t ]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim()
  const d1 = treireDades(t)
  const s = treireSalut(d1.text)
  t = s.text
  const formes = [
    ...op.propis.flatMap((n) => formesDeNom(n, MARCA_ALUMNE, op.vocabulari)),
    ...op.altres.flatMap((n) => formesDeNom(n, MARCA_NOM, op.vocabulari)),
  ]
  // Si una forma es a la vez del alumno y de otro nombre, gana la del alumno.
  const unic = new Map<string, FormaNom>()
  for (const f of formes) if (!unic.has(f.forma) || (f.marca === MARCA_ALUMNE && unic.get(f.forma)!.marca !== MARCA_ALUMNE)) unic.set(f.forma, f)
  const c = cambiarNoms(t, [...unic.values()])
  const p = cambiarProbables(c.text, op.vocabulari)
  return { text: juntarMarques(p.text).replace(/[ \t]+/g, ' ').trim(), noms: c.n, dubtes: p.n, salut: s.trets, dades: d1.n }
}

/** Vocabulario del lote: palabras (plegadas) que aparecen alguna vez en minúscula. */
export function vocabulariDe(textos: string[]): Set<string> {
  const v = new Set<string>()
  for (const t of textos) for (const w of paraules(t)) if (/^\p{Ll}/u.test(w)) v.add(plegar(w).replace(/[’']$/, ''))
  return v
}

/** Palabras con pinta de nombre propio en el nombre de un fichero o carpeta («06. Aina Pòrt Vidal.pdf»). */
export function nomsDeFitxer(nom: string): string | null {
  const base = nom.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/^[\d\s._\-–)]+/, '').replace(/\(\d+\)$/, '')
  const BRUT = /^(informe|informes|inf|trimestre|trimèstre|trim|acta|actes|session|sesion|sessio|avaloracion|avaluacio|evaluacion|rubrica|rúbrica|rubriques|copia|còpia|final|primer|prumèr|segon|tercer|cors|curs|curso|alumne|alumna|alumnat|escòla|escola|garona|canva|pdf|docx|nòtes|notes|qualitatiu|scenaris|trimèstre|t\d|\d\w*)$/i
  const ws = base.split(/[\s_.,\-–]+/).filter(Boolean).filter((w) => !BRUT.test(w))
  const titol = ws.filter((w) => /^\p{Lu}[\p{Ll}’'`]+$/u.test(w) || /^\p{Lu}{2,}$/u.test(w))
  if (titol.length < 1 || titol.length !== ws.length || titol.length > 6) return null
  return titol.join(' ')
}
