import clsx from 'clsx'
import { Building2, CalendarClock, CalendarDays, ClipboardList, Handshake, ListTodo, Plus, Settings, Users } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useStore } from '../data/store'
import { useProgramarAvisos } from '../lib/avisos'
import { useI18n } from '../lib/i18n'
import { MarcaTutoria } from './MarcaTutoria'
import { QuickCapture, type TipusCaptura } from './QuickCapture'
import { Creditos } from './Creditos'

export function Layout() {
  const { t } = useI18n()
  const { curso, modo } = useStore()
  // Registre nau: desde la Agenda llega el día que se está mirando.
  const [captura, setCaptura] = useState<{ dia?: string; tipo?: TipusCaptura } | null>(null)
  // Día que se mira en la Agenda: el «+» lo usa como fecha.
  const [diaAgenda, fixarDiaAgenda] = useState<string>()
  // Momentos de aviso de Mis pendientes al servidor, esté donde esté el tutor (decisión 0039).
  useProgramarAvisos()

  const items = [
    { to: '/alumnado', label: t.alumnado, icon: Users },
    { to: '/reuniones', label: t.reuniones, icon: Handshake },
    { to: '/agenda', label: t.agenda, icon: CalendarDays },
  ]
  // Barra inferior del móvil, siempre visible (decisión 0030): a Inici se vuelve con el logo.
  const barra = [items[0], items[1], { to: '/claustre', label: t.claustre, icon: Building2 }, items[2]]

  return (
    <div className="flex h-full">
      {/* iPad y ordenador: barra lateral */}
      <aside className="lateral-app hidden w-56 shrink-0 flex-col border-r border-line bg-surface p-4 md:flex lg:w-64">
        <NavLink to="/" end aria-label={t.inicio} className="mb-7 flex items-center gap-3 rounded-xl px-2 pt-4">
          <div>
            <MarcaTutoria className="h-8 w-auto text-ink" />
            <div className="mt-1.5 text-xs font-medium text-muted">{curso.anyo} · {curso.grupos.join(', ')}</div>
          </div>
        </NavLink>
        <button
          onClick={() => setCaptura(diaAgenda ? { dia: diaAgenda } : {})}
          className="mb-6 flex min-h-12 items-center justify-center gap-2 rounded-2xl accion-coral px-3 font-semibold"
        >
          <Plus size={18} /> {t.nuevoRegistro}
        </button>
        <nav className="flex flex-col gap-1">
          {[items[2], { to: '/horario', label: t.horario, icon: CalendarClock }, ...items.slice(0, 2), { to: '/informe', label: t.informeTrim, icon: ClipboardList }, { to: '/claustre', label: t.claustre, icon: Building2 }, { to: '/pendents', label: t.mpTitulo, icon: ListTodo }].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                clsx(
                  'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px]',
                  isActive ? 'lateral-activo bg-accent-soft font-semibold text-accent' : 'text-ink hover:bg-bg',
                )
              }
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        {/* Configuración abajo del todo, como en Mister. */}
        <div className="mt-auto border-t border-line pt-3">
          <NavLink
            to="/ajustes"
            className={({ isActive }) =>
              clsx(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px]',
                isActive ? 'lateral-activo bg-accent-soft font-semibold text-accent' : 'text-ink hover:bg-bg',
              )
            }
          >
            <Settings size={18} /> {t.ajustes}
          </NavLink>
          {modo === 'demo' && <p className="mt-2 px-2 text-xs text-muted">{t.prototipo}</p>}
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <div className="flex-1 pb-8">
          <Outlet context={{ abrirCaptura: (o?: { dia?: string; tipo?: TipusCaptura }) => setCaptura(o ?? {}), fixarDiaAgenda }} />
        </div>
        {/* Pie a todo el ancho en todas las páginas; deja sitio a la barra inferior del móvil. */}
        <Creditos className="pb-20 md:pb-0" />
      </main>

      {/* iPhone: barra inferior permanente con el + central */}
      <nav className="barra-app pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur md:hidden">
        <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center">
          <TabItem {...barra[0]} />
          <TabItem {...barra[1]} />
          <div className="flex justify-center">
            <button
              aria-label={t.nuevoRegistro}
              onClick={() => setCaptura(diaAgenda ? { dia: diaAgenda } : {})}
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full accion-coral shadow-lg active:scale-95"
            >
              <Plus size={28} />
            </button>
          </div>
          <TabItem {...barra[2]} />
          <TabItem {...barra[3]} />
        </div>
      </nav>

      {captura && <QuickCapture dia={captura.dia} tipoInicial={captura.tipo} onClose={() => setCaptura(null)} />}
    </div>
  )
}

function TabItem({ to, label, icon: Icon, end }: { to: string; label: string; icon: typeof Users; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx('mx-0.5 flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] sm:text-xs', isActive ? 'bg-accent-soft font-semibold text-accent' : 'text-muted')
      }
    >
      <Icon size={22} />
      {label}
    </NavLink>
  )
}
