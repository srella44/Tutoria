// Segmentación de informes antiguos en secciones (decisión 0036). Lógica pura: recibe el texto ya extraído en el
// dispositivo (posiciones de pdf.js o párrafos y tablas de Word) y lo reparte por las secciones conocidas.
// Los PDF de Canva tienen columnas: cada línea va al título más cercano por encima que comparte su columna.
import type { CelaRejilla } from '../rubriquesWord'
import { capçalera, type DefSeccio } from './seccions'
import { normTitol } from './text'
import type { VotzEstil } from './tipus'

/** Un trozo de texto de pdf.js: posición de la línea base (puntos PDF, y hacia arriba), ancho y tamaño de letra. */
export interface ItemText { x: number; y: number; w: number; mida: number; s: string }
export interface PaginaText { items: ItemText[] }

export interface Linia { x0: number; x1: number; y: number; mida: number; s: string }

/** Lo que sale de un documento: bloques por sección y datos para anonimizar y fechar. */
export interface BlocLlegit {
  seccio: string
  text: string
  /** Voz si la da la etiqueta o la posición (rúbricas); si no, se deduce del texto. */
  votz?: VotzEstil
  /** Alumno de la fila (actas): su nombre se cambia por [ALUMNE]. */
  nom?: string
}
export interface DocSegmentat {
  blocs: BlocLlegit[]
  /** Nombres escritos en el documento («Nòm: …», «Nom i cognoms: …», columna «Alumne» de las actas). */
  noms: string[]
  curs?: string
  /** Clase o nivel («4au B»), si sale escrito. */
  classa?: string
  trimestre?: 1 | 2 | 3
  /** Informe oficial de calificaciones (Esfer@): solo cuentan los comentarios. */
  oficial?: boolean
}

// ── Líneas ──────────────────────────────────────────────────────────────────

/** Junta los trozos de una página en líneas; dos columnas a la misma altura quedan en líneas distintas. */
export function liniesDePagina(p: PaginaText): Linia[] {
  const items = p.items.filter((i) => i.s.trim()).sort((a, b) => b.y - a.y || a.x - b.x)
  const files: ItemText[][] = []
  for (const it of items) {
    const fila = files.find((f) => Math.abs(f[0].y - it.y) <= Math.max(1.5, 0.3 * Math.min(f[0].mida, it.mida)))
    if (fila) fila.push(it)
    else files.push([it])
  }
  const out: Linia[] = []
  for (const fila of files) {
    fila.sort((a, b) => a.x - b.x)
    let actual: Linia | null = null
    for (const it of fila) {
      const gap = actual ? it.x - actual.x1 : 0
      if (actual && gap < 1.8 * Math.max(actual.mida, it.mida) && gap > -actual.mida) {
        const espai = gap > 0.15 * it.mida && !actual.s.endsWith(' ') && !it.s.startsWith(' ')
        actual.s += (espai ? ' ' : '') + it.s
        actual.x1 = Math.max(actual.x1, it.x + it.w)
        actual.mida = Math.max(actual.mida, it.mida)
      } else {
        actual = { x0: it.x, x1: it.x + it.w, y: it.y, mida: it.mida, s: it.s }
        out.push(actual)
      }
    }
  }
  for (const l of out) l.s = l.s.replace(/\s+/g, ' ').trim()
  return out.sort((a, b) => b.y - a.y || a.x0 - b.x0)
}

// ── Metadatos ───────────────────────────────────────────────────────────────

const NOM_LINIA = /^\s*(?:N[òóo]m(?:\s+(?:e|i)\s+cogn[òo]ms)?(?:\s+de\s+l[’']alumne\/?a?)?|Alumne\/?a?|Alumna|Nombre(?:\s+y\s+apellidos)?)\s*:\s*(.{3,80})$/iu

/** Nombre escrito tras «Nòm:», «Nom i cognoms:», «Alumne:»… */
export function nomDeLinia(s: string): string | null {
  const m = s.match(NOM_LINIA)
  if (!m) return null
  const nom = m[1].split(/\s{2,}|\s+(?:Cors|Curs|Grop|Grup|Data|Edat)\s*:/i)[0].trim()
  return /\p{L}{2}/u.test(nom) ? nom : null
}

/** «Cors: 2023-2024», «CORS 2022-2023», «Cors: 2024-25» → «2023-24». */
export function cursDeText(s: string): string | undefined {
  const m = s.match(/\bCo?u?rs\.?\s*:?\s*(20\d{2})\s*[-/–]\s*(?:20)?(\d{2})\b/i)
  return m ? `${m[1]}-${m[2]}` : undefined
}

/** Curso a partir de las carpetas o del nombre del fichero: «22_23», «2023-24», «Cors 2024-2025». */
export function cursDeRuta(parts: string[]): string | undefined {
  for (const p of [...parts].reverse()) {
    const m = p.match(/(?:^|[^\d])(20)?(\d{2})\s*[-_/]\s*(?:20)?(\d{2})(?!\d)/)
    if (m && Number(m[3]) === (Number(m[2]) + 1) % 100) return `20${m[2]}-${m[3]}`
  }
  return undefined
}

/** «Cors: 4au B», «Grop: 5au A», «4t EPRILOEM402» → «4au B». */
export function classaDeText(s: string): string | undefined {
  const m = s.match(/\b(?:Cors|Curs|Grop|Grup|Classa|Nivèu|Nivell)\s*:?\s*([1-6])\s*(?:au|èr|er|è|e|r|n|t|o|º)\b\.?(?:\s+([A-D])\b)?/iu)
  return m ? `${m[1]}${m[1] === '1' ? 'èr' : 'au'}${m[2] ? ` ${m[2].toUpperCase()}` : ''}` : undefined
}

export function trimestreDeText(s: string): 1 | 2 | 3 | undefined {
  const n = normTitol(s)
  const m = n.match(/\b(1|2|3)\s*(?:ER|AU|R|N|T|O)?\s+TRIMESTRE\b/) ?? n.match(/\b(PRUMER|PRIMER|SEGON|TERCER|TERC)\w*\s+TRIMESTRE\b/)
  if (!m) return undefined
  const v = { PRUMER: 1, PRIMER: 1, SEGON: 2, TERCER: 3, TERC: 3 }[m[1]] ?? Number(m[1])
  return v as 1 | 2 | 3
}

// ── PDF ─────────────────────────────────────────────────────────────────────

interface Titol { linia: Linia; pagina: number; ordre: number; c: NonNullable<ReturnType<typeof capçalera>>; votz?: VotzEstil }

const columna = (t: Linia) => [t.x0 - 25, Math.max(t.x1, t.x0 + 120) + 25] as const
const comparteixColumna = (t: Linia, l: Linia) => {
  const [a, b] = columna(t)
  return Math.min(l.x1, b) - Math.max(l.x0, a) > 0
}

/** Etiquetas «SATISFACCION»/«MILHORA» de las rúbricas: la primera de la página es del alumnado, la segunda del maestro. */
function votzDeEtiqueta(def: DefSeccio, titol: string, vistes: Map<string, number>): VotzEstil | undefined {
  if (def.votz) return def.votz
  if (titol.startsWith('SO SATISFET') || titol === 'ME PREPAUSI MILHORAR') return 'alumne'
  if (titol === 'PREPAUSI QUE MILHORE') return 'mestre'
  if (titol === 'SATISFACCION' || titol === 'MILHORA') {
    const n = vistes.get(titol) ?? 0
    vistes.set(titol, n + 1)
    return n === 0 ? 'alumne' : 'mestre'
  }
  return undefined
}

export function segmentarPdf(pagines: PaginaText[]): DocSegmentat {
  const noms: string[] = []
  let curs: string | undefined
  let classa: string | undefined
  let trimestre: 1 | 2 | 3 | undefined
  let oficial = false
  // Texto de cada título (en el orden de lectura); la clave es el índice del título.
  const textos = new Map<number, { titol: Titol; linies: { l: Linia; p: number }[] }>()
  let anteriors: Titol[] = []
  let ordre = 0
  const totes = pagines.map(liniesDePagina)
  // En las rúbricas, lo que está encima del primer título de una página son indicadores de la plantilla: no continúa
  // el texto de la página anterior (en los cualitativos, sí).
  const esRubrica = totes.some((ls) => ls.some((l) => { const c = capçalera(l.s); return c?.tipus === 'seccio' && (c.def.clau === 'satisfaccion' || c.def.clau === 'milhora') }))
  totes.forEach((linies, ip) => {
    const titols: Titol[] = []
    const contingut: Linia[] = []
    const vistes = new Map<string, number>()
    // Las etiquetas de las rúbricas se numeran por página en orden de lectura (de arriba abajo).
    for (const l of linies) {
      const nom = nomDeLinia(l.s)
      if (nom) { noms.push(nom); continue }
      curs ??= cursDeText(l.s)
      classa ??= classaDeText(l.s)
      if (/INFORME DE QUALIFICACIONS|RESULTATS DE L AVALUACIO/.test(normTitol(l.s))) oficial = true
      const c = capçalera(l.s)
      if (c) {
        trimestre ??= trimestreDeText(l.s)
        const t: Titol = { linia: l, pagina: ip, ordre: ordre++, c, votz: c.tipus === 'seccio' ? votzDeEtiqueta(c.def, c.titol, vistes) : undefined }
        titols.push(t)
        if (c.tipus === 'seccio' && c.resta) contingut.push({ ...l, s: c.resta, y: l.y - 0.01 })
      } else {
        trimestre ??= trimestreDeText(l.s)
        contingut.push(l)
      }
    }
    for (const l of contingut) {
      // El título más cercano por encima en la misma columna; si no hay, continúa el último de la página anterior.
      const damunt = titols.filter((t) => t.linia.y > l.y && comparteixColumna(t.linia, l)).sort((a, b) => a.linia.y - b.linia.y)[0]
        ?? (esRubrica ? undefined : anteriors.filter((t) => comparteixColumna(t.linia, l)).sort((a, b) => a.linia.y - b.linia.y)[0])
      if (!damunt || damunt.c.tipus === 'ignorat') continue
      if (/^\d{1,3}$/.test(l.s)) continue // números de página
      const e = textos.get(damunt.ordre) ?? { titol: damunt, linies: [] }
      e.linies.push({ l, p: ip })
      textos.set(damunt.ordre, e)
    }
    if (titols.length) anteriors = titols
  })
  const blocs: BlocLlegit[] = []
  for (const { titol, linies } of [...textos.values()].sort((a, b) => a.titol.ordre - b.titol.ordre)) {
    let ordenades = linies.sort((a, b) => a.p - b.p || b.l.y - a.l.y || a.l.x0 - b.l.x0).map((x) => x.l)
    // Rúbricas: el texto de una caja va justo debajo de su etiqueta; tras un hueco grande ya es otra cosa (indicadores).
    if (esRubrica) {
      const seguides: Linia[] = []
      let y = titol.linia.y
      for (const l of ordenades) { if (y - l.y > 2.6 * Math.max(l.mida, 8)) break; seguides.push(l); y = l.y }
      ordenades = seguides
    }
    const text = juntarLinies(ordenades)
    if (!text) continue
    const seccio = titol.c.tipus === 'seccio' ? titol.c.def.clau : 'general'
    blocs.push({ seccio, text, ...(titol.votz ? { votz: titol.votz } : {}) })
  }
  // Rúbricas: los títulos de área de las páginas (MUSICA, PLASTICA…) son cabeceras de columna, no secciones de texto.
  const rubrica = blocs.some((b) => b.seccio === 'satisfaccion' || b.seccio === 'milhora')
  const valids = oficial ? blocs.filter((b) => b.seccio === 'observacions') : rubrica ? blocs.filter((b) => ['satisfaccion', 'milhora', 'observacions'].includes(b.seccio)) : blocs
  return { blocs: valids, noms, curs, ...(classa ? { classa } : {}), trimestre, oficial }
}

/** Junta las líneas de un bloque: salto de párrafo si hay más espacio de lo normal; guion final sin espacio. */
export function juntarLinies(linies: Linia[]): string {
  let out = ''
  let prev: Linia | null = null
  for (const l of linies) {
    if (!prev) out = l.s
    else {
      const salt = prev.y - l.y > 1.9 * Math.max(prev.mida, l.mida) || l.y > prev.y
      if (/[-‐]$/.test(out) && /^\p{Ll}/u.test(l.s)) out += l.s
      else out += (salt ? '\n' : ' ') + l.s
    }
    prev = l
  }
  return out.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim()
}

// ── Word ────────────────────────────────────────────────────────────────────

const textFila = (fila: CelaRejilla[]) => fila.map((c) => c.text.trim()).filter(Boolean)

/**
 * Actas de evaluación («ACTA SESSION D’AVALORACION»): párrafo del grupo y una fila por alumno (nombre y observación).
 * Otros documentos: párrafos y tablas bajo títulos conocidos; lo demás (párrafos largos) a «general».
 */
export function segmentarDocx(paragrafs: string[], taules: CelaRejilla[][][]): DocSegmentat {
  const tot = [...paragrafs, ...taules.flatMap((t) => t.flatMap(textFila))]
  const curs = tot.map(cursDeText).find(Boolean)
  const trimestre = tot.map(trimestreDeText).find(Boolean)
  const classa = tot.map(classaDeText).find(Boolean)
  const esActa = tot.some((p) => /\bACTA\b.*\b(SESSION|AVALORACION|AVALUACIO|EVALUACION)\b/.test(normTitol(p)))
  const noms: string[] = []
  const blocs: BlocLlegit[] = []
  if (esActa) {
    for (const taula of taules) {
      const iCap = taula.findIndex((f) => textFila(f).some((t) => /^(ALUMNE|ALUMNA|ALUMNAT|ALUMNES|NOM|NOM E COGNOMS|NOM I COGNOMS)$/.test(normTitol(t))))
      taula.forEach((fila, i) => {
        const cel = textFila(fila)
        if (!cel.length) return
        if (iCap < 0 || i < iCap) {
          // Párrafo del grupo: una celda larga que ocupa la fila.
          if (cel.length === 1 && cel[0].length >= 80) blocs.push({ seccio: 'acta-grop', text: cel[0], votz: 'mestre' })
          return
        }
        if (i === iCap || cel.length < 2) return
        const [nom, ...resta] = cel
        if (nom.length > 60 || !/\p{L}/u.test(nom)) return
        noms.push(nom)
        const text = resta.filter((x) => x.length >= 15).join('\n')
        if (text) blocs.push({ seccio: 'acta-alumne', text, votz: 'mestre', nom })
      })
    }
    for (const p of paragrafs) if (p.length >= 120) blocs.push({ seccio: 'acta-grop', text: p, votz: 'mestre' })
    return { blocs, noms, curs, classa, trimestre }
  }
  let actual: { seccio: string; votz?: VotzEstil } | null = null
  for (const p of paragrafs) {
    const nom = nomDeLinia(p)
    if (nom) { noms.push(nom); continue }
    const c = capçalera(p)
    if (c) {
      actual = c.tipus === 'seccio' ? { seccio: c.def.clau, ...(c.def.votz ? { votz: c.def.votz } : {}) } : c.tipus === 'estructura' ? { seccio: 'general' } : null
      if (c.tipus === 'seccio' && c.resta) blocs.push({ ...actual!, text: c.resta })
      continue
    }
    if (actual) blocs.push({ ...actual, text: p })
    else if (p.length >= 120) blocs.push({ seccio: 'general', text: p })
  }
  // Tablas «título | texto».
  for (const taula of taules) {
    for (const fila of taula) {
      const cel = textFila(fila)
      for (const t of cel) { const nom = nomDeLinia(t); if (nom) noms.push(nom) }
      if (cel.length < 2) continue
      const c = capçalera(cel[0])
      if (c?.tipus === 'seccio') blocs.push({ seccio: c.def.clau, text: cel.slice(1).join('\n'), ...(c.def.votz ? { votz: c.def.votz } : {}) })
    }
  }
  return { blocs: juntarSeguits(blocs), noms, curs, classa, trimestre }
}

/** Junta los bloques seguidos de la misma sección (párrafos de un mismo apartado). */
function juntarSeguits(blocs: BlocLlegit[]): BlocLlegit[] {
  const out: BlocLlegit[] = []
  for (const b of blocs) {
    const darrer = out[out.length - 1]
    if (darrer && darrer.seccio === b.seccio && darrer.votz === b.votz && !b.nom && !darrer.nom && b.seccio !== 'general') darrer.text += `\n${b.text}`
    else out.push({ ...b })
  }
  return out
}
