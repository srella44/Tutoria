// Orden de las tareas de Ahèrs (decisión 0048): el que se elige arrastrando y la importancia.
import type { Importancia } from '../data/types'

export interface Ordenable { id: string; orden?: number; importancia?: Importancia }
export type Comparador<T> = (a: T, b: T) => number
export type CambioOrden = { orden: number; importancia?: Importancia }

/**
 * Orden elegido: por `orden`; lo que aún no tiene (lo nuevo) va arriba. Entre iguales manda `base`
 * (así, mientras no se arrastra nada, se ve como antes).
 */
export function ordenManual<T extends Ordenable>(items: T[], base: Comparador<T>): T[] {
  const clave = (x: T) => x.orden ?? -Infinity
  return [...items].sort((a, b) => (clave(a) === clave(b) ? 0 : clave(a) < clave(b) ? -1 : 1) || base(a, b))
}

/** Por importancia (alta, media, baja, ninguna) y, dentro de cada una, en el orden elegido. */
export function ordenImportancia<T extends Ordenable>(items: T[], base: Comparador<T>): T[] {
  return ordenManual(items, base).sort((a, b) => (b.importancia ?? 0) - (a.importancia ?? 0))
}

/**
 * Lleva `id` junto a `destinoId` (antes o `despues`) en el orden de todas las tareas (`todas`, ya ordenadas a mano)
 * y renumera. Devuelve solo lo que cambia. Con `importancia`, la tarea movida toma esa (la del destino).
 */
export function mover<T extends Ordenable>(todas: T[], id: string, destinoId: string, despues: boolean, importancia?: { valor: Importancia | undefined }): Map<string, CambioOrden> {
  const movida = todas.find((x) => x.id === id)
  const cambios = new Map<string, CambioOrden>()
  if (!movida || id === destinoId || !todas.some((x) => x.id === destinoId)) return cambios
  const resto = todas.filter((x) => x.id !== id)
  const i = resto.findIndex((x) => x.id === destinoId) + (despues ? 1 : 0)
  const nuevo = [...resto.slice(0, i), movida, ...resto.slice(i)]
  nuevo.forEach((x, n) => {
    const imp = x.id === id && importancia ? importancia.valor : x.importancia
    if (x.orden !== n || imp !== x.importancia) cambios.set(x.id, { orden: n, importancia: imp })
  })
  return cambios
}

/** Aplica los cambios de `mover` a una colección; lo que no cambia conserva su objeto. */
export function aplicarOrden<T extends Ordenable>(items: T[], cambios: Map<string, CambioOrden>): T[] {
  return items.map((x) => {
    const c = cambios.get(x.id)
    if (!c) return x
    const { importancia, ...resto } = { ...x, orden: c.orden, importancia: c.importancia }
    return (importancia ? { ...resto, importancia } : resto) as T
  })
}
