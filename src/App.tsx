import { SesionNas, CopiaNas } from './components/Nas'
import { lazy, Suspense } from 'react'
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { SincronizacionGoogle } from './components/SincronizacionGoogle'
import { AvisInstalar } from './components/AvisInstalar'
import { VigilanteVersion } from './components/VigilanteVersion'
import { Cerradura } from './components/Cerradura'
import { StoreProvider } from './data/store'
import { GoogleCalendarProvider } from './lib/GoogleCalendarProvider'
import { I18nProvider } from './lib/i18n'
import { FichaConLista } from './pages/FichaConLista'
import { Alumnado } from './pages/Alumnado'
import { Agenda } from './pages/Agenda'
import { InformesPrivados } from './pages/InformesPrivados'
import { Inicio } from './pages/Inicio'
import { Reunion } from './pages/Reunion'
import { PaginaAjustes } from './components/Ajustes'
import { Autorizaciones } from './pages/Autorizaciones'
import { ImportarAutorizaciones } from './pages/ImportarAutorizaciones'
import { Cursos } from './pages/Cursos'
import { Frases } from './pages/Frases'
import { Horario } from './pages/Horario'
import { Importar } from './pages/Importar'
import { ImportarFiches } from './pages/ImportarFiches'
import { ImportarRubriques } from './pages/ImportarRubriques'
import { Profesionales } from './pages/Profesionales'
import { Reuniones } from './pages/Reuniones'
import { EnllacScenaris } from './pages/EnllacScenaris'
import { AssignarScenaris } from './pages/AssignarScenaris'
import { InformesClassa } from './pages/InformesClassa'

// Informe trimestrau (decisión 0035): se carga aparte (mapa de la plantilla y PDF) solo al abrirlo.
const Informe = lazy(() => import('./pages/Informe').then((m) => ({ default: m.Informe })))
const InformeAlumne = lazy(() => import('./pages/InformeAlumne').then((m) => ({ default: m.InformeAlumne })))
const Avaloracion = lazy(() => import('./pages/Avaloracion').then((m) => ({ default: m.Avaloracion })))
const Estil = lazy(() => import('./pages/Estil').then((m) => ({ default: m.Estil })))
const EstilImportar = lazy(() => import('./pages/EstilImportar').then((m) => ({ default: m.EstilImportar })))

// En la vista previa de una sola página (build:artifact) la URL no se puede usar para navegar.
const Router = import.meta.env.VITE_SINGLEFILE ? MemoryRouter : BrowserRouter

export default function App() {
  return (
    <I18nProvider>
      <VigilanteVersion />
      <AvisInstalar />
      <GoogleCalendarProvider>
        <Cerradura>
        <SesionNas>
        <StoreProvider>
          <CopiaNas />
          <SincronizacionGoogle />
          <Router>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Inicio />} />
                <Route path="agenda" element={<Agenda />} />
                <Route path="uei" element={<Navigate to="/agenda" replace />} />
                <Route path="alumnado" element={<Alumnado />} />
                <Route path="alumnado/:id" element={<FichaConLista />} />
                <Route path="profesionales" element={<Profesionales />} />
                <Route path="importar" element={<Importar />} />
                <Route path="importar-fiches" element={<ImportarFiches />} />
                <Route path="importar-rubriques" element={<ImportarRubriques />} />
                <Route path="cursos" element={<Cursos />} />
                <Route path="frases" element={<Frases />} />
                <Route path="ajustes" element={<PaginaAjustes />} />
                <Route path="autorizaciones" element={<Autorizaciones />} />
                <Route path="autorizaciones/importar" element={<ImportarAutorizaciones />} />
                <Route path="reuniones" element={<Reuniones key="amassades" />} />
                <Route path="claustre" element={<Reuniones key="claustre" claustre />} />
                <Route path="horario" element={<Horario />} />
                <Route path="scenaris" element={<EnllacScenaris />} />
                <Route path="scenaris/assignar" element={<AssignarScenaris />} />
                <Route path="informes-classa" element={<InformesClassa />} />
                <Route path="informe" element={<Suspense fallback={null}><Informe /></Suspense>} />
                <Route path="informe/:trimestre/:id" element={<Suspense fallback={null}><InformeAlumne /></Suspense>} />
                <Route path="avaloracion" element={<Suspense fallback={null}><Avaloracion /></Suspense>} />
                <Route path="estil" element={<Suspense fallback={null}><Estil /></Suspense>} />
                <Route path="estil/importar" element={<Suspense fallback={null}><EstilImportar /></Suspense>} />
                <Route path="seguimiento" element={<Navigate to="/agenda" replace />} />
                {import.meta.env.VITE_SINGLEFILE && <Route path="informes" element={<InformesPrivados />} />}
              </Route>
              <Route path="reunion/:id" element={<Reunion />} />
            </Routes>
          </Router>
        </StoreProvider>
        </SesionNas>
      </Cerradura>
      </GoogleCalendarProvider>
    </I18nProvider>
  )
}
