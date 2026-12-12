// Mis pendientes como app aparte (decisión 0039): solo esta página, sin la navegación de TUTOR-ia.
// Los datos, el PIN y la sincronización son los mismos; lo de la escuela son los Ahèrs de la Agenda de TUTOR-ia.
import { BrowserRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import { PaginaAjustes } from './components/Ajustes'
import { AvisInstalar } from './components/AvisInstalar'
import { Cerradura } from './components/Cerradura'
import { VigilanteVersion } from './components/VigilanteVersion'
import { StoreProvider } from './data/store'
import { useProgramarAvisos } from './lib/avisos'
import { I18nProvider } from './lib/i18n'
import { MisPendents } from './pages/MisPendents'

function Pantalla() {
  useProgramarAvisos()
  // Una sola página (así Cloudflare siempre sirve esta app): la configuración es «?ver=ajustes».
  const [params] = useSearchParams()
  return (
    <main className="h-full overflow-y-auto">
      {params.get('ver') === 'ajustes' ? <PaginaAjustes /> : <MisPendents />}
    </main>
  )
}

export default function AppPendientes() {
  return (
    <I18nProvider>
      <VigilanteVersion />
      <AvisInstalar />
      <Cerradura>
        <StoreProvider>
          {/* Sin «basename»: así la dirección siempre es /pendientes/, dentro del alcance de la app instalada. */}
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
