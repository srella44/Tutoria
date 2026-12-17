// Componentes base mínimos. En la Fase 1 se sustituyen por shadcn/ui (docs/decisiones/0002).
import clsx from 'clsx'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n'
import type { TipoRegistro, Visibilidad } from '../data/types'
import { Ajustes } from './Ajustes'
import { IconoTutoria } from './MarcaTutoria'
import { CaraEtapa } from './CaraEtapa'
import { APP_AHERS, RAIZ_AHERS } from '../lib/modoApp'

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx('panel-app rounded-2xl border border-line bg-surface', className)}>{children}</div>
  )
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <h2 className="mb-2 mt-6 flex items-center gap-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
      {children}
      {count !== undefined && (
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">{count}</span>
      )}
    </h2>
  )
}

export function PageHeader({ title, right, icon: Icono, color = 'menta', amplio }: {
  title: ReactNode
  right?: ReactNode
  icon?: LucideIcon
  color?: 'miel' | 'menta' | 'lila' | 'azul' | 'coral'
  amplio?: boolean
}) {
  const { t } = useI18n()
  return (
    <header className="cabecera-app pt-safe sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur">
      <div className={clsx('mx-auto flex min-h-16 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-3 py-1.5 sm:px-6', amplio ? 'max-w-6xl' : 'max-w-3xl')}>
        <div className="flex max-w-full items-center gap-1.5 sm:gap-2.5">
          {/* Móvil: el logo lleva a Inici (la barra inferior ya no tiene esa pestaña). */}
          {APP_AHERS ? (
            // App aparte Ahèrs (decisión 0040): la carita lleva a la lista.
            <Link to={RAIZ_AHERS} aria-label={t.mpTitulo} className="-ml-1.5 grid size-10 shrink-0 place-items-center rounded-xl hover:bg-bg">
              <CaraEtapa etapa={3} size={30} />
            </Link>
          ) : (
            <Link to="/" aria-label={t.inicio} className="-ml-1 grid min-h-11 min-w-11 shrink-0 place-items-center rounded-xl text-xs font-semibold text-accent hover:bg-surface md:hidden">
              <IconoTutoria className="size-5" />
              {t.inicio}
            </Link>
          )}
          {Icono && <span className="icono-seccion hidden sm:grid" data-color={color}><Icono size={19} aria-hidden /></span>}
          <h1 className="min-w-0 text-lg font-bold tracking-tight wrap-anywhere sm:text-2xl">{title}</h1>
        </div>
        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1">
          {right}
          <Ajustes />
        </div>
      </div>
    </header>
  )
}

export function Avatar({ nombre, apellidos, size = 40 }: { nombre: string; apellidos: string; size?: number }) {
  const ini = `${nombre.charAt(0)}${apellidos.charAt(0)}`
  const colores = ['menta', 'lila', 'miel', 'azul', 'coral']
  const color = colores[((nombre.codePointAt(0) ?? 0) + (apellidos.codePointAt(0) ?? 0)) % colores.length]
  return (
    <span
      data-color={color}
      className="avatar-app inline-flex shrink-0 items-center justify-center rounded-2xl font-bold"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {ini}
    </span>
  )
}

const tipoColor: Record<TipoRegistro, string> = {
  observacion: 'bg-accent-soft text-accent',
  incidencia: 'bg-warn-soft text-warn',
  comunicacion: 'bg-line text-ink',
  reunionFamilia: 'bg-accent-soft text-accent',
  reunionProfesionales: 'bg-accent-soft text-accent',
  reunionEap: 'bg-accent-soft text-accent',
  reunionLogopeda: 'bg-accent-soft text-accent',
  claustro: 'bg-accent-soft text-accent',
  ciclo: 'bg-accent-soft text-accent',
  mentoria: 'bg-accent-soft text-accent',
  otraAmassada: 'bg-accent-soft text-accent',
  otroClaustre: 'bg-accent-soft text-accent',
  teEscoti: 'bg-danger-soft text-danger',
  evaluacion: 'bg-line text-ink',
  informe: 'bg-line text-ink',
}

export function TipoChip({ tipo, label }: { tipo: TipoRegistro; label: string }) {
  return (
    <span className={clsx('rounded-full px-2 py-0.5 text-[11px] font-medium', tipoColor[tipo])}>{label}</span>
  )
}

export function VisChip({ vis, labels }: { vis: Visibilidad; labels: { protegido: string; reservado: string } }) {
  if (vis === 'normal') return null
  return (
    <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">
      {vis === 'protegido' ? labels.protegido : labels.reservado}
    </span>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-3 text-sm text-muted">{children}</p>
}
