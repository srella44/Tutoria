import type { Registro } from '../data/types'

// Separa un texto pegado (p. ej. el orden del día de un correo) en puntos.
// «1. Aaa 2. Bbb 3) Ccc» o una línea por número → un punto por número.
// Sin numeración: una línea por punto. Una sola línea sin números: un punto.

const marca = /(^|\s)(\d{1,2})\s*[.)ºª:-]\s+/g
const vineta = /^\s*(?:[-–—•*·]|\d{1,2}\s*[.)ºª:-])\s+/

const limpiar = (texto: string) => texto.replace(/\s+/g, ' ').trim()

export function separarPuntos(texto: string): string[] {
  // Marcas numeradas consecutivas (1, 2, 3…); otras cifras se ignoran.
  const marcas: { inicio: number; fin: number }[] = []
  let siguiente = -1
  for (const m of texto.matchAll(marca)) {
    const numero = Number(m[2])
    if (siguiente !== -1 && numero !== siguiente) continue
    const inicio = (m.index ?? 0) + m[1].length
    marcas.push({ inicio, fin: (m.index ?? 0) + m[0].length })
    siguiente = numero + 1
  }

  if (marcas.length >= 2) {
    const puntos: string[] = []
    const antes = limpiar(texto.slice(0, marcas[0].inicio))
    // Un encabezado como «Ordre deth dia:» no es un punto.
    if (antes && !antes.endsWith(':')) puntos.push(antes)
    marcas.forEach((m, i) => {
      const punto = limpiar(texto.slice(m.fin, marcas[i + 1]?.inicio ?? texto.length))
      if (punto) puntos.push(punto)
    })
    return puntos
  }

  const lineas = texto.split(/\r?\n/).map((l) => limpiar(l.replace(vineta, ''))).filter(Boolean)
  if (lineas.length > 1) return lineas.filter((l, i) => !(i === 0 && l.endsWith(':')))
  return lineas
}

// Cada línea del orden del día inicia un tema, incluso si se mezclan listas y texto libre.
// La detección de varios números en una misma línea sigue disponible al pegar un orden del día.
export function actualizarTemas(texto: string, anteriores: Registro['puntos'] = []) {
  const temas = texto.split(/\r?\n/).flatMap(linea => separarPuntos(linea.trim()
    .replace(/^(\d{1,2}[.)])(?=[^\s\d])/, '$1 ')
    .replace(/^(?:\d{1,2}[.)]|[-–—•*·])$/, '')))
  if (temas.length > 1 && /^(?:orde deth dia|orden del día|ordre del dia):$/i.test(temas[0])) temas.shift()

  // Reservar primero las coincidencias para que insertar un tema no desplace las notas.
  const libres = new Set(anteriores)
  const iguales = temas.map(tema => {
    const punto = anteriores.find(p => libres.has(p) && p.texto === tema)
    if (punto) libres.delete(punto)
    return punto
  })
  return temas.map((tema, i) => {
    if (iguales[i]) return iguales[i]
    const previo = anteriores[i]
    return libres.has(previo) ? { ...previo, texto: tema }
      : { id: crypto.randomUUID(), texto: tema, hecho: false }
  })
}
