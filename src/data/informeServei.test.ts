import { describe, expect, it } from 'vitest'
import { abastDe } from '../lib/informe/abast'
import { contexteSegell, hashToken, novaParellaClaus, nouToken, segellar } from '../lib/informe/enllac'
import { clausPermeses } from '../lib/informe/model'
import { PARTS } from '../lib/informe/tipus'
import { recollirRespostes } from './informeServei'
import type { EnllacInforme, InformeTrimestral } from './types'

const alumnes = [{ id: 'a1', nom: 'Aina Ficticia' }, { id: 'a2', nom: 'Biel Ficticio' }]

async function escenari() {
  const { publica, privada } = await novaParellaClaus()
  const informe: InformeTrimestral = { id: 'c:1', cursoId: 'c', trimestre: 1, mode: 'escala', assignacions: {}, partsAlumnat: PARTS, publica, privada }
  const token = nouToken()
  const e: EnllacInforme = { id: 'enl-1', informeId: 'c:1', tipus: 'especialista', parts: ['musica'], alumnoIds: ['a1', 'a2'], nom: 'Musica', token, clau: 'k', hash: await hashToken(token), creat: 0, expira: Date.now() + 1e9 }
  const abast = abastDe(informe, e, alumnes, 'Musica', '4au')
  return { informe, e, abast }
}

const resposta = (cos: unknown) => new Response(JSON.stringify(cos), { status: 200 })

describe('recogida de respuestas del tutor', () => {
  it('abre los sellos, fusiona solo lo permitido y apunta hasta dónde ha leído', async () => {
    const { informe, e, abast } = await escenari()
    const clau = [...clausPermeses(abast).keys()][0]
    const segell = await segellar(informe.publica, contexteSegell(e.hash, 'aparelh01'), { v: 1, alumnes: { a1: { [clau]: [3, 10], 'n|inventat|mestres|-': [1, 10] } } })
    const altre = await segellar(informe.publica, contexteSegell('f'.repeat(64), 'aparelh02'), { v: 1, alumnes: { a2: { [clau]: [1, 10] } } })
    const urls: string[] = []
    const pedir = (async (u: string) => {
      urls.push(u)
      return resposta({ respostes: [{ hash: e.hash, client: 'aparelh01', segell, rebut: 50 }, { hash: 'f'.repeat(64), client: 'aparelh02', segell: altre, rebut: 60 }], mas: false })
    }) as typeof fetch
    const r = await recollirRespostes(informe, [e], {}, alumnes, '4au', pedir)
    expect(urls).toEqual(['/api/informe/respostes?desde=0'])
    expect(r.canvis).toEqual({ a1: { [clau]: { v: 3, t: 10, de: 'enl-1' } } })
    expect(r).toMatchObject({ aplicats: 1, rebutjats: 1, respostes: 1, recollida: 60 })
  })
  it('un sello cambiado (otro contexto) no se abre: se cuenta como rechazado', async () => {
    const { informe, e } = await escenari()
    const segell = await segellar(informe.publica, contexteSegell(e.hash, 'aparelh01'), { v: 1, alumnes: {} })
    const pedir = (async () => resposta({ respostes: [{ hash: e.hash, client: 'aparelh99', segell, rebut: 5 }], mas: false })) as unknown as typeof fetch
    const r = await recollirRespostes(informe, [e], {}, alumnes, '4au', pedir)
    expect(r).toMatchObject({ aplicats: 0, rebutjats: 1, recollida: 5 })
  })
})
