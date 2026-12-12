// «Installa TUTOR-ia» (decisión 0031): al abrir la app en el navegador de un iPhone, iPad o Android.
// Se muestra también sobre la pantalla del PIN, a propósito: en iPhone/iPad la app de la pantalla de inicio
// tiene su propio almacenamiento (separado del de Safari), así que conviene instalarla antes de crear el PIN.
// Nunca encima del Mòde firma ni de la pantalla de actualización (esa gana).
import { EllipsisVertical, SquarePlus } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { pantallaVisible } from '../lib/actualizacion'
import { actualizador, useActualizacion } from '../lib/actualizadorApp'
import { useI18n } from '../lib/i18n'
import { APP_PENDIENTES } from '../lib/modoApp'
import {
  alCambiarEventoInstalar, avisoInstalarVisible, detectarPlataforma, estaInstalada, eventoInstalar, guardarNoMostrar, leerNoMostrar, pedirInstalacion,
} from '../lib/instalar'

const almacen = () => { try { return localStorage } catch { return null } }
// La app Mis pendientes (decisión 0039) se instala aparte: su propio icono y su propio «no mostrar».
const CLAVE = APP_PENDIENTES ? 'pendientes-instalar-no-mostrar' : undefined
const ICONO = APP_PENDIENTES ? '/pendientes/icono-180.png' : '/apple-touch-icon.png'

function useFirmaAbierta() {
  return useSyncExternalStore(actualizador.suscribir, () => actualizador.retenido('firma'), () => false)
}

export function AvisInstalar() {
  const { t } = useI18n()
  const [plataforma] = useState(() => typeof navigator === 'undefined' ? null : detectarPlataforma(navigator.userAgent, navigator.maxTouchPoints))
  const [instalada, setInstalada] = useState(() => typeof window !== 'undefined'
    && estaInstalada(!!window.matchMedia?.('(display-mode: standalone)').matches, (navigator as { standalone?: boolean }).standalone))
  const [noMostrar, setNoMostrar] = useState(() => leerNoMostrar(almacen(), CLAVE))
  const [aplazado, setAplazado] = useState(false)
  const evento = useSyncExternalStore(alCambiarEventoInstalar, eventoInstalar, () => null)
  const actualizacion = pantallaVisible(useActualizacion())
  const firma = useFirmaAbierta()

  useEffect(() => {
    const instalada = () => setInstalada(true)
    window.addEventListener('appinstalled', instalada)
    return () => window.removeEventListener('appinstalled', instalada)
  }, [])

  const visible = !import.meta.env.VITE_SINGLEFILE
    && avisoInstalarVisible({ plataforma, instalada, noMostrar, aplazado, bloqueado: actualizacion || firma })
  if (!visible) return null

  const ios = plataforma === 'ios'
  const safari = !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(navigator.userAgent)
  const instalar = async () => { if (await pedirInstalacion()) setInstalada(true) }

  return createPortal(
    <div className="fixed inset-0 z-[900] flex items-end justify-center bg-pizarra/50 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="instalar-titulo">
      <div className="pb-safe w-full max-w-md rounded-t-3xl bg-surface shadow-xl sm:rounded-3xl sm:pb-0" data-testid="aviso-instalar">
        <div className="px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <div className="flex items-center gap-3">
            <img src={ICONO} alt="" className="size-14 shrink-0 rounded-[14px] border border-line" />
            <h2 id="instalar-titulo" className="text-xl leading-tight font-bold text-balance">{t.instalarTitulo.replace('TUTOR-ia', APP_PENDIENTES ? t.mpTitulo : 'TUTOR\u2011ia')}</h2>
          </div>
          <p className="mt-3 text-[15px] text-muted">{t.instalarIntro}</p>

          {ios ? (
            <ol className="mt-4 space-y-2">
              <Paso n={1} icono={<IconoCompartir />}>{t.instalarIosPaso1}</Paso>
              <Paso n={2} icono={<SquarePlus size={22} aria-hidden />}>{t.instalarIosPaso2}</Paso>
              <Paso n={3}>{t.instalarIosPaso3}</Paso>
            </ol>
          ) : evento ? (
            <>
              <p className="mt-4 text-[15px]">{t.instalarAndroidBoton}</p>
              <button type="button" onClick={() => void instalar()}
                className="mt-3 min-h-12 w-full rounded-2xl bg-accent text-base font-bold text-on-accent">{t.instalar}</button>
            </>
          ) : (
            <ol className="mt-4 space-y-2">
              <Paso n={1} icono={<EllipsisVertical size={22} aria-hidden />}>{t.instalarAndroidPaso1}</Paso>
              <Paso n={2}>{t.instalarAndroidPaso2}</Paso>
            </ol>
          )}

          {(ios || !evento) && <p className="mt-3 text-sm text-muted">{t.instalarLengua}</p>}
          {ios && (
            <p className={`mt-2 rounded-xl px-3 py-2 text-sm font-semibold ${safari ? 'bg-accent-soft text-accent' : 'bg-warn-soft text-warn'}`}>{t.instalarSafari}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 sm:px-6">
          <button type="button" onClick={() => { guardarNoMostrar(almacen(), CLAVE); setNoMostrar(true) }}
            className="min-h-11 rounded-xl px-2 text-sm text-muted hover:bg-bg">{t.instalarNonTornar}</button>
          <button type="button" onClick={() => setAplazado(true)}
            className="min-h-11 rounded-xl border border-line px-5 font-semibold hover:bg-bg">{t.instalarAraNon}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function Paso({ n, icono, children }: { n: number; icono?: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-bg px-3 py-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-on-accent">{n}</span>
      <span className="min-w-0 flex-1 text-[15px] leading-snug">{children}</span>
      {icono && <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-[#007aff]">{icono}</span>}
    </li>
  )
}

/** Icono «Compartir» de Safari (cuadrado con flecha hacia arriba). */
function IconoCompartir() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
      <path d="M8.5 10H6.5a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5h-2" />
    </svg>
  )
}
