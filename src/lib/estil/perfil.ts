// Perfil aproximado de un texto y voz (decisión 0036). Solo sirve para variar los ejemplos que se envían; no evalúa a
// nadie ni se enseña como juicio.
import { plegar } from './text'
import type { PerfilEstil, VotzEstil } from './tipus'

const BE = /\b(excellent\w*|forca ben|molt ben|plan ben|fantastic\w*|felicit\w*|meravilh\w*|brillant\w*|destac\w*|un exemple|gran trabalh|bon trabalh|forca satisfet|satisfet\w*|orgulh\w*|avanca forca|progres\w* fòrca|tostemp)\b/
const DIFICULTAT = /\b(li coste|li costa|dificultat\w*|a de milhorar|cau milhorar|cau que|li cau|manca|despistat\w*|distret\w*|distrau\w*|lent\w*|insuficient\w*|esforc\w*|non acaba|non a|li hè falta|a viatges|irregular\w*|desordenat\w*|conflict\w*)\b/
const SUPORT = /\b(damb ajuda|damb supòrt|damb suport|suport|acompanhament|material adaptat|reforc\w*|petit grop|atencion individuau|guiatge|pas a pas|damb guida)\b/

export function perfilDeText(text: string): PerfilEstil {
  const t = plegar(text)
  if (SUPORT.test(t)) return 'suport'
  const be = (t.match(new RegExp(BE, 'g')) ?? []).length
  const mal = (t.match(new RegExp(DIFICULTAT, 'g')) ?? []).length
  return be > mal ? 'be' : mal > be ? 'dificultat' : 'neutre'
}

const PRUMERA = /(?<![\p{L}])(sò|è|me|m’|m'|mos|vau|sai|hèsqui|hesqui|prepausi|voi|voleria|volerie|pensi|crei|sagi|apreni|aprèni|senti|coneishi|agradi|mia|mies|mèn|mèns|jo|ac sai|m’agrade|m'agrade|m’agradarie|m'agradarie|me prepausi|soi|estic|tinc)(?![\p{L}])/giu

/** Voz del texto: primera persona del alumno o tercera del maestro. `prior` si no está claro. */
export function votzDeText(text: string, prior: VotzEstil = 'mestre'): VotzEstil {
  if (text.includes('[ALUMNE]')) return 'mestre'
  const n = (text.match(PRUMERA) ?? []).length
  const paraules = text.split(/\s+/).length
  if (n >= 2 && n / paraules > 0.04) return 'alumne'
  if (n === 0 && paraules > 12) return 'mestre'
  return prior
}
