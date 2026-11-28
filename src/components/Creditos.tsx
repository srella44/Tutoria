// Pie de TUTOR-ia: franja a todo el ancho como una pizarra de clase (verde, con el marco de madera arriba), en una
// fila en pantallas anchas y apilada en móvil, con el texto en mayúsculas espaciadas. Misma estructura que Mister:
// © y versión · «TUTOR-ia» con tiza · «Desvolopat per» grabado por el láser y el logo · «Tornar amont» (decisión 0024).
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
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const text = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e8efe6]/65'
  const amont = () => {
    // La página se desplaza dentro de <main>; en móvil, a veces la ventana.
    ref.current?.closest('main')?.scrollTo({ top: 0, behavior: 'smooth' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <footer ref={ref} className={clsx('border-t-4 border-[#b88a55] bg-[#2f4a3e]', className)}>
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 py-6 text-center lg:flex-row lg:justify-between lg:px-8 lg:text-left">
        <p className={text}>
          © {new Date().getFullYear()} Prètzhèt Digitau · Val d’Aran
          <span className="block text-[#e8efe6]/40">TUTOR-ia v{__VERSION__}</span>
        </p>
        <span className="inline-flex items-center gap-2 font-serif text-lg italic tracking-wide text-[#f2f2ea]">
          TUTOR-ia
          <span className="tiza h-[3px] w-3.5 rounded-sm bg-white" aria-hidden />
        </span>
        <div className="flex items-center gap-2.5">
          <span className={clsx('relative inline-block', text)}>
            <span className="text-[#e8efe6]/15" aria-hidden>{t.desarrolladoPor}</span>
            <span className={clsx('grabat absolute inset-0 whitespace-nowrap text-[#f2f2ea]', visible && 'grabant')}>{t.desarrolladoPor}</span>
          </span>
          {/* Animación del láser (del GIF original). Invertido para que se vea sobre la pizarra; aparece al acabar el grabado. */}
          <img src="/pretzhet-digitau.webp" alt="Prètzhèt Digitau" width={452} height={202} className={clsx('logo-fosc firma h-11 w-auto', visible && 'firmant')} loading="lazy" />
        </div>
        <button type="button" onClick={amont} className={clsx(text, 'min-h-11 hover:text-[#f2f2ea]')}>{t.tornarAmont} ↑</button>
      </div>
    </footer>
  )
}
