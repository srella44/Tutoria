// «ACTA SESSION D'AVALORACION» en .docx (decisión 0036): cabecera, párrafo del grupo y tabla Alumne | Observacion.
// Un documento Word mínimo hecho a mano con fflate (sin dependencias nuevas). Lógica pura.
import { strToU8, zipSync } from 'fflate'

export interface DadesActa {
  trimestre: 1 | 2 | 3
  curs: string
  classa: string
  tutor: string
  data: string
  grop: string
  files: { nom: string; obs: string; acords?: string }[]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  // Caracteres de control no válidos en XML 1.0.
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')

const run = (text: string, negreta = false) => text.split('\n').map((l, i) =>
  `${i ? '<w:r><w:br/></w:r>' : ''}<w:r>${negreta ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${esc(l)}</w:t></w:r>`).join('')
const para = (text: string, negreta = false) => `<w:p>${run(text, negreta)}</w:p>`
const cela = (text: string, w: number, negreta = false) =>
  `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${para(text, negreta)}</w:tc>`

/** Texto plano del acta (para «Copiar»), en el mismo orden que el .docx. */
export function textActa(d: DadesActa): string {
  const cap = [`ACTA SESSION D'AVALORACION · ${d.trimestre}au TRIMÈSTRE`, `Cors: ${d.curs} · Classa: ${d.classa} · Tutor/a: ${d.tutor} · Data: ${d.data}`]
  const files = d.files.map((f) => `${f.nom}: ${[f.obs.trim(), f.acords?.trim() ? `Acòrds: ${f.acords.trim()}` : ''].filter(Boolean).join(' ')}`)
  return [...cap, '', 'OBSERVACIONS', d.grop.trim(), '', ...files].join('\n')
}

export function docxActa(d: DadesActa): Uint8Array {
  const amb = d.files.some((f) => f.acords?.trim())
  const ws = amb ? [2600, 4200, 2600] : [2800, 6600]
  const cap = `<w:tr>${cela('Alumne', ws[0], true)}${cela('Observacion', ws[1], true)}${amb ? cela('Acòrds', ws[2], true) : ''}</w:tr>`
  const files = d.files.map((f) => `<w:tr>${cela(f.nom, ws[0])}${cela(f.obs, ws[1])}${amb ? cela(f.acords ?? '', ws[2]) : ''}</w:tr>`).join('')
  const vora = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((v) => `<w:${v} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`).join('')
  const taula = `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${vora}</w:tblBorders></w:tblPr><w:tblGrid>${ws.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${cap}${files}</w:tbl>`
  const cos = [
    para(`ACTA SESSION D'AVALORACION · ${d.trimestre}au TRIMÈSTRE`, true),
    para(`Cors: ${d.curs}    Classa: ${d.classa}`), para(`Tutor/a: ${d.tutor}    Data: ${d.data}`),
    para('OBSERVACIONS', true), para(d.grop), para(''), taula, para(''),
  ].join('')
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${cos}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`
  return zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml': strToU8(document),
  })
}
