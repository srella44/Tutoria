// Estilo del tutor (decisión 0036): anonimización (salud incluida), recuperación de ejemplos, prompt dentro del
// presupuesto, alumnado de otros años (búsqueda, «Semblant a…», adaptación) y almacenamiento cifrado. Datos ficticios.
import { describe, expect, it } from 'vitest'
import fontSync from '../../../functions/api/sync.ts?raw'
import fontDb from '../../data/db.ts?raw'
import fontIa from '../../../functions/api/ia.ts?raw'
import { reidentificar } from '../anonimizar'
import { cifrar, descifrar } from '../cripto'
import { blocEstil, CAP_EXEMPLES, peticioActa, peticioSeccio } from '../informe/borrador'
import { anonimitzarExemple, nomsDeFitxer, vocabulariDe } from './anonimitzar'
import { alumneDeNom, cercarPassats, frasaGenere, MARCA_PASSAT, prepararAdaptacio, suggerirSemblants, trossosSalut } from './passats'
import { triarExemples } from './recuperar'
import { esSalut, treireSalut } from './salut'
import type { AlumnePassat, ExempleEstil } from './tipus'

describe('anonimizar ejemplos', () => {
  it('nombre del alumno (completo, de pila, sin acentos) → [ALUMNE]; otros nombres → [NÒM]', () => {
    const r = anonimitzarExemple('Èric Prova a trabalhat ben. Eric ajude a Nuri Inventada. Èric ei atentiu.', { propis: ['Èric Prova Fictici'], altres: ['Nuri Inventada'] })
    expect(r.text).toBe('[ALUMNE] a trabalhat ben. [ALUMNE] ajude a [NÒM]. [ALUMNE] ei atentiu.')
    expect(r.noms).toBeGreaterThanOrEqual(4)
  })
  it('quita frases de salud, fechas, faltas, correos y teléfonos', () => {
    const r = anonimitzarExemple('Lia ei fòrça trabalhadora. Va ath CSMIJ cada mes. Seguís un tractament de logopèdia. A 3 faltes. Eth 12/03/2024 venguec. Escriu a prova@exemple.cat o ath 600 123 456.', { propis: ['Lia Prova'], altres: [] })
    expect(r.text).not.toMatch(/CSMIJ|logop|12\/03|prova@|600/)
    expect(r.text).toMatch(/^\[ALUMNE\] ei fòrça trabalhadora\./)
    expect(r.salut).toBe(2)
  })
  it('detecta salud por siglas y por palabras (sin acentos)', () => {
    for (const f of ['Té TDAH diagnosticat.', 'Eth EAP l’a vist.', 'Es seguit pera psicologa.', 'Pren medicacion.', 'Ei NESE.']) expect(esSalut(f)).toBe(true)
    for (const f of ['Hè ben es operacions de matematiques.', 'A ajudat ara companha.']) expect(esSalut(f)).toBe(false)
    expect(treireSalut('Bon trabalh. Va ath logopeda. Contunha atau.').text).toBe('Bon trabalh. Contunha atau.')
  })
  it('heurística del lote: palabras en mayúscula que nunca salen en minúscula → [NÒM]', () => {
    const vocab = vocabulariDe(['Eth grop ei tranquil.', 'Ara classa trabalhe.'])
    const r = anonimitzarExemple('Ara classa, Zuriñe a ajudat.', { propis: [], altres: [], vocabulari: vocab })
    expect(r.text).toContain('[NÒM]')
  })
  it('nombre desde el nombre del fichero', () => {
    expect(nomsDeFitxer('07 Informe T2 Lia Prova Inventada.pdf')).toBe('Lia Prova Inventada')
  })
})

const ex = (id: string, seccio: string, text: string, extra: Partial<ExempleEstil> = {}): ExempleEstil =>
  ({ id, seccio, text, font: 'qualitatiu', votz: 'mestre', origen: 'importat', perfil: 'neutre', t: 1, ...extra })

describe('recuperar ejemplos', () => {
  const exemples = [
    ex('a', 'ortografia', '[ALUMNE] a de cuedar es accents e era ortografia natural.', { curs: '2023-24' }),
    ex('b', 'ortografia', '[ALUMNE] escriu sense errors d’ortografia e cuede era letra.', { curs: '2024-25', origen: 'acceptat' }),
    ex('c', 'musica', '[ALUMNE] cante damb seguretat.'),
    ex('d', 'expression-escrita', '[ALUMNE] escriu tèxtes longs e ben ordenadi.'),
    ex('e', 'ortografia', '[ALUMNE] a de cuedar es accents e era ortografia natural.', { id: 'e', perfil: 'dificultat' }),
  ]
  it('la misma sección primero, la acceptada/reciente antes; secciones afines después; nada de otras', () => {
    const r = triarExemples(exemples, { seccio: 'ortografia', votz: 'mestre', text: 'accents ortografia', k: 4 })
    expect(r.map((e) => e.seccio).slice(0, 2)).toEqual(['ortografia', 'ortografia'])
    expect(r.some((e) => e.id === 'c')).toBe(false)
    expect(r[0].id).toBe('b')
  })
  it('respeta el presupuesto de caracteres', () => {
    const molts = Array.from({ length: 30 }, (_, i) => ex(`x${i}`, 'ortografia', `${'Tèxte fictici d’ortografia numèro '.repeat(20)}${i}`))
    const r = triarExemples(molts, { seccio: 'ortografia', votz: 'mestre', text: 'ortografia', max: 1200, maxUn: 400 })
    expect(r.reduce((s, e) => s + e.text.length, 0)).toBeLessThanOrEqual(1200)
    expect(r.length).toBeLessThanOrEqual(6)
  })
})

describe('prompt con ejemplos', () => {
  it('cabecera igual en cliente y servidor; ejemplos numerados en una línea', () => {
    expect(fontIa).toContain(`export const CAP_EXEMPLES = '${CAP_EXEMPLES}'`)
    const b = blocEstil(['U\nlinha', 'Dus'], 'Frases cortes.')
    expect(b.join('\n')).toContain(`${CAP_EXEMPLES}\n1. U / linha\n2. Dus`)
  })
  it('las notas y el apoyo con salud no salen; los ejemplos van al final del contexto', () => {
    const p = peticioSeccio({ titol: 'ORTOGRAFIA', persona: 'mestre', notes: 'Cuede es accents. Va ath CSMIJ.', suport: ['Seguís logopèdia.', 'Escriu ben.'], exemplesEstil: ['Exemple u.', 'Exemple dus.'], guiaEstil: 'Tòn proper.' })
    expect(p.text).not.toMatch(/CSMIJ/)
    expect(p.context).not.toMatch(/logop/)
    expect(p.context).toMatch(/Escriu ben/)
    expect(p.context.trimEnd().endsWith('2. Exemple dus.')).toBe(true)
  })
  it('acta: el grupo y un alumno', () => {
    const g = peticioActa({ tipus: 'grop', notes: '', suport: ['Observacion: trabalhe ben.'], trimestre: 2, exemplesEstil: ['Eth grop ei tranquil.'] })
    expect(g.context).toContain(CAP_EXEMPLES)
  })
})

const passat = (id: string, nom: string, curs: string, seccions: [string, string][], extra: Partial<AlumnePassat> = {}): AlumnePassat =>
  ({ id, nom, curs, font: 'qualitatiu', t: 1, seccions: seccions.map(([seccio, text]) => ({ seccio, votz: 'mestre', text })), ...extra })

describe('alumnado de otros años', () => {
  const passats = [
    passat('1', 'Tecla Prova Inventada', '2024-25', [['ortografia', 'Tecla a de cuedar es accents e repassar es tèxtes.'], ['musica', 'Cante damb gust.']]),
    passat('2', 'Teo Fictici', '2023-24', [['ortografia', 'Teo escriu sense errors.']]),
    passat('3', 'Ona Prova', '2024-25', [['ortografia', 'Ona participe en totes es activitats de lectura en votz nauta.']]),
  ]
  it('busca por nombre sin acentos ni mayúsculas, con lo más reciente primero', () => {
    expect(cercarPassats(passats, 'tecla').map((p) => p.id)).toEqual(['1'])
    expect(cercarPassats(passats, 'prova').map((p) => p.id).sort()).toEqual(['1', '3'])
    expect(cercarPassats(passats, 'te').map((p) => p.id)).toEqual(['1', '2'])
  })
  it('sugiere los más parecidos y dice por qué (palabras en común)', () => {
    const s = suggerirSemblants(passats, 'Cau cuedar es accents quan repassa', { seccio: 'ortografia' })
    expect(s[0].passat.id).toBe('1')
    expect(s[0].claus.join(' ')).toMatch(/accents/)
  })
  it('marca las frases de salud para la interfaz', () => {
    expect(trossosSalut('Trabalhe ben. Va ath EAP.').filter((x) => x.salut).map((x) => x.t.trim())).toEqual(['Va ath EAP.'])
  })
  it('adaptar: el pasado → [ALUMNE_A], el actual → [ALUMNE]; sin salud; los nombres vuelven en local', () => {
    const a = prepararAdaptacio({
      textPassat: 'Tecla a de cuedar es accents. Tecla va ath CSMIJ. Tecla ei satisfèta.', nomPassat: 'Tecla Prova Inventada',
      nomActual: 'Mia Nau Ficticia', curtActual: 'Mia', genere: 'f', titol: 'ORTOGRAFIA', evidencies: ['Mia escriu ben mès a confusions damb accents.'], altres: ['Pere Mèstre'],
    })
    expect(a.text).toBe(`${MARCA_PASSAT} a de cuedar es accents. ${MARCA_PASSAT} ei satisfèta.`)
    expect(a.text + a.context).not.toMatch(/Tecla|Mia|CSMIJ/)
    expect(a.context).toContain('[ALUMNE] escriu ben')
    expect(a.context).toContain(frasaGenere('f'))
    expect(a.salut).toBe(1)
    expect(reidentificar('[ALUMNE] a de cuedar es accents; [ALUMNE] ei satisfèta.', a.mapa)).toBe('Mia a de cuedar es accents; Mia ei satisfèta.')
  })
  it('género: femenino, masculino o sin saber', () => {
    expect(frasaGenere('f')).toMatch(/femenin/)
    expect(frasaGenere('m')).toMatch(/masculin/)
    expect(frasaGenere()).toMatch(/satisfèt\/a/)
  })
  it('enlaza con el alumno de Tutoria si el nombre coincide sin dudas', () => {
    const alumnos = [{ id: 'a', nombre: 'Tecla', apellidos: 'Prova Inventada' }, { id: 'b', nombre: 'Teo', apellidos: 'Fictici' }]
    expect(alumneDeNom('TECLA PROVA', alumnos)?.id).toBe('a')
    expect(alumneDeNom('Ona Prova', alumnos)).toBeUndefined()
  })
})

describe('almacenamiento', () => {
  it('tablas registradas en la base local y en la sincronización (las del informe con enlaces, eliminadas)', () => {
    for (const t of ['exemplesEstil', 'configEstil', 'alumnesPassats', 'actesAvaloracio']) {
      expect(fontDb).toContain(`${t}: 'id'`)
      expect(fontSync).toContain(`'${t}'`)
    }
    expect(fontDb).toMatch(/fotosInforme: null, enllacosInforme: null, plantillesInforme: null/)
    expect(fontSync).not.toMatch(/enllacosInforme|plantillesInforme|fotosInforme/)
  })
  it('un alumno de otro año (con nombre y texto original) se cifra y vuelve igual', async () => {
    const clau = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    const p = passat('1', 'Tecla Prova Inventada', '2024-25', [['ortografia', 'Tecla a de cuedar es accents.']])
    const xifrat = await cifrar(clau, `alumnesPassats:${p.id}`, p)
    expect(JSON.stringify(xifrat)).not.toContain('Tecla')
    expect(await descifrar(clau, `alumnesPassats:${p.id}`, xifrat)).toEqual(p)
    await expect(descifrar(clau, 'alumnesPassats:2', xifrat)).rejects.toThrow()
  })
})
