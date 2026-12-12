// Ahèrs, app aparte (decisión 0040): solo esta página, sin la navegación de TUTOR-ia.
// Mismo PIN que TUTOR-ia; con ella solo comparte lo del cole, que son los Ahèrs de su Agenda.
import { BrowserRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import { PaginaAjustes } from './components/Ajustes'
import { AvisInstalar } from './components/AvisInstalar'
import { Cerradura } from './components/Cerradura'
import { VigilanteVersion } from './components/VigilanteVersion'
import { StoreProvider } from './data/store'
import { useProgramarAvisos } from './lib/avisos'
import { I18nProvider } from './lib/i18n'
import { Facturas } from './pages/Facturas'
import { MisPendents } from './pages/MisPendents'

function Pantalla() {
  useProgramarAvisos()
  // Una sola página (así Cloudflare siempre sirve esta app): la configuración es «?ver=ajustes» y
  // los presupuestos y facturas, «?ver=facturas» (decisión 0043).
  const [params] = useSearchParams()
  return (
    <main className="h-full overflow-y-auto">
      {params.get('ver') === 'ajustes' ? <PaginaAjustes /> : params.get('ver') === 'facturas' ? <Facturas /> : <MisPendents />}
    </main>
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
