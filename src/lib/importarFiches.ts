// Importar a las fichas del alumnado desde documentos Word (decisión 0029), todo en el dispositivo:
// - actas de sesión de evaluación (tabla «Alumne | Observacion» o párrafos «NÒM: tèxte»),
// - traspaso de información (tabla con nombre y varias columnas),
// - correo y contraseña del ordenador de cada alumno (tabla «Nòm | Mail | Contrasenya»).

export interface AlumneBase { id: string; nombre: string; apellidos: string }

export type Entrada =
  | { tipus: 'nota'; nom: string; alumneId?: string; text: string }
  | { tipus: 'compte'; nom: string; alumneId?: string; correu: string; contrasenha: string }

export interface DocumentLlegit {
  /** Título que se pone delante de cada nota («Acta session d’avaloracion · 3au trimèstre · 2025-2026»). */
  titol: string
  /** Fecha del documento (AAAA-MM-DD) si se encuentra; si no, vacía. */
  data: string
  tipus: 'evaluacion' | 'informe'
  entrades: Entrada[]
}

const pla = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim()
const paraules = (s: string) => pla(s).split(' ').filter((x) => x.length >= 2)

/** Busca el alumno: todas las palabras del nombre y al menos un apellido; si no, el nombre si es único. */
export function trobarAlumne(nom: string, alumnes: AlumneBase[]): string | undefined {
  const p = new Set(paraules(nom))
  if (!p.size) return undefined
  const complets = alumnes.filter((a) => paraules(a.nombre).every((x) => p.has(x)) && paraules(a.apellidos).some((x) => p.has(x)))
  if (complets.length === 1) return complets[0].id
  const perNom = alumnes.filter((a) => paraules(a.nombre).every((x) => p.has(x)))
  if (perNom.length === 1) return perNom[0].id
  // Solo el nombre de pila escrito (lista de contraseñas: «Ares»): primera palabra igual al primer nombre.
  const primer = [...p][0]
  const perPrimer = alumnes.filter((a) => paraules(a.nombre)[0] === primer)
  return perPrimer.length === 1 ? perPrimer[0].id : undefined
}

function dataDe(text: string): string {
  const m = text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/)
  if (!m) return ''
  const any = m[3].length === 2 ? `20${m[3]}` : m[3]
  return `${any}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
}

const esCapNom = (c: string) => /^(n[oò]m|nombre|alumne|alumna|alumnat|alumno|nom e cogn|n[oò]m e cogn)/i.test(c.trim())

/** Líneas «Nòm: tèxte» dentro de un texto largo, solo cuando el nombre es de un alumno. */
function notesEnLinies(text: string, alumnes: AlumneBase[]): Entrada[] {
  const res: Entrada[] = []
  let actual: Entrada | null = null
  for (const linia of text.split(/\n/)) {
    const m = linia.match(/^\s*\d*\.?\s*([A-Za-zÀ-ÿ'’ .-]{2,60}?)\s*:\s*(.*)$/)
    const id = m ? trobarAlumne(m[1], alumnes) : undefined
    if (m && id) {
      actual = { tipus: 'nota', nom: m[1].trim(), alumneId: id, text: m[2].trim() }
      res.push(actual)
    } else if (actual && actual.tipus === 'nota' && linia.trim()) {
      actual.text = `${actual.text}\n${linia.trim()}`.trim()
    } else if (!linia.trim()) {
      actual = null
    }
  }
  return res.filter((e) => e.tipus !== 'nota' || e.text.trim())
}

export function llegirDocument(nomFitxer: string, taules: string[][][], paragrafs: string[], alumnes: AlumneBase[]): DocumentLlegit {
  const totText = [...paragrafs, ...taules.flat(2)].join('\n')
  const data = dataDe(totText)
  const traspas = /tras?p[aà]s/i.test(totText) || /tras?p[aà]s/i.test(nomFitxer)
  const trimestre = totText.match(/\b(\d)\s*(?:au|èr|er|[rºn])?\s*trim[eè]stre/i)
  const cors = totText.match(/Cors:?\s*(\d{4}\s*[-/]\s*\d{2,4})/i)?.[1]?.replace(/\s/g, '')
  const titol = traspas
    ? (paragrafs.find((p) => /tras?p[aà]s/i.test(p))?.replace(/\s+/g, ' ').trim() ?? 'Traspàs d’informacion')
    : ['Acta session d’avaloracion', trimestre ? `${trimestre[1]}au trimèstre` : '', cors ?? ''].filter(Boolean).join(' · ')
  const entrades: Entrada[] = []

  for (const taula of taules) {
    const iCap = taula.findIndex((f) => f.some(esCapNom))
    if (iCap >= 0) {
      const cap = taula[iCap].map((c) => c.trim())
      const cNom = cap.findIndex(esCapNom)
      const cCorreu = cap.findIndex((c) => /mail|corr[eè]u|correo/i.test(c))
      const cClau = cap.findIndex((c) => /contras|password|clau/i.test(c))
      for (const fila of taula.slice(iCap + 1)) {
        const nom = (fila[cNom] ?? '').replace(/^\s*\d+[.)]?\s*/, '').trim()
        if (!nom) continue
        if (cCorreu >= 0 && cClau >= 0) {
          const correu = (fila[cCorreu] ?? '').trim()
          const contrasenha = (fila[cClau] ?? '').trim()
          if (correu || contrasenha) entrades.push({ tipus: 'compte', nom, alumneId: trobarAlumne(nom, alumnes), correu, contrasenha })
          continue
        }
        // Las demás columnas con texto: «Columna: valor» (la de observaciones, sin etiqueta y al final).
        const parts = cap.map((c, i) => ({ c, v: (fila[i] ?? '').trim(), i }))
          .filter((x) => x.i !== cNom && x.v && !/^\d+$/.test(x.v) && x.c !== '')
        const obs = parts.filter((x) => /observ/i.test(x.c))
        const altres = parts.filter((x) => !/observ/i.test(x.c))
        const text = [...altres.map((x) => `${x.c.charAt(0)}${x.c.slice(1).toLocaleLowerCase()}: ${x.v}`), ...obs.map((x) => x.v)].join('\n').trim()
        if (text) entrades.push({ tipus: 'nota', nom, alumneId: trobarAlumne(nom, alumnes), text })
      }
    }
    // Texto largo en una celda con «NÒM: …» por alumno (actas redactadas).
    for (const fila of taula) for (const cela of fila) if (cela.length > 200) entrades.push(...notesEnLinies(cela, alumnes))
  }
  entrades.push(...notesEnLinies(paragrafs.join('\n'), alumnes))

  // Una sola nota por alumno y documento: si aparece dos veces, se juntan.
  const notes = new Map<string, Entrada>()
  const resta: Entrada[] = []
  for (const e of entrades) {
    if (e.tipus === 'nota' && e.alumneId) {
      const ja = notes.get(e.alumneId)
      if (ja && ja.tipus === 'nota') { if (!ja.text.includes(e.text)) ja.text = `${ja.text}\n${e.text}` } else notes.set(e.alumneId, { ...e })
    } else resta.push(e)
  }
  return { titol, data, tipus: traspas ? 'informe' : 'evaluacion', entrades: [...notes.values(), ...resta] }
}
