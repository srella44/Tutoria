import { Backpack, Heart, LayoutGrid, Puzzle, ReceiptText, Sun } from 'lucide-react'
import { esTarea, quehacerAbierto, type Aher, type Quehacer } from '../data/types'

// Los mismos nombres y el mismo orden para la barra y el selector del alta rápida.
export const SECCIONES = [
  { id: 'todo', nombre: 'mpTodo', icono: LayoutGrid },
  { id: 'pretzhet', nombre: 'mpPretzhet', icono: Puzzle },
  { id: 'cole', nombre: 'mpCole', icono: Backpack },
  { id: 'dia', nombre: 'mpDia', icono: Sun },
  { id: 'emma', nombre: 'mpEmma', icono: Heart },
] as const
export type Seccion = typeof SECCIONES[number]['id']
export type AltaRapida = { titulo: string; area: Exclude<Seccion, 'todo'> }
export const MENU_AHERS = [...SECCIONES, { id: 'facturas', nombre: 'fcFacturas', icono: ReceiptText }] as const

// Los recuentos del menú no cambian al buscar, filtrar o mostrar tareas terminadas.
export function pendientesPorSeccion(quehaceres: Quehacer[], ahers: Aher[]): Record<Seccion, number> {
  const cole = ahers.filter((a) => esTarea(a) && !a.responsable && !a.completado).length
  const cuenta = { todo: cole, pretzhet: 0, cole, dia: 0, emma: 0 }
  for (const q of quehaceres) {
    if (!quehacerAbierto(q)) continue
    cuenta[q.seccion]++
    cuenta.todo++
  }
  return cuenta
}

export function pantallaAhers(params: URLSearchParams) {
  const ver = params.get('ver')
  if (ver === 'ajustes' || ver === 'facturas') return ver
  return SECCIONES.find(({ id }) => id === params.get('s'))?.id ?? 'todo'
}

export function destinoAhers(id: typeof MENU_AHERS[number]['id']) {
  if (id === 'facturas') return '?ver=facturas'
  return id === 'todo' ? '' : '?s=' + id
}
