// El asa (⠿) para arrastrar tarjetas y ordenarlas (decisión 0048); la lógica está en lib/useArrastre.
import { GripVertical } from 'lucide-react'
import type { useArrastre } from '../lib/useArrastre'

/** El asa (⠿) que se coge para arrastrar. */
export function Asa({ etiqueta, ...props }: { etiqueta: string } & ReturnType<ReturnType<typeof useArrastre>['asa']>) {
  return (
    <button type="button" aria-label={etiqueta} title={etiqueta} {...props}
      className="-mt-1 -mr-1.5 grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-xl text-muted select-none active:cursor-grabbing active:bg-ink/[0.06]">
      <GripVertical size={20} aria-hidden />
    </button>
  )
}
