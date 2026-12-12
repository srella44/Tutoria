// Caritas de las etapas de Mis pendientes (decisión 0028): pedido, diseñado, iniciado, completado y entregado.
import type { Etapa } from '../data/types'

export const COLOR_ETAPA = ['#ffab7a', '#b59bff', '#ffc93d', '#5fd39a', '#6ec6ff'] as const
const T = '#1f1b2e'

function Accesorio({ etapa }: { etapa: Etapa }) {
  switch (etapa) {
    case 0: return (<>
      <rect x="25" y="2" width="12" height="14" rx="2.5" fill="#fff" stroke={T} strokeWidth="1.8" />
      <path d="M28 7h6M28 11h4" stroke={T} strokeWidth="1.6" strokeLinecap="round" />
    </>)
    case 1: return (
      <g transform="rotate(40 31 9)">
        <rect x="28" y="-1" width="6" height="15" rx="1.5" fill="#ffc93d" stroke={T} strokeWidth="1.6" />
        <path d="M28 14l3 4.5 3-4.5z" fill="#ffe2c4" stroke={T} strokeWidth="1.4" strokeLinejoin="round" />
      </g>)
    case 2: return <path d="M33 0l-7 10h5l-3 8 8-11h-5z" fill="#fff36b" stroke={T} strokeWidth="1.6" strokeLinejoin="round" />
    case 3: return <path d="M32 0l2 5 5 1.6-5 1.8L32 14l-2-5.6-5-1.8 5-1.6z" fill="#fff" stroke={T} strokeWidth="1.5" strokeLinejoin="round" />
    default: return (<>
      <rect x="24" y="3" width="14" height="12" rx="2" fill="#e8b27a" stroke={T} strokeWidth="1.6" />
      <path d="M31 3v12M24 8h14" stroke={T} strokeWidth="1.4" />
      <path d="M28.5 3q2.5-3 2.5 0q0-3 2.5 0" fill="none" stroke="#ff6f2c" strokeWidth="1.6" strokeLinecap="round" />
    </>)
  }
}

export function CaraEtapa({ etapa, size = 32, className }: { etapa: Etapa; size?: number; className?: string }) {
  const contenta = etapa >= 3
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} aria-hidden>
      <path d="M20 8c8.5 0 14.5 6 14.5 14.5S28.5 37 20 37 5.5 31 5.5 22.5 11.5 8 20 8z" fill={COLOR_ETAPA[etapa]} stroke={T} strokeWidth="1.8" />
      <ellipse cx="11.6" cy="26.3" rx="2.7" ry="1.6" fill="#ff7a8a" opacity=".45" />
      <ellipse cx="28.4" cy="26.3" rx="2.7" ry="1.6" fill="#ff7a8a" opacity=".45" />
      {contenta
        ? <path d="M13 22.5q2-3 4 0M23 22.5q2-3 4 0" stroke={T} strokeWidth="1.9" fill="none" strokeLinecap="round" />
        : (<>
          <circle cx="15" cy="22" r="2" fill={T} /><circle cx="25" cy="22" r="2" fill={T} />
          <circle cx="15.7" cy="21.3" r=".7" fill="#fff" /><circle cx="25.7" cy="21.3" r=".7" fill="#fff" />
        </>)}
      {etapa === 2
        ? <ellipse cx="20" cy="27.6" rx="2" ry="1.7" fill={T} />
        : <path d="M17.4 26.6q2.6 2.8 5.2 0" stroke={T} strokeWidth="1.9" fill="none" strokeLinecap="round" />}
      <Accesorio etapa={etapa} />
    </svg>
  )
}
