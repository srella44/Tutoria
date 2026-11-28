// Pie con la autoría, como franja con línea superior: a un lado una mini pizarra con «TUTOR-ia» y la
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
      {/* Como el marcador de Mister, pero de escuela: una mini pizarra con «TUTOR-ia» escrito con tiza (decisión 0024). */}
      <div className="flex flex-col items-center gap-1.5">
        <span className="inline-flex items-center gap-2 rounded-md border-4 border-[#b88a55] bg-[#2f4a3e] px-3.5 py-0.5 font-serif text-[15px] italic tracking-wide text-[#f2f2ea]">
          TUTOR-ia
          <span className="tiza h-[3px] w-3.5 rounded-sm bg-white" aria-hidden />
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
