// Utilidades de texto del estilo (decisión 0036): plegar acentos y mayúsculas, palabras y frases.

/** Minúsculas y sin acentos, carácter a carácter (misma longitud que el texto en NFC). */
export function plegarIgual(s: string): string {
  let out = ''
  for (const ch of s) {
    const base = ch.normalize('NFD')[0] ?? ch
    const l = base.toLowerCase()
    out += l.length === base.length ? l : base
  }
  return out
}

export const plegar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Título normalizado: mayúsculas sin acentos ni signos («Un desir/propòsit…» → «UN DESIR PROPOSIT»). */
export const normTitol = (s: string) => plegar(s).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()

/** Palabras (letras y apóstrofos internos). */
export const paraules = (s: string) => s.match(/[\p{L}][\p{L}’'-]*[\p{L}]|[\p{L}]/gu) ?? []

/** Frases: corta tras . ! ? … y en los saltos de línea. Conserva el texto de cada frase tal cual. */
export function frases(s: string): string[] {
  return s.split(/(?<=[.!?…])\s+(?=[\p{Lu}\d«"(¡¿-])|\n+/u).map((x) => x.trim()).filter(Boolean)
}

/** ¿Está casi todo en mayúsculas? (las columnas «Coma sò» y «Un desir» se escriben así). */
export function esMajuscules(s: string): boolean {
  const lletres = s.replace(/[^\p{L}]/gu, '')
  if (lletres.length < 4) return false
  const maj = lletres.replace(/[^\p{Lu}]/gu, '').length
  return maj / lletres.length > 0.8
}

/** Huella para no repetir el mismo texto. */
export const empremta = (s: string) => plegar(s).replace(/[^a-z0-9]+/g, ' ').trim()
