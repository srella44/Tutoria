// Pie de TUTOR-ia: una hoja de libreta (líneas y margen rojo) donde el láser graba «Desvolopat per»
// letra a letra y, al lado, el logo animado de Prètzhèt Digitau (decisión 0024).
import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n'

export function Creditos({ className }: { className?: string }) {
  const { t } = useI18n()
  const ref = useRef<HTMLElement>(null)
  // El grabado empieza cuando el pie se ve, no al cargar la página.
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect() } }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <footer ref={ref} className={clsx('libreta relative mx-auto my-6 max-w-sm overflow-hidden rounded-2xl border border-line py-3 pl-12 pr-4', className)}>
      <span className="absolute inset-y-0 left-8 w-[1.5px] bg-[#e58f8f]" aria-hidden />
      <div className="flex items-center gap-2">
        <span className="relative inline-block font-serif text-lg italic text-[#3b4a5e]">
          {/* Debajo, el texto sin grabar; encima, el grabado que avanza con el láser. */}
          <span className="text-[#3b4a5e]/15" aria-hidden>{t.desarrolladoPor}</span>
          <span className={clsx('grabat absolute inset-0 overflow-hidden whitespace-nowrap', visible && 'grabant')}>{t.desarrolladoPor}</span>
        </span>
        <img src="/pretzhet-digitau.webp" alt="Prètzhèt Digitau" width={452} height={202} className="h-14 w-auto" loading="lazy" />
      </div>
      <p className="text-xs leading-7 text-[#6a7a8c]">
        TUTOR-ia · v{__VERSION__} · © {new Date().getFullYear()} Prètzhèt Digitau
      </p>
    </footer>
  )
}
