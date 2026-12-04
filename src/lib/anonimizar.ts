// Capa de anonimización (Fase 5, decisión 0028). Nada personal sale del dispositivo hacia la IA:
// los nombres conocidos se cambian por marcas ([ALUMNE 1], [FAMILHA 1], [PROFESSIONAU 1], [MÈSTRE]) y los
// teléfonos, correos y documentos se quitan. El tutor ve y puede editar el texto exacto antes de enviarlo.
// Al volver, las marcas se cambian otra vez por los nombres, solo en el dispositivo.

export interface Persona { nom: string; tipus: 'alumne' | 'familha' | 'professionau' | 'mestre'; /** Cómo se escribe al volver (p. ej. solo el nombre). */ curt?: string }
export interface Anonimizat { text: string; mapa: Record<string, string> }

const ETIQUETA: Record<Persona['tipus'], string> = { alumne: 'ALUMNE', familha: 'FAMILHA', professionau: 'PROFESSIONAU', mestre: 'MÈSTRE' }
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Límites de palabra que entienden letras con acento (\b de JS no las entiende).
const limit = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapar(s)}(?![\\p{L}\\p{N}])`, 'giu')

/** Formas de un nombre que se buscan: completo, nombre, cada apellido y combinaciones de dos palabras. */
function formes(p: Persona): string[] {
  const parts = p.nom.trim().split(/\s+/)
  const f = new Set<string>([p.nom.trim()])
  if (p.curt?.trim()) f.add(p.curt.trim())
  for (const x of parts) f.add(x)
  for (let i = 0; i + 1 < parts.length; i++) f.add(`${parts[i]} ${parts[i + 1]}`)
  return [...f].filter((x) => x.length >= 3)
}

/** `secrets`: contraseñas del ordenador y otros datos que nunca pueden salir; se cambian por [CONTRASENHA]. */
export function anonimizar(text: string, persones: Persona[], secrets: string[] = []): Anonimizat {
  const mapa: Record<string, string> = {}
  const comptes: Record<string, number> = {}
  let t = text
  for (const s of [...new Set(secrets.map((x) => x.trim()).filter((x) => x.length >= 3))].sort((a, b) => b.length - a.length)) t = t.split(s).join('[CONTRASENHA]')
  t = t
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[CORRÈU]')
    .replace(/(?:\+\d{2}\s?)?(?:\d[\s.-]?){9,}/g, '[TELEFÒN]')
    .replace(/\b\d{8}[A-Z]\b|\b[XYZ]\d{7}[A-Z]\b/gi, '[DOCUMENT]')
  // Cada forma, con la persona a la que pertenece (si dos comparten apellido, gana la primera de la lista).
  const formaDe = new Map<string, Persona>()
  const vistes = new Set<string>()
  for (const p of persones) {
    const clau = p.nom.trim().toLocaleLowerCase()
    if (!clau || vistes.has(clau)) continue
    vistes.add(clau)
    for (const f of formes(p)) if (!formaDe.has(f.toLocaleLowerCase())) formaDe.set(f.toLocaleLowerCase(), p)
  }
  const marques = new Map<Persona, string>()
  const marcaDe = (p: Persona) => {
    let m = marques.get(p)
    if (m) return m
    if (p.tipus === 'mestre') m = '[MÈSTRE]'
    else { comptes[p.tipus] = (comptes[p.tipus] ?? 0) + 1; m = `[${ETIQUETA[p.tipus]} ${comptes[p.tipus]}]` }
    marques.set(p, m)
    mapa[m] = p.curt?.trim() || p.nom.trim().split(/\s+/)[0]
    return m
  }
  // Las formas más largas primero: «Maria Moga» se cambia entera antes que «Moga» suelto.
  for (const [f, p] of [...formaDe].sort((a, b) => b[0].length - a[0].length)) {
    if (limit(f).test(t)) t = t.replace(limit(f), marcaDe(p))
  }
  // Dos marcas seguidas de la misma persona («[ALUMNE 1] [ALUMNE 1]», nombre + apellido) se juntan.
  for (const m of marques.values()) t = t.split(`${m} ${m}`).join(m)
  return { text: t, mapa }
}

/** Cambia las marcas por los nombres (solo en el dispositivo). */
export function reidentificar(text: string, mapa: Record<string, string>) {
  let t = text
  for (const [marca, nom] of Object.entries(mapa)) t = t.split(marca).join(nom)
  return t
}

/** Lista de personas conocidas para anonimizar, a partir de los datos del cuaderno. */
export function personesDe(d: {
  alumnos: { nombre: string; apellidos: string }[]
  contactos: { nombre: string }[]
  profesionales: { nombre: string }[]
  tutor?: string
  altres?: string[]
}): Persona[] {
  return [
    ...d.alumnos.map((a) => ({ nom: `${a.nombre} ${a.apellidos}`.trim(), curt: a.nombre, tipus: 'alumne' as const })),
    ...(d.altres ?? []).map((nom) => ({ nom, tipus: 'alumne' as const })),
    ...d.contactos.map((c) => ({ nom: c.nombre, tipus: 'familha' as const })),
    ...d.profesionales.map((p) => ({ nom: p.nombre, tipus: 'professionau' as const })),
    ...(d.tutor ? [{ nom: d.tutor, tipus: 'mestre' as const }] : []),
  ].filter((p) => p.nom.trim().length >= 3)
}
