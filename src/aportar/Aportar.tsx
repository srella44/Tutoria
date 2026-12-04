// Página de aportaciones (decisión 0034). El enlace lleva en el fragmento (#) el token y la clave: el fragmento nunca
// llega al servidor. Con el token se pide el abast cifrado; con la clave se descifra aquí. Lo que se rellena se guarda
// cifrado en este aparelh (brolhon) y se manda sellado para el tutor (el servidor no lo puede leer). Solo en aranés.
import clsx from 'clsx'
import { ArrowLeft, Check, ChevronLeft, ChevronRight, CloudOff, Loader2, Lock, RefreshCw, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { FormulariInforme } from '../components/FormulariInforme'
import { crearActualizador, hayCampoActivo, pantallaVisible } from '../lib/actualizacion'
import { contexteSegell, desxifrarAbast, desxifrarEsborrany, hashToken, llegirFragment, segellar, xifrarEsborrany, type Xifrat } from '../lib/informe/enllac'
import { aportacioDe, canviar, esEsborrany, nouEsborrany, pendent, valorsDe, type Esborrany } from '../lib/informe/esborrany'
import { clausPermeses, progres } from '../lib/informe/model'
import { titolTrimestre } from '../lib/informe/seccions'
import type { Abast, Nivell } from '../lib/informe/tipus'

// ── Actualización obligatoria (decisión 0031), con su propio version.json y sin perder nada ─────────────────
const buidar: { f: () => Promise<void> } = { f: async () => {} }
const actualizador = crearActualizador({
  version: __BUILD_ID__,
  ruta: '/aportar/version.json',
  editando: () => hayCampoActivo(document),
  // El brolhon ya está en el aparelh; se intenta mandar lo último antes de recargar.
  antesDeRecargar: () => buidar.f(),
})

type Error = 'enllac' | 'revocat' | 'caducat' | 'limit' | 'xarxa'
type Estat = { fase: 'carregant' } | { fase: 'error'; codi: Error } | { fase: 'obert'; abast: Abast; token: string; clau: string; hash: string; senseXarxa: boolean }

const MISSATGES: Record<Error, { titol: string; text: string }> = {
  enllac: { titol: 'Enllaç non vàlid', text: 'Aguest enllaç non ei complèt o ja non existís. Demana-li un aute ath tutor o ara tutora.' },
  revocat: { titol: 'Enllaç revocat', text: 'Eth tutor o era tutora a barrat aguest enllaç. Se cau, demana-li un aute.' },
  caducat: { titol: 'Enllaç caducat', text: 'Aguest enllaç a caducat. Se cau, demana-li un aute ath tutor o ara tutora.' },
  limit: { titol: 'Massa ensages', text: 'Tòrna-i d’aciu a quauqui minuts.' },
  xarxa: { titol: 'Sense connexion', text: 'Non se pòt daurir er enllaç sense connexion. Tòrna-i quan agues connexion.' },
}

const clauLocal = (hash: string) => `tutoria-aportar:${hash.slice(0, 32)}`
interface Local { abast?: Xifrat; esborrany?: Xifrat }
const llegirLocal = (hash: string): Local => { try { return JSON.parse(localStorage.getItem(clauLocal(hash)) ?? '{}') as Local } catch { return {} } }
const escriureLocal = (hash: string, l: Local) => { try { localStorage.setItem(clauLocal(hash), JSON.stringify(l)) } catch { /* sense espaci: se manda igualment */ } }

const api = (accio: 'obrir' | 'respondre', cos: unknown) => fetch(`/aportar/api/${accio}`, {
  method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
  headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(cos),
})

async function obrirEnllac(): Promise<Estat> {
  const f = llegirFragment(location.hash)
  if (!f) return { fase: 'error', codi: 'enllac' }
  const hash = await hashToken(f.token)
  const local = llegirLocal(hash)
  let xifrat: Xifrat | undefined
  let senseXarxa = false
  try {
    const r = await api('obrir', { token: f.token })
    const cos = await r.json().catch(() => ({})) as { abast?: Xifrat; error?: string }
    if (r.status === 410) return { fase: 'error', codi: cos.error === 'revocat' ? 'revocat' : 'caducat' }
    if (r.status === 429) return { fase: 'error', codi: 'limit' }
    if (!r.ok || !cos.abast) return { fase: 'error', codi: 'enllac' }
    xifrat = cos.abast
    escriureLocal(hash, { ...local, abast: xifrat })
  } catch {
    // Sin conexión: con el abast guardado se puede seguir rellenando (se manda después).
    xifrat = local.abast
    senseXarxa = true
    if (!xifrat) return { fase: 'error', codi: 'xarxa' }
  }
  try {
    const abast = await desxifrarAbast(f.clau, xifrat)
    if (abast.v !== 1 || !Array.isArray(abast.alumnes)) return { fase: 'error', codi: 'enllac' }
    if (abast.expira < Date.now()) return { fase: 'error', codi: 'caducat' }
    return { fase: 'obert', abast, token: f.token, clau: f.clau, hash, senseXarxa }
  } catch {
    return { fase: 'error', codi: 'enllac' }
  }
}

export function Aportar() {
  const [estat, setEstat] = useState<Estat>({ fase: 'carregant' })
  useEffect(() => {
    void obrirEnllac().then(setEstat)
    return actualizador.iniciar()
  }, [])
  return (
    <div className="min-h-full bg-bg">
      <PantallaVersio />
      {estat.fase === 'carregant' && <div className="grid min-h-dvh place-items-center text-muted"><Loader2 size={32} className="animate-spin" aria-label="Cargant…" /></div>}
      {estat.fase === 'error' && (
        <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-4">
          <div className="rounded-3xl bg-surface p-6 text-center">
            <TriangleAlert size={36} className="mx-auto text-warn" aria-hidden />
            <h1 className="mt-3 text-xl font-bold">{MISSATGES[estat.codi].titol}</h1>
            <p className="mt-2 text-base text-muted">{MISSATGES[estat.codi].text}</p>
          </div>
        </main>
      )}
      {estat.fase === 'obert' && <Obert {...estat} />}
    </div>
  )
}

function PantallaVersio() {
  const e = useSyncExternalStore(actualizador.suscribir, actualizador.estado, actualizador.estado)
  if (!pantallaVisible(e)) return null
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="v-titol" className="fixed inset-0 z-50 grid place-items-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-3xl bg-surface p-6 text-center">
        <RefreshCw size={30} className={clsx('mx-auto text-accent', e.fase === 'actualizant' && 'motion-safe:animate-spin')} aria-hidden />
        <h1 id="v-titol" className="mt-3 text-xl font-bold">I a ua version naua</h1>
        <p className="mt-2 text-base text-muted">Çò que as escrit ja ei enregistrat en aguest aparelh.</p>
        <button type="button" disabled={e.fase === 'actualizant'} onClick={() => void actualizador.actualizar()}
          className="mt-5 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-70">Actualizar ara</button>
      </div>
    </div>
  )
}

type EstatEnviament = 'ok' | 'pendent' | 'mandant' | 'senseXarxa' | 'aparelhs' | 'barrat' | 'limit'

const TEXT_ENVIAMENT: Record<EstatEnviament, string> = {
  ok: 'Enregistrat e mandat ath tutor',
  pendent: 'Enregistrat en aguest aparelh',
  mandant: 'Mandant…',
  senseXarxa: 'Sense connexion: enregistrat en aguest aparelh, se mandarà solet',
  aparelhs: 'Aguest enllaç ja s’a utilizat en massa aparelhs. Contunha en un d’eri.',
  barrat: 'Er enllaç ja non accèpte cambis (revocat o caducat). Çò escrit demore en aguest aparelh.',
  limit: 'Massa enviaments: se tornarà a provar d’aciu a un moment',
}

function Obert({ abast, token, clau, hash, senseXarxa }: Extract<Estat, { fase: 'obert' }>) {
  const [esb, setEsb] = useState<Esborrany | null>(null)
  const [enviament, setEnviament] = useState<EstatEnviament>(senseXarxa ? 'senseXarxa' : 'ok')
  const [triat, setTriat] = useState<string | null>(abast.alumnes.length === 1 ? abast.alumnes[0].id : null)
  const actual = useRef<Esborrany | null>(null)
  const tGuardar = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tMandar = useRef<ReturnType<typeof setTimeout> | null>(null)
  const enviant = useRef(false)
  const camps = useMemo(() => [...clausPermeses(abast).values()], [abast])

  // Brolhon cifrado de este aparelh.
  useEffect(() => {
    const l = llegirLocal(hash)
    const carregar = async () => {
      if (l.esborrany) {
        try { const e = await desxifrarEsborrany<unknown>(clau, l.esborrany); if (esEsborrany(e)) return e } catch { /* brolhon d’un aute enllaç */ }
      }
      return nouEsborrany()
    }
    void carregar().then((e) => { actual.current = e; setEsb(e) })
  }, [clau, hash])

  const guardar = useCallback(async () => {
    if (tGuardar.current) clearTimeout(tGuardar.current)
    tGuardar.current = null
    actualizador.retener('esborrany', false)
    const e = actual.current
    if (e) escriureLocal(hash, { ...llegirLocal(hash), esborrany: await xifrarEsborrany(clau, e) })
  }, [clau, hash])

  const mandarRef = useRef<() => Promise<void>>(async () => {})
  const mandar = useCallback(async () => {
    if (tMandar.current) clearTimeout(tMandar.current)
    tMandar.current = null
    const e = actual.current
    if (!e || !pendent(e) || enviant.current) return
    enviant.current = true
    setEnviament('mandant')
    const fins = e.canviat
    try {
      const segell = await segellar(abast.publica, contexteSegell(hash, e.client), aportacioDe(e))
      const r = await api('respondre', { token, client: e.client, segell })
      if (r.ok) {
        actual.current = { ...actual.current!, enviat: Math.max(actual.current!.enviat, fins) }
        setEsb(actual.current)
        await guardar()
        setEnviament(pendent(actual.current) ? 'pendent' : 'ok')
      } else setEnviament(r.status === 409 ? 'aparelhs' : r.status === 410 || r.status === 404 ? 'barrat' : r.status === 429 ? 'limit' : 'senseXarxa')
    } catch {
      setEnviament('senseXarxa')
    } finally {
      enviant.current = false
    }
    if (actual.current && pendent(actual.current)) tMandar.current = setTimeout(() => void mandarRef.current(), 1500)
  }, [abast.publica, guardar, hash, token])
  useEffect(() => { mandarRef.current = mandar }, [mandar])

  useEffect(() => {
    buidar.f = async () => { await guardar(); await mandar() }
    // Reintentos: al volver la conexión y cada 30 s mientras quede algo por mandar.
    const reintent = () => { if (actual.current && pendent(actual.current)) void mandar() }
    window.addEventListener('online', reintent)
    const id = setInterval(reintent, 30_000)
    const amagar = () => { if (document.visibilityState === 'hidden') void guardar() }
    document.addEventListener('visibilitychange', amagar)
    return () => { window.removeEventListener('online', reintent); clearInterval(id); document.removeEventListener('visibilitychange', amagar) }
  }, [guardar, mandar])

  const onCanvi = (alumne: string) => (c: string, v: Nivell | string | null) => {
    const e = canviar(actual.current!, alumne, c, v, Date.now())
    actual.current = e
    setEsb(e)
    setEnviament('pendent')
    actualizador.escritura()
    actualizador.retener('esborrany', true)
    if (tGuardar.current) clearTimeout(tGuardar.current)
    tGuardar.current = setTimeout(() => void guardar(), 300)
    if (tMandar.current) clearTimeout(tMandar.current)
    tMandar.current = setTimeout(() => void mandar(), 1500)
  }

  if (!esb) return <div className="grid min-h-dvh place-items-center text-muted"><Loader2 size={32} className="animate-spin" aria-label="Cargant…" /></div>
  const i = triat ? abast.alumnes.findIndex((a) => a.id === triat) : -1
  const alumne = i >= 0 ? abast.alumnes[i] : null
  const subtitol = abast.tipus === 'especialista' ? 'Mèstres' : abast.tipus === 'alumne' ? 'Autoavaluacion' : 'Familha'

  return (
    <div className="pb-24">
      <header className="pt-safe sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
          {alumne && abast.alumnes.length > 1 && (
            <button type="button" aria-label="Tornar ara lista" onClick={() => setTriat(null)} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-surface"><ArrowLeft size={22} /></button>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">{titolTrimestre(abast.trimestre)} · {subtitol}</p>
            <h1 className="truncate text-lg font-bold">{alumne ? alumne.nom : abast.titol}</h1>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-4">
        {!alumne ? (
          <>
            <p className="flex gap-2 rounded-2xl bg-surface p-3 text-sm text-muted"><Lock size={18} className="shrink-0 text-accent" aria-hidden />
              Enllaç privat: sonque ves era tua part. Çò que escrives s’enregistre solet e sonque eth tutor o era tutora ac pòt léger.</p>
            <ul className="space-y-2">
              {abast.alumnes.map((a) => {
                const p = progres(camps, valorsDe(esb, a.id))
                return (
                  <li key={a.id}>
                    <button type="button" onClick={() => { setTriat(a.id); window.scrollTo(0, 0) }}
                      className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 text-left">
                      <span className="font-semibold">{a.nom}</span>
                      <span className={clsx('rounded-lg px-2 py-1 text-xs font-semibold tabular-nums', p.fets === p.total ? 'bg-ok-soft text-ok' : p.fets ? 'bg-warn-soft text-warn' : 'bg-bg text-muted')}>
                        {p.fets === p.total ? <Check size={14} aria-label="Hèt" /> : `${p.fets}/${p.total}`}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        ) : (
          <>
            {abast.alumnes.length === 1 && (
              <p className="flex gap-2 rounded-2xl bg-surface p-3 text-sm text-muted"><Lock size={18} className="shrink-0 text-accent" aria-hidden />
                Enllaç privat. Çò que escrives s’enregistre solet e sonque eth tutor o era tutora ac pòt léger.</p>
            )}
            <FormulariInforme camps={camps} valors={valorsDe(esb, alumne.id)} onCanvi={onCanvi(alumne.id)} />
            {abast.alumnes.length > 1 && (
              <div className="flex justify-between gap-2">
                <button type="button" disabled={i === 0} onClick={() => { setTriat(abast.alumnes[i - 1].id); window.scrollTo(0, 0) }}
                  className="flex min-h-12 items-center gap-1 rounded-xl border border-line bg-surface px-4 font-semibold disabled:opacity-40"><ChevronLeft size={18} aria-hidden />Anterior</button>
                <button type="button" disabled={i === abast.alumnes.length - 1} onClick={() => { setTriat(abast.alumnes[i + 1].id); window.scrollTo(0, 0) }}
                  className="flex min-h-12 items-center gap-1 rounded-xl border border-line bg-surface px-4 font-semibold disabled:opacity-40">Següent<ChevronRight size={18} aria-hidden /></button>
              </div>
            )}
          </>
        )}
      </main>
      <footer role="status" className="pb-safe fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 text-sm">
          {enviament === 'ok' ? <Check size={18} className="text-ok" aria-hidden /> : enviament === 'mandant' ? <Loader2 size={18} className="animate-spin text-muted" aria-hidden />
            : enviament === 'pendent' ? <Check size={18} className="text-muted" aria-hidden /> : <CloudOff size={18} className="text-warn" aria-hidden />}
          <span className={clsx(['aparelhs', 'barrat'].includes(enviament) ? 'font-semibold text-danger' : 'text-muted')}>{TEXT_ENVIAMENT[enviament]}</span>
        </div>
      </footer>
    </div>
  )
}
