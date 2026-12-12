import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AppPendientes from './AppPendientes.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppPendientes />
  </StrictMode>,
)
