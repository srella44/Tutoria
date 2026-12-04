// Página pública de aportaciones del informe trimestrau (decisión 0035): /aportar/#<token>.<clau>.
// Aparte de la app (sin store, sin service worker, sin Cloudflare Access): solo ve y rellena la parte del enlace.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './estil.css'
import { Aportar } from './Aportar'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Aportar />
  </StrictMode>,
)
