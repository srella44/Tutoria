// Arrastrar tarjetas para ordenarlas (decisión 0048). Se coge por el asa (⠿), funciona con el dedo y con el ratón,
// la página se desplaza sola cerca de los bordes y, con el teclado, las flechas suben o bajan la tarjeta.
import clsx from 'clsx'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'

type Estado = { id: string; x0: number; y0: number; scroll0: number; scroll: number; x: number; y: number; destino?: string; despues: boolean }

/** Primer antepasado que se desplaza (en Ahèrs, el <main> del Layout). */
function contenedorScroll(el: Element | null): Element {
  for (let x = el?.parentElement; x; x = x.parentElement) {
    const o = getComputedStyle(x).overflowY
    if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) return x
  }
  return document.scrollingElement ?? document.documentElement
}

/**
 * `grupo` separa listas de la misma pantalla; `ids`, el orden en que se ven. `onSoltar` recibe la tarjeta,
 * la tarjeta sobre la que se suelta y si va detrás de ella.
 */
export function useArrastre(grupo: string, ids: string[], onSoltar: (id: string, destinoId: string, despues: boolean) => void) {
  const [estado, setEstado] = useState<Estado | null>(null)
  const ref = useRef<Estado | null>(null)
  const scroll = useRef<Element | null>(null)
  const actual = useRef({ ids, onSoltar })
  useLayoutEffect(() => { actual.current = { ids, onSoltar } })

  const actualizar = useCallback((cambio: Partial<Estado>) => {
    if (!ref.current) return
    const e = { ...ref.current, ...cambio, scroll: scroll.current?.scrollTop ?? 0 }
    // Tarjeta bajo el dedo (sin contar la que se arrastra, que va encima).
    const bajo = [...document.querySelectorAll<HTMLElement>(`[data-arrastre-grupo="${grupo}"]`)].find((el) => {
      if (el.dataset.arrastre === e.id) return false
      const r = el.getBoundingClientRect()
      return e.x >= r.left && e.x <= r.right && e.y >= r.top && e.y <= r.bottom
    })
    if (bajo?.dataset.arrastre) {
      const lista = actual.current.ids
      e.destino = bajo.dataset.arrastre
      e.despues = lista.indexOf(e.destino) > lista.indexOf(e.id)
    }
    ref.current = e
    setEstado(e)
  }, [grupo])

  // Desplazamiento automático cerca de los bordes mientras se arrastra.
  const arrastrando = estado !== null
  useEffect(() => {
    if (!arrastrando) return
    let raf = 0
    const paso = () => {
      const e = ref.current
      if (e && scroll.current) {
        const margen = 80
        // El área que se desplaza acaba encima de la barra inferior de la app.
        const { top, bottom } = scroll.current === document.scrollingElement
          ? { top: 0, bottom: innerHeight } : scroll.current.getBoundingClientRect()
        const v = e.y < top + margen ? (e.y - top - margen) / 5 : e.y > bottom - margen ? (e.y - bottom + margen) / 5 : 0
        if (v) { scroll.current.scrollTop += v; actualizar({}) }
      }
      raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [arrastrando, actualizar])

  const terminar = (soltar: boolean) => {
    const e = ref.current
    ref.current = null
    setEstado(null)
    if (soltar && e?.destino) actual.current.onSoltar(e.id, e.destino, e.despues)
  }

  /** Propiedades del asa de la tarjeta `id`. */
  const asa = (id: string) => ({
    onPointerDown: (ev: PointerEvent<HTMLButtonElement>) => {
      if (ev.button !== 0) return
      ev.preventDefault()
      ev.currentTarget.setPointerCapture(ev.pointerId)
      scroll.current = contenedorScroll(ev.currentTarget)
      ref.current = { id, x0: ev.clientX, y0: ev.clientY, scroll0: scroll.current.scrollTop, scroll: scroll.current.scrollTop, x: ev.clientX, y: ev.clientY, despues: false }
      setEstado(ref.current)
    },
    onPointerMove: (ev: PointerEvent<HTMLButtonElement>) => { if (ref.current?.id === id) actualizar({ x: ev.clientX, y: ev.clientY }) },
    onPointerUp: () => { if (ref.current?.id === id) terminar(true) },
    onPointerCancel: () => { if (ref.current?.id === id) terminar(false) },
    onKeyDown: (ev: KeyboardEvent<HTMLButtonElement>) => {
      const lista = actual.current.ids
      const i = lista.indexOf(id)
      const j = ev.key === 'ArrowUp' ? i - 1 : ev.key === 'ArrowDown' ? i + 1 : -1
      if (j < 0 || j >= lista.length) return
      ev.preventDefault()
      actual.current.onSoltar(id, lista[j], j > i)
    },
  })

  /** Atributos y estilo de la tarjeta `id`: la que se arrastra sigue al dedo; la de destino se marca. */
  const tarjeta = (id: string): { 'data-arrastre': string; 'data-arrastre-grupo': string; style?: CSSProperties; className?: string } => {
    const base = { 'data-arrastre': id, 'data-arrastre-grupo': grupo }
    if (!estado) return base
    if (estado.id === id) {
      const dy = estado.y - estado.y0 + estado.scroll - estado.scroll0
      return { ...base, style: { transform: `translate(${estado.x - estado.x0}px, ${dy}px) scale(1.03) rotate(-1deg)`, zIndex: 30, position: 'relative' }, className: 'shadow-xl' }
    }
    if (estado.destino === id) return { ...base, className: clsx('ring-2 ring-(--mp-acento)/40', estado.despues ? 'arrastre-despues' : 'arrastre-antes') }
    return base
  }

  return { asa, tarjeta, arrastrando: estado?.id }
}
