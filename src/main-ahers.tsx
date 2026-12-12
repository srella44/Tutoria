import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AppAhers from './AppAhers.tsx'
import { vigilarEstilos } from './lib/vigilarEstilos'

vigilarEstilos()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppAhers />
  </StrictMode>,
)
