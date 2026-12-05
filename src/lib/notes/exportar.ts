// Exportar las notas finales para pasarlas a Esfer@ a mano (decisión 0038): texto con tabuladores, CSV e impresión.
import type { AreaNota, NotesAlumne } from './arees'
import { NOM_NOTA } from './arees'

export interface FilaExport { nom: string; notes?: NotesAlumne }

/** Tabla: alumno y una columna por área (nombres oficiales en catalán), con el código de la nota. */
export function taulaNotes(arees: AreaNota[], files: FilaExport[]): string[][] {
  return [['Alumne', ...arees.map((a) => a.ca || a.oc)], ...files.map((f) => [f.nom, ...arees.map((a) => f.notes?.[a.id]?.v ?? '')])]
}

/** Para «Copiar» y pegar en una hoja de cálculo: separado por tabuladores. */
export const tsvNotes = (arees: AreaNota[], files: FilaExport[]) =>
  taulaNotes(arees, files).map((r) => r.map((c) => c.replace(/[\t\n]+/g, ' ')).join('\t')).join('\n')

/** CSV con «;» (Excel en catalán/castellano) y BOM para que se lean bien los acentos. */
export function csvNotes(arees: AreaNota[], files: FilaExport[]): string {
  const q = (c: string) => (/[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)
  return '﻿' + taulaNotes(arees, files).map((r) => r.map(q).join(';')).join('\r\n') + '\r\n'
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Página HTML para imprimir (A4 apaisado), con la leyenda de las notas. */
export function htmlNotes(titol: string, arees: AreaNota[], files: FilaExport[]): string {
  const [cap, ...cos] = taulaNotes(arees, files)
  return `<!doctype html><html lang="ca"><head><meta charset="utf-8"><title>${esc(titol)}</title><style>
@page{size:A4 landscape;margin:10mm}body{font:11px system-ui,sans-serif;color:#000}h1{font-size:15px}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #777;padding:4px;text-align:center}
th{font-size:9px;vertical-align:bottom}td:first-child,th:first-child{text-align:left;white-space:nowrap}p{font-size:10px}
</style></head><body><h1>${esc(titol)}</h1><table><thead><tr>${cap.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${
  cos.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p>${Object.entries(NOM_NOTA).map(([k, v]) => `${k} - ${esc(v)}`).join(' · ')}</p></body></html>`
}

/** Texto de las alertas para el acta (una línea por alumno). Puro. */
export function textAlertes(titol: string, linies: { nom: string; na: string[]; diferents: string[] }[]): string {
  return [`${titol}:`, ...linies.map((l) => `- ${l.nom}: ${[...(l.na.length ? [`NA (${l.na.join(', ')})`] : []), ...l.diferents].join('; ')}.`)].join('\n')
}
