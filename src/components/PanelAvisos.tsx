// Activar, probar y quitar los avisos de Mis pendientes en este aparato (decisión 0039).
import { BellOff, BellRing, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSincronizacion } from '../data/store'
import { activarAvisos, desactivarAvisos, estadoAvisos, probarAviso, type EstadoAvisos } from '../lib/avisos'
import { useI18n } from '../lib/i18n'

const claseFila = 'flex min-h-12 w-full items-center gap-3 border-t border-line px-4 py-2.5 text-left hover:bg-bg disabled:opacity-50'

function useAvisos() {
  const { t } = useI18n()
  const [estado, setEstado] = useState<EstadoAvisos>()
  const [mensaje, setMensaje] = useState<{ texto: string; error?: boolean }>()
  const [ocupado, setOcupado] = useState(false)
  const mirar = () => estadoAvisos().then(setEstado).catch(() => setEstado('no-soportado'))
  useEffect(() => { void mirar() }, [])
  const errores: Record<string, string> = {
    denegado: t.avisosDenegado, 'sin-configurar': t.avisosSinConfigurar, 'sin-servidor': t.avisosSinServidor, 'sin-entrega': t.avisosSinEntrega,
  }
  const hacer = (accion: () => Promise<void>, ok?: string) => async () => {
    setOcupado(true)
    setMensaje(undefined)
    try {
      await accion()
      if (ok) setMensaje({ texto: ok })
    } catch (e) {
      setMensaje({ texto: errores[(e as Error).message] ?? t.avisosSinServidor, error: true })
    } finally {
      setOcupado(false)
      void mirar()
    }
  }
  return {
    estado, mensaje, ocupado,
    activar: hacer(() => activarAvisos({ titulo: t.avisoTitulo, cuerpo: t.avisoCuerpo })),
    probar: hacer(probarAviso, t.avisosPruebaOk),
    desactivar: hacer(desactivarAvisos),
  }
}

/** Apartado de Configuración. */
export function PanelAvisos() {
  const { t } = useI18n()
  const sync = useSincronizacion()
  const { estado, mensaje, ocupado, activar, probar, desactivar } = useAvisos()
  if (!estado || estado === 'sin-servidor') return null
  const texto = sync.estado === 'desactivada' ? t.avisosSinSync
    : estado === 'instalar' ? t.avisosInstalar
    : estado === 'no-soportado' ? t.avisosNoSoportado
    : estado === 'denegado' ? t.avisosDenegado
    : estado === 'activo' ? t.avisosActivos : t.avisosPrivacidad
  return (
    <>
      <p className="px-4 py-2.5 text-sm text-muted">{texto}</p>
      {mensaje && <p className={`px-4 pb-2.5 text-sm ${mensaje.error ? 'text-danger' : 'text-accent'}`}>{mensaje.texto}</p>}
      {estado === 'inactivo' && sync.estado !== 'desactivada' && (
        <button onClick={() => void activar()} disabled={ocupado} className={claseFila}>
          <BellRing size={18} className="shrink-0 text-muted" aria-hidden /> {t.avisosActivar}
        </button>
      )}
      {estado === 'activo' && (<>
        <button onClick={() => void probar()} disabled={ocupado} className={claseFila}>
          <Send size={18} className="shrink-0 text-muted" aria-hidden /> {t.avisosProbar}
        </button>
        <button onClick={() => void desactivar()} disabled={ocupado} className={claseFila}>
          <BellOff size={18} className="shrink-0 text-muted" aria-hidden /> {t.avisosDesactivar}
        </button>
      </>)}
    </>
  )
}

/** Recordatorio en Mis pendientes cuando hay avisos puestos pero este aparato aún no los recibe. */
export function AvisoAvisos({ hayAvisos }: { hayAvisos: boolean }) {
  const { t } = useI18n()
  const sync = useSincronizacion()
  const { estado, mensaje, ocupado, activar } = useAvisos()
  if (!hayAvisos || sync.estado === 'desactivada' || (estado !== 'inactivo' && estado !== 'instalar')) return null
  return (
    <div className="mt-3 flex items-center gap-3 rounded-2xl bg-(--mp-verde)/10 px-4 py-3 text-sm">
      <BellRing size={20} className="shrink-0 text-(--mp-verde)" aria-hidden />
      <span className="min-w-0 flex-1">{mensaje?.texto ?? (estado === 'instalar' ? t.avisosInstalar : t.avisosPrivacidad)}</span>
      {estado === 'inactivo' && (
        <button onClick={() => void activar()} disabled={ocupado} className="min-h-10 shrink-0 rounded-full bg-(--mp-verde) px-4 font-semibold text-white disabled:opacity-50">
          {t.avisosActivar}
        </button>
      )}
    </div>
  )
}
