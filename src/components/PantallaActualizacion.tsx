// Actualización obligatoria (decisión 0031): pantalla completa «Ia ua version naua dera aplicacion»
// con un solo botón, «Actualizar ara», y sin forma de cerrarla. Se aplaza mientras no sea buen momento
// (Mòde firma, amassada abierta, formulario con cambios, escribiendo): ver src/lib/actualizacion.ts.
import { RefreshCw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { pantallaVisible } from '../lib/actualizacion'
import { actualizador, useActualizacion } from '../lib/actualizadorApp'
import { useI18n } from '../lib/i18n'
import { APP_AHERS } from '../lib/modoApp'
import { CaraEtapa } from './CaraEtapa'
import { MarcaTutoria } from './MarcaTutoria'

export function PantallaActualizacion() {
  const { t } = useI18n()
  const e = useActualizacion()
  const visible = pantallaVisible(e)
  const boton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!visible) return
    boton.current?.focus()
    // Detrás no se desplaza ni se toca nada.
    const h = document.documentElement
    const antes = h.style.overflow
    h.style.overflow = 'hidden'
    const app = document.getElementById('root')
    app?.setAttribute('inert', '')
    return () => {
      h.style.overflow = antes
      app?.removeAttribute('inert')
    }
  }, [visible])
  if (!visible) return null
  const actualizant = e.fase === 'actualizant'
  const reintentando = actualizant && e.espera !== null
  const ocupado = actualizant && !reintentando
  return createPortal(
    <div role="alertdialog" aria-modal="true" aria-labelledby="actualizacion-titulo" aria-describedby="actualizacion-cuerpo" data-testid="actualizacion"
      onKeyDown={(ev) => { if (ev.key === 'Tab') { ev.preventDefault(); boton.current?.focus() } }}
      className="pt-safe pb-safe fixed inset-0 z-[1000] grid place-items-center overflow-y-auto bg-bg px-4">
      <div className="w-full max-w-sm rounded-3xl bg-surface px-6 pt-8 pb-6 text-center shadow-[0_10px_30px_rgba(21,40,58,.08)]">
        {APP_AHERS ? (
          // En la app Ahèrs (decisión 0040), su carita y su nombre.
          <div className="mb-5 flex items-center justify-center gap-2">
            <CaraEtapa etapa={3} size={40} />
            <span className="text-2xl font-bold tracking-tight">{t.mpTitulo}</span>
          </div>
        ) : <MarcaTutoria className="mx-auto mb-6 h-8 w-auto text-ink" />}
        <div aria-hidden className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-accent-soft text-accent">
          <RefreshCw size={30} strokeWidth={2.2} className={ocupado ? 'motion-safe:animate-spin' : ''} />
        </div>
        <h1 id="actualizacion-titulo" className="text-2xl leading-tight font-bold text-balance">{actualizant ? t.actualizant : t.versionNaua}</h1>
        <div id="actualizacion-cuerpo" className="mt-3 text-base text-muted">
          {reintentando
            ? <p>{t.versionPublicant}</p>
            : <><p>{t.versionNauaCuerpo}</p><p className="mt-1 font-semibold text-ink">{t.versionEnregistradi}</p></>}
        </div>
        <button ref={boton} type="button" disabled={ocupado} aria-busy={ocupado || undefined} onClick={() => void actualizador.actualizar()}
          className="mt-6 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-70">
          {e.enregistrant ? t.acabantEnregistrar : ocupado ? t.actualizant : t.actualizarApp}
        </button>
      </div>
    </div>,
    document.body,
  )
}
