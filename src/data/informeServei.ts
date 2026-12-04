// Servicio del tutor para los enlaces del informe (decisión 0034): registrar, revocar y eliminar enlaces en el
// servidor (solo el hash del token y el abast cifrado) y recoger las respuestas selladas, abrirlas aquí y fusionarlas.
import { abastDe } from '../lib/informe/abast'
import { contexteSegell, hashToken, nouToken, novaClau, obrirSegell, xifrarAbast, type Segell } from '../lib/informe/enllac'
import { fusionar } from '../lib/informe/model'
import type { Abast, ValorsAlumne } from '../lib/informe/tipus'
import type { EnllacInforme, InformeTrimestral } from './types'

const peticio = async (cos: Record<string, unknown>) => {
  const r = await fetch('/api/informe/enllac', {
    method: 'POST', credentials: 'same-origin',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(cos),
  })
  if (!r.ok) throw new Error(`enllac ${r.status}`)
}

export interface Alumnet { id: string; nom: string }

/** Abast de un enlace (lo que ve y puede rellenar). */
export const abastEnllac = (informe: InformeTrimestral, e: EnllacInforme, alumnes: Alumnet[], curs: string, titol: string): Abast =>
  abastDe(informe, e, alumnes, titol, curs)

/** Crea un enlace nuevo (sin registrar todavía). */
export async function nouEnllac(informe: InformeTrimestral, dades: Pick<EnllacInforme, 'tipus' | 'parts' | 'alumnoIds' | 'nom' | 'expira'>): Promise<EnllacInforme> {
  const token = nouToken()
  return { id: `enl-${crypto.randomUUID()}`, informeId: informe.id, ...dades, token, clau: novaClau(), hash: await hashToken(token), creat: Date.now() }
}

/** Manda al servidor el hash y el abast cifrado con la clave del fragmento (el servidor no puede leerlo). */
export async function registrarEnllac(e: EnllacInforme, abast: Abast) {
  const x = await xifrarAbast(e.clau, abast)
  await peticio({ accio: 'registrar', hash: e.hash, iv: x.iv, c: x.c, expira: e.expira })
}

export const revocarEnllacServidor = (e: EnllacInforme) => peticio({ accio: 'revocar', hash: e.hash })
export const eliminarEnllacServidor = (e: EnllacInforme) => peticio({ accio: 'eliminar', hash: e.hash })

export interface ResultatRecollida {
  canvis: Record<string, ValorsAlumne>
  aplicats: number
  rebutjats: number
  respostes: number
  /** Momento de la última respuesta leída (para la siguiente vez). */
  recollida: number
}

interface RespostaServidor { hash: string; client: string; segell: Segell; rebut: number }

/**
 * Recoge las respuestas nuevas de los enlaces de este informe, las abre con la clave privada del tutor y las fusiona
 * (por campo gana la más reciente; solo entra lo que cada enlace puede rellenar).
 */
export async function recollirRespostes(
  informe: InformeTrimestral,
  enllacos: EnllacInforme[],
  actuals: Record<string, ValorsAlumne | undefined>,
  alumnes: Alumnet[],
  curs: string,
  pedir: typeof fetch = fetch,
): Promise<ResultatRecollida> {
  const meus = new Map(enllacos.filter((e) => e.informeId === informe.id).map((e) => [e.hash, e]))
  const acumulat: Record<string, ValorsAlumne | undefined> = { ...actuals }
  const canvis: Record<string, ValorsAlumne> = {}
  let desde = informe.recollida ?? 0
  let aplicats = 0
  let rebutjats = 0
  let respostes = 0
  for (let volta = 0; volta < 20; volta++) {
    const r = await pedir(`/api/informe/respostes?desde=${desde}`, { credentials: 'same-origin', headers: { accept: 'application/json' } })
    if (!r.ok) throw new Error(`respostes ${r.status}`)
    const d = await r.json() as { respostes: RespostaServidor[]; mas: boolean }
    for (const x of d.respostes) {
      desde = Math.max(desde, x.rebut)
      const e = meus.get(x.hash)
      if (!e) continue
      respostes++
      try {
        const aportacio = await obrirSegell(informe.privada, contexteSegell(x.hash, x.client), x.segell)
        const f = fusionar(acumulat, aportacio, abastEnllac(informe, e, alumnes, curs, ''), e.id, x.rebut)
        for (const [alumne, v] of Object.entries(f.canvis)) {
          canvis[alumne] = { ...canvis[alumne], ...v }
          acumulat[alumne] = { ...acumulat[alumne], ...v }
        }
        aplicats += f.aplicats
        rebutjats += f.rebutjats
      } catch {
        rebutjats++
      }
    }
    if (!d.mas) break
  }
  return { canvis, aplicats, rebutjats, respostes, recollida: desde }
}
