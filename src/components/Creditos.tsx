// Pie con la autoría: «Desvolopat per» (lo graba el láser letra a letra al entrar en pantalla) y el logo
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
    <footer ref={ref} className={clsx('flex flex-col items-center gap-2 py-6 text-center', className)}>
      <div className="flex items-center gap-2 px-3 py-1">
        <span className="relative inline-block text-sm font-semibold">
          <span className="text-ink/15" aria-hidden>{t.desarrolladoPor}</span>
          <span className={clsx('grabat absolute inset-0 whitespace-nowrap text-ink', visible && 'grabant')}>{t.desarrolladoPor}</span>
        </span>
        <span className="h-14 w-0.5 rounded-full bg-accent/40" aria-hidden />
        {/* Animación del láser (del GIF original, con fondo transparente). */}
        <img src="/pretzhet-digitau.webp" alt="Prètzhèt Digitau" width={452} height={202} className={clsx('h-20 w-auto', 'firma', visible && 'firmant')} loading="lazy" />
      </div>
      <p className="text-xs text-muted">
        TUTOR-ia · v{__VERSION__} · © {new Date().getFullYear()} Prètzhèt Digitau
      </p>
    </footer>
  )
}
