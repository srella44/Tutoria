// Frases de salud, diagnósticos y servicios (decisión 0036): nunca se guardan como ejemplo ni salen hacia la IA.
// Lista conservadora: ante la duda, la frase se quita.
import { frases, plegar } from './text'

// Siglas: solo en mayúsculas (así «tea» o «al» en minúscula no cuentan).
const SIGLES = /(?<![\p{L}\p{N}])(CSMIJ|CSMA|CDIAP|EAP|CREDA|CRETDIC|EAIA|EBASP|DGAIA|DGAIA|NESE|NEE|SIEI|SSIEI|USEE|TDAH|TDA|TEA|TEL|TDL|TGD|TOC|TND|PI|PIM|PAI|MALL)(?![\p{L}\p{N}])/u
// Palabras (sin acentos, en minúscula).
const PARAULES = new RegExp('(?<![a-z0-9])(' + [
  'csmij', 'cdiap', 'creda', 'tdah', 'dislexi\\w*', 'disgrafi\\w*', 'discalculi\\w*', 'disortografi\\w*', 'dispraxi\\w*', 'autis\\w*', 'asperger',
  'psicol\\w*', 'psiqui\\w*', 'psicopedag\\w*', 'psicoterap\\w*', 'neurol\\w*', 'neuropsic\\w*', 'logoped\\w*', 'fisioterap\\w*', 'terapi\\w*', 'terapeut\\w*',
  'diagnos\\w*', 'medicaci\\w*', 'medicament\\w*', 'mediqu\\w*', 'pastilh\\w*', 'pastill\\w*', 'metilfenidat\\w*', 'concerta', 'rubifen',
  'epilep\\w*', 'diabet\\w*', 'alergi\\w*', 'alergic\\w*', 'asma', 'asmatic\\w*', 'malautia\\w*', 'malaltia\\w*', 'enfermedad\\w*', 'hospital\\w*',
  'metge\\w*', 'medic', 'medica', 'medics', 'pediatr\\w*', 'oftalmol\\w*', 'otorrin\\w*', 'salut mentau', 'salut mental', 'salud mental',
  'trastorn\\w*', 'deficit', 'discapacit\\w*', 'minusval\\w*', 'servicis? sociaus', 'serveis socials', 'servicios sociales', 'maltract\\w*', 'maltrat\\w*',
  'abus\\w* sexu\\w*', 'ansietat', 'ansiedad', 'depressi\\w*', 'depresi\\w*', 'autolesi\\w*', 'suicid\\w*', 'plan individualizat', 'pla individualitzat',
  'plan individual\\w*', 'adaptacion curricular', 'adaptacio curricular', 'adaptacions curriculars', 'necessitats educatives', 'necessitats especi\\w*',
  'necesidades educativas', 'dictamen', 'altes capacitats', 'altas capacidades', 'audicion e lenguatge', 'audicio i llenguatge', 'audicion y lenguaje',
  'divorci\\w*', 'divorcio', 'separacion des pairs', 'separacio dels pares', 'defuncion', 'defuncio', 'acolliment', 'centre de menors', 'tutela', 'custodia',
  'enuresi', 'encopresi', 'tic\\w? nervios\\w*', 'convulsi\\w*', 'cancer', 'leucemi\\w*', 'quimioterap\\w*', 'operacion quirurgica', 'intervencion quirurgica',
].join('|') + ')(?![a-z0-9])')

/** ¿La frase habla de salud, diagnósticos o servicios? */
export const esSalut = (frase: string) => SIGLES.test(frase) || PARAULES.test(plegar(frase))

/** Quita las frases de salud. Devuelve el texto que queda y cuántas se han quitado. */
export function treireSalut(text: string): { text: string; trets: number } {
  let trets = 0
  const linies = text.split('\n').map((linia) => {
    const fs = frases(linia)
    const bones = fs.filter((f) => { const s = esSalut(f); if (s) trets++; return !s })
    return bones.join(' ')
  })
  return { text: linies.filter((l) => l.trim()).join('\n'), trets }
}
