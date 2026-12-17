// Ahèrs, app aparte (decisión 0040), con navegación propia (decisión 0052).
// Mismo PIN que TUTOR-ia; con ella solo comparte lo del cole, que son los Ahèrs de su Agenda.
import clsx from 'clsx'
import { useLayoutEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useSearchParams } from 'react-router-dom'
import { PaginaAjustes } from './components/Ajustes'
import { AvisInstalar } from './components/AvisInstalar'
import { Cerradura } from './components/Cerradura'
import { VigilanteVersion } from './components/VigilanteVersion'
import { StoreProvider, useStore } from './data/store'
import { useProgramarAvisos } from './lib/avisos'
import { I18nProvider, useI18n } from './lib/i18n'
import { destinoAhers, MENU_AHERS, pantallaAhers, pendientesPorSeccion, type AltaRapida } from './lib/seccionesAhers'
import { Facturas } from './pages/Facturas'
import { MisPendents } from './pages/MisPendents'

function Pantalla() {
  useProgramarAvisos()
  const { t } = useI18n()
  const [params] = useSearchParams()
  const pantalla = pantallaAhers(params)
  const { quehaceres, ahers } = useStore()
  const pendientes = pendientesPorSeccion(quehaceres, ahers)
  const contenido = useRef<HTMLElement>(null)
  // El alta rápida sin guardar sobrevive al cambio de sección solo en memoria.
  const [borrador, setBorrador] = useState<AltaRapida>({ titulo: '', area: 'pretzhet' })
  useLayoutEffect(() => {
    if (contenido.current) contenido.current.scrollTop = 0
  }, [pantalla])

  return (
    <div className="mis-pendents flex h-full flex-col">
      <main ref={contenido} className="min-h-0 flex-1 overflow-y-auto">
        {pantalla === 'ajustes' ? <PaginaAjustes /> : pantalla === 'facturas' ? <Facturas /> :
          <MisPendents seccion={pantalla} pendientes={pendientes[pantalla]} borrador={borrador} setBorrador={setBorrador} />}
      </main>
      <nav aria-label={t.mpSeccion} className="barra-app pb-safe shrink-0 border-t border-line bg-surface">
        <div className="mx-auto grid max-w-3xl grid-cols-6">
          {MENU_AHERS.map(({ id, nombre, icono: Icono }) => {
            const activo = id === pantalla
            const n = id === 'facturas' || id === 'todo' ? 0 : pendientes[id]
            return (
              <Link key={id} to={{ search: destinoAhers(id) }} aria-current={activo ? 'page' : undefined}
                aria-description={id === 'facturas' ? undefined : `${t.pendientes} ${pendientes[id]}`}
                onClick={() => { if (activo && contenido.current) contenido.current.scrollTop = 0 }}
                className={clsx('flex min-h-16 flex-col items-center justify-center gap-0.5 py-1 text-[10px] leading-tight min-[360px]:text-[11px] sm:min-h-18 sm:text-sm',
                  activo ? 'font-bold text-(--mp-acento)' : 'font-semibold text-muted hover:text-ink')}>
                <span className={clsx('relative grid h-8 w-11 place-items-center rounded-full', activo && 'bg-(--mp-acento)/12')}>
                  <Icono size={21} strokeWidth={activo ? 2.5 : 2} aria-hidden />
                  {n > 0 && <span aria-hidden className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-bg px-0.5 text-center text-[10px] leading-4 font-bold tabular-nums ring-1 ring-surface">{n > 99 ? '99+' : n}</span>}
                </span>
                {t[nombre]}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

export default function AppAhers() {
  return (
    <I18nProvider>
      <VigilanteVersion />
      <AvisInstalar />
      <Cerradura>
        <StoreProvider>
          {/* Sin «basename»: así la dirección siempre es /ahers/, dentro del alcance de la app instalada. */}
          <BrowserRouter>
            <Routes>
              <Route path="*" element={<Pantalla />} />
            </Routes>
          </BrowserRouter>
        </StoreProvider>
      </Cerradura>
    </I18nProvider>
  )
}
