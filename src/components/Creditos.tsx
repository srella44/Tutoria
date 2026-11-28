// Pie con la autoría, como franja con línea superior: a un lado la «nota» de TUTOR-ia (un 10 rodeado en rojo) y la
// versión; al otro, «Desvolopat per» (lo graba el láser letra a letra al entrar en pantalla) y el logo
// animado de Prètzhèt Digitau, que aparece cuando el láser acaba: como una firma. Con la versión de la app. Sin recuadro: forma parte de la página (decisión 0024).
import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n'

export function Creditos({ className }: { className?: string }) {
  const { t } = useI18n()
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect() } }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <footer ref={ref} className={clsx('mt-6 flex flex-col items-center justify-center gap-3 border-t border-line py-5 text-center sm:flex-row sm:gap-8', className)}>
      {/* Como el marcador de Mister, pero de escuela: la nota del maestro, un «10» en rojo y rodeado. */}
      <div className="flex flex-col items-center gap-1.5">
        <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-semibold tracking-wide text-ink" aria-label="TUTOR-ia, nòta 10">
          TUTOR-ia
          <span className="nota grid size-7 place-items-center rounded-full border-2 border-danger font-serif text-sm font-bold italic text-danger" aria-hidden>10</span>
        </span>
        <p className="text-[11px] text-muted">v{__VERSION__} · © {new Date().getFullYear()}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="relative inline-block text-xs font-semibold">
          <span className="text-muted/25" aria-hidden>{t.desarrolladoPor}</span>
          <span className={clsx('grabat absolute inset-0 whitespace-nowrap text-muted', visible && 'grabant')}>{t.desarrolladoPor}</span>
        </span>
        {/* Animación del láser (del GIF original, con fondo transparente). Aparece cuando el láser acaba de grabar. */}
        <img src="/pretzhet-digitau.webp" alt="Prètzhèt Digitau" width={452} height={202} className={clsx('h-12 w-auto', 'firma', visible && 'firmant')} loading="lazy" />
      </div>
    </footer>
  )
}
