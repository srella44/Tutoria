import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// En ahers.pretzhet.app se abre la app Ahèrs, nunca TUTOR-ia (decisión 0040).
if (location.hostname.startsWith('ahers.')) location.replace(`/ahers/${location.search}`)
else createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
