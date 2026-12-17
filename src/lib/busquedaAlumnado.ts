import type { Alumno } from '../data/types'

const normalizar = (texto: string) => texto.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

/** Comparte el criterio entre la lista de la clase y el selector de la captura. */
export function buscarAlumno(consulta: string) {
  const q = normalizar(consulta)
  const partes = q.split(/\s+/)
  return (a: Pick<Alumno, 'nombre' | 'apellidos' | 'numeroLista'>) => {
    if (!q) return true
    if (/^\d+$/.test(q)) return a.numeroLista === Number(q)
    const nombre = normalizar(`${a.nombre} ${a.apellidos}`)
    return partes.every((parte) => nombre.includes(parte))
  }
}
