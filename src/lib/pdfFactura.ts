// PDF de un presupuesto, una propuesta de proyecto (presupuesto con imágenes del diseño) o una factura de Pretzhet
// (decisión 0043). Sigue el estilo de las facturas hechas a mano: color de la marca, nombre comercial arriba, logo,
// emisor y cliente en dos columnas, tabla con cabecera de color, despedida y firma. Se genera en el aparato con pdf-lib.
import type { PDFFont, PDFImage, PDFPage, RGB } from 'pdf-lib'
import type { DatosEmisor, DocumentoVenta, MarcaEmisor, TamanoImagen } from '../data/types'
import { calcularTotales, firmaDe } from './facturacion'
import { colorClaro } from './logos'

export interface TextosPdf {
  titulo: string
  /** Título cuando el presupuesto lleva imágenes («Propuesta de proyecto»). */
  propuesta: string
  /** Encabezado de la tabla en una propuesta («Presupuesto»). */
  presupuesto: string
  numero: string
  fecha: string
  validoHasta: string
  de: string
  para: string
  nif: string
  concepto: string
  cantidad: string
  precio: string
  importe: string
  base: string
  iva: string
  irpf: string
  total: string
  notas: string
  pago: string
  pagoEn: string
  dias: string
  pagina: string
  preciosSinIva: string
}

const ANCHO = 595.28
const ALTO = 841.89
const M = 50
const ABAJO = 62
/** Lo que ocupa el título «Presupuesto» de una propuesta. */
const ALTO_TITULO = 24
export const COLOR_MARCA = '#357ca5'

/** Parte del ancho que ocupa cada tamaño de imagen. */
export const FRACCION_IMAGEN: Record<TamanoImagen, number> = { pequena: 1 / 3, mediana: 1 / 2, grande: 1 }
/** Sin tamaño elegido: una sola ocupa el ancho; dos o cuatro, la mitad; tres, cinco o más, un tercio. */
export const fraccionAuto = (n: number) => (n === 1 ? 1 : n === 2 || n === 4 ? 1 / 2 : 1 / 3)

/** Reparte las imágenes en filas, por orden: caben en la misma fila mientras sus anchos no pasen del total. */
export function repartirFilas(tamanos: (TamanoImagen | undefined)[]) {
  const auto = fraccionAuto(tamanos.length)
  const filas: { indice: number; fraccion: number }[][] = []
  let fila: { indice: number; fraccion: number }[] = []
  let suma = 0
  tamanos.forEach((t, indice) => {
    const fraccion = t ? FRACCION_IMAGEN[t] : auto
    if (fila.length && suma + fraccion > 1 + 1e-6) { filas.push(fila); fila = []; suma = 0 }
    fila.push({ indice, fraccion })
    suma += fraccion
  })
  if (fila.length) filas.push(fila)
  return filas
}

const aBytes = (dataUrl: string) => Uint8Array.from(atob(dataUrl.split(',')[1] ?? ''), (ch) => ch.charCodeAt(0))

/** Caja de la firma o el sello (puntos): cabe un sello redondo de unos 4 cm sin que una firma alargada crezca de más. */
const ANCHO_FIRMA = 200
const ALTO_FIRMA = 115

export async function generarPdfDocumento(doc: DocumentoVenta, emisor: DatosEmisor, marca: MarcaEmisor | undefined, imagenes: { datos: string; tamano?: TamanoImagen }[], tx: TextosPdf, lang: 'oc' | 'es') {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255)
  const tinte = (c: RGB, k: number) => rgb(1 - (1 - c.red) * k, 1 - (1 - c.green) * k, 1 - (1 - c.blue) * k)
  const colorMarca = /^#[0-9a-f]{6}$/i.test(marca?.color ?? '') ? marca!.color : COLOR_MARCA
  const base = hex(colorMarca)
  // Sobre colores claros (amarillo, cian) el texto va oscuro y los títulos de color, un poco más oscuros.
  const claro = colorClaro(colorMarca)
  const tinta = hex('#1f2933')
  const c = {
    tinta, gris: hex('#5b6573'), suave: hex('#8a94a1'), linea: hex('#d5dbe2'), marca: base, fondo: tinte(base, 0.08),
    sobreMarca: claro ? tinta : rgb(1, 1, 1), tituloMarca: claro ? rgb(base.red * 0.62, base.green * 0.62, base.blue * 0.62) : base,
  }
  const nombreMarca = marca?.nombre || emisor.nombre
  const local = lang === 'oc' ? 'ca-ES' : 'es-ES'
  const eur = (n: number, max = 2) => n.toLocaleString(local, { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: max })
  const num = (n: number) => n.toLocaleString(local, { maximumFractionDigits: 2 })
  const fecha = (f: string) => new Date(`${f.slice(0, 10)}T12:00`).toLocaleDateString(local, { day: 'numeric', month: 'numeric', year: 'numeric' })
  const esPropuesta = doc.tipo === 'presupuesto' && imagenes.length > 0
  const titulo = esPropuesta ? tx.propuesta : tx.titulo

  const pdf = await PDFDocument.create()
  pdf.setTitle(`${titulo} ${doc.numero}`)
  pdf.setAuthor(nombreMarca)
  pdf.setProducer('Ahèrs')
  const normal = await pdf.embedFont(StandardFonts.Helvetica)
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold)
  const permitidos = new Set(normal.getCharacterSet())
  // Helvetica estándar solo admite WinAnsi: lo demás (emojis…) se quita.
  const limpio = (s: string) => [...s.normalize('NFC')].map((ch) => (ch === '\n' || permitidos.has(ch.codePointAt(0) ?? 0) ? ch : '')).join('')
  const partir = (texto: string, fuente: PDFFont, tam: number, ancho: number) => {
    const out: string[] = []
    for (const parrafo of limpio(texto).split(/\r?\n/)) {
      let linea = ''
      for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
        const cand = linea ? `${linea} ${palabra}` : palabra
        if (linea && fuente.widthOfTextAtSize(cand, tam) > ancho) { out.push(linea); linea = palabra } else linea = cand
      }
      out.push(linea)
    }
    return out
  }
  const imagen = async (dataUrl?: string): Promise<PDFImage | undefined> => {
    if (!dataUrl) return undefined
    try {
      return dataUrl.startsWith('data:image/png') ? await pdf.embedPng(aBytes(dataUrl)) : await pdf.embedJpg(aBytes(dataUrl))
    } catch {
      return undefined
    }
  }
  const logo = await imagen(marca?.logo)
  const firma = await imagen(firmaDe(emisor, doc))
  const fotos = (await Promise.all(imagenes.map(async (i) => ({ img: await imagen(i.datos), tamano: i.tamano }))))
    .filter((x): x is { img: PDFImage; tamano: TamanoImagen | undefined } => Boolean(x.img))

  const paginas: PDFPage[] = []
  let p!: PDFPage
  let y = 0
  const texto = (s: string, x: number, yy: number, o: { fuente?: PDFFont; tam?: number; color?: RGB; derecha?: boolean } = {}) => {
    const fuente = o.fuente ?? normal
    const tam = o.tam ?? 10
    const t = limpio(s)
    p.drawText(t, { x: o.derecha ? x - fuente.widthOfTextAtSize(t, tam) : x, y: yy, size: tam, font: fuente, color: o.color ?? c.tinta })
  }
  const encajar = (img: PDFImage, ancho: number, alto: number) => {
    const k = Math.min(ancho / img.width, alto / img.height)
    return { width: img.width * k, height: img.height * k }
  }
  const nuevaPagina = () => {
    p = pdf.addPage([ANCHO, ALTO])
    paginas.push(p)
    p.drawRectangle({ x: M, y: ALTO - 44, width: ANCHO - 2 * M, height: 3, color: c.marca })
    y = ALTO - 70
  }
  const sitio = (alto: number) => { if (y - alto < ABAJO) nuevaPagina() }
  nuevaPagina()

  // Cabecera: el logo de la marca (o su nombre) a la izquierda; tipo de documento, número y fechas a la derecha.
  const yCab = y
  let altoLogo = 36
  if (logo) {
    const t = encajar(logo, 160, 80)
    p.drawImage(logo, { x: M, y: yCab - t.height + 14, ...t })
    altoLogo = t.height
  } else {
    partir(nombreMarca.toUpperCase(), negrita, 17, ANCHO / 2 - M).slice(0, 2).forEach((l, i) => texto(l, M, yCab - 6 - i * 20, { fuente: negrita, tam: 17, color: c.tituloMarca }))
  }
  const tamTitulo = titulo.length > 14 ? 20 : 26
  texto(titulo.toUpperCase(), ANCHO - M, yCab - 8, { tam: tamTitulo, color: c.gris, derecha: true })
  const meta: [string, string][] = [
    [tx.numero, doc.numero], [tx.fecha, fecha(doc.fecha)],
    ...(doc.validoHasta ? [[tx.validoHasta, fecha(doc.validoHasta)] as [string, string]] : []),
  ]
  meta.forEach(([k, v], i) => {
    const yy = yCab - 30 - i * 14
    texto(v, ANCHO - M, yy, { fuente: negrita, derecha: true })
    texto(`${k}  `, ANCHO - M - negrita.widthOfTextAtSize(limpio(v), 10), yy, { color: c.gris, derecha: true })
  })
  y = yCab - Math.max(30 + meta.length * 14, altoLogo) - 22

  // Emisor y cliente en dos columnas.
  const anchoCol = (ANCHO - 2 * M - 24) / 2
  const columna = (etiqueta: string, lineas: string[]) => {
    const filas = lineas.filter(Boolean).flatMap((l, i) => partir(l, i === 0 ? negrita : normal, 10, anchoCol).map((t) => ({ t, b: i === 0 })))
    return { alto: 18 + filas.length * 13.5, dibujar: (x: number) => {
      texto(etiqueta.toUpperCase(), x, y, { fuente: negrita, tam: 8, color: c.tituloMarca })
      filas.forEach((f, i) => texto(f.t, x, y - 16 - i * 13.5, { fuente: f.b ? negrita : normal }))
    } }
  }
  const cl = doc.cliente
  const de = columna(tx.de, [emisor.nombre, emisor.nif && `${tx.nif} ${emisor.nif}`, emisor.direccion, emisor.email ?? '', emisor.telefono ?? ''])
  const para = columna(tx.para, [cl.nombre || '—', cl.nif ? `${tx.nif} ${cl.nif}` : '', cl.direccion ?? '', cl.email ?? ''])
  de.dibujar(M)
  para.dibujar(M + anchoCol + 24)
  y -= Math.max(de.alto, para.alto) + 14

  if (doc.asunto?.trim()) {
    const lineas = partir(doc.asunto, negrita, 13, ANCHO - 2 * M)
    lineas.forEach((t, i) => texto(t, M, y - i * 16, { fuente: negrita, tam: 13 }))
    y -= lineas.length * 16 + 8
  }

  // Medidas de lo que va después de las imágenes (tabla, totales, pago, notas, despedida y firma), para decidir
  // si cabe todo en la página: así se encogen un poco las imágenes o se pasa entero a la página siguiente.
  const tot = calcularTotales(doc)
  const col = { cant: ANCHO - M - 200, precio: ANCHO - M - 92, importe: ANCHO - M - 8 }
  const anchoConcepto = col.cant - 56 - (M + 8)
  const lineasTabla = tot.lineas.filter((l) => l.concepto.trim() || l.precio)
  const filasTot: [string, string][] = [
    ...(doc.iva || doc.irpf ? [[tx.base, eur(tot.base)] as [string, string]] : []),
    ...(doc.iva ? [[`${tx.iva} ${num(doc.iva)} %`, eur(tot.cuotaIva)] as [string, string]] : []),
    ...(doc.irpf ? [[`${tx.irpf} ${num(doc.irpf)} %`, `-${eur(tot.cuotaIrpf)}`] as [string, string]] : []),
  ]
  const pago = [
    emisor.iban && `IBAN ${emisor.iban}`,
    doc.tipo === 'factura' && doc.diasPago ? `${tx.pagoEn} ${doc.diasPago} ${tx.dias}` : '',
    emisor.pie,
  ].filter(Boolean).join('\n')
  const altoBloque = (titulo: string, cuerpo: string) => (cuerpo.trim() ? (titulo ? 14 : 0) + partir(cuerpo, normal, 10, ANCHO - 2 * M).length * 13 + 14 : 0)
  const altoFirma = firma ? encajar(firma, ANCHO_FIRMA, ALTO_FIRMA).height : 0
  const altoTabla = 22 + lineasTabla.reduce((s, l) => s + 10 + partir(l.concepto || '—', normal, 10, anchoConcepto).length * 13, 0)
    + (doc.preciosConIva && doc.iva ? 12 : 0) + 14
  const altoResto = altoTabla + filasTot.length * 16 + 58 + altoBloque(tx.pago, pago) + altoBloque(tx.notas, doc.notas ?? '')
    + altoBloque('', emisor.despedida ?? '') + altoFirma

  // Propuesta de proyecto: las imágenes del diseño en marcos del color de la marca. Cada una ocupa un tercio, la mitad o
  // todo el ancho (la elegida o, sin elegir, según cuántas haya) y van por orden en filas. Cada fila mide lo que piden
  // sus imágenes, con un máximo según el tamaño.
  if (fotos.length) {
    const hueco = 10
    const marco = 6
    const anchoUtil = ANCHO - 2 * M
    const anchoDe = (fraccion: number) => fraccion * (anchoUtil + hueco) - hueco
    const maximoDe = (fraccion: number) => (fraccion > 0.6 ? 340 : fraccion > 0.4 ? 220 : 150)
    const filas = repartirFilas(fotos.map((f) => f.tamano)).map((celdas) => {
      const natural = Math.max(...celdas.map((c) => (fotos[c.indice].img.height / fotos[c.indice].img.width) * (anchoDe(c.fraccion) - 2 * marco))) + 2 * marco
      const maximo = Math.max(...celdas.map((c) => maximoDe(c.fraccion)))
      return { celdas, alto: Math.min(maximo, natural), natural }
    })
    const altoFila = (f: (typeof filas)[number], e: number) => Math.max(70, Math.min(f.natural, f.alto * e))
    const altoFotos = (e: number) => filas.reduce((s, f) => s + altoFila(f, e) + hueco, 0)
    // Con los tamaños sin elegir: si encogiendo las imágenes (hasta el 60 %) cabe todo en esta página, se encogen lo
    // justo; si ni así cabe, el presupuesto pasa entero a la página siguiente y las imágenes crecen para llenar la suya.
    // Si se ha elegido el tamaño de alguna, se respeta.
    const cabe = (e: number) => 6 + altoFotos(e) + ALTO_TITULO + altoResto + 10 <= y - ABAJO
    const llena = (e: number) => 6 + altoFotos(e) + 10 <= y - ABAJO
    const elegido = fotos.some((f) => f.tamano)
    const escala = elegido ? 1 : [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6].find(cabe) ?? [2, 1.8, 1.6, 1.4, 1.2].find(llena) ?? 1
    y -= 6
    for (const fila of filas) {
      const alto = altoFila(fila, escala)
      sitio(alto + hueco)
      // Una fila que no llena el ancho va centrada.
      const anchoFila = fila.celdas.reduce((s, c) => s + anchoDe(c.fraccion) + hueco, -hueco)
      let x = M + (anchoUtil - anchoFila) / 2
      for (const celda of fila.celdas) {
        const img = fotos[celda.indice].img
        const ancho = anchoDe(celda.fraccion)
        const t = encajar(img, ancho - 2 * marco, alto - 2 * marco)
        // El marco se ajusta a la imagen y queda centrado en su sitio de la fila.
        const anchoMarco = t.width + 2 * marco
        const altoMarco = t.height + 2 * marco
        const xMarco = x + (ancho - anchoMarco) / 2
        const yMarco = y - alto + (alto - altoMarco) / 2
        p.drawRectangle({ x: xMarco, y: yMarco, width: anchoMarco, height: altoMarco, color: c.fondo, borderColor: c.marca, borderWidth: 0.8 })
        p.drawImage(img, { x: xMarco + marco, y: yMarco + marco, ...t })
        x += ancho + hueco
      }
      y -= alto + hueco
    }
    // El presupuesto va entero en una página si cabe en una: no se parte entre la de las imágenes y la siguiente.
    if (y - ALTO_TITULO - altoResto - 10 < ABAJO && ALTO_TITULO + altoResto + 10 <= ALTO - 70 - ABAJO) nuevaPagina()
    else sitio(60)
    y -= 10
    texto(tx.presupuesto.toUpperCase(), M, y, { fuente: negrita, tam: 13, color: c.gris })
    y -= 14
  }

  // Tabla de conceptos.
  const cabeceraTabla = () => {
    p.drawRectangle({ x: M, y: y - 22, width: ANCHO - 2 * M, height: 22, color: c.marca })
    texto(tx.concepto, M + 8, y - 15, { fuente: negrita, tam: 9.5, color: c.sobreMarca })
    texto(tx.cantidad, col.cant, y - 15, { fuente: negrita, tam: 9.5, color: c.sobreMarca, derecha: true })
    texto(tx.precio, col.precio, y - 15, { fuente: negrita, tam: 9.5, color: c.sobreMarca, derecha: true })
    texto(tx.importe, col.importe, y - 15, { fuente: negrita, tam: 9.5, color: c.sobreMarca, derecha: true })
    y -= 22
  }
  sitio(60)
  cabeceraTabla()
  lineasTabla.forEach((l, i) => {
    const lineas = partir(l.concepto || '—', normal, 10, anchoConcepto)
    const alto = 10 + lineas.length * 13
    if (y - alto < ABAJO + 20) { nuevaPagina(); cabeceraTabla() }
    if (i % 2) p.drawRectangle({ x: M, y: y - alto, width: ANCHO - 2 * M, height: alto, color: c.fondo })
    lineas.forEach((t, j) => texto(t, M + 8, y - 15 - j * 13))
    texto(num(l.cantidad), col.cant, y - 15, { derecha: true })
    // Sin IVA, el precio por unidad puede necesitar más de dos decimales para cuadrar con el importe.
    texto(eur(l.precioSinIva, 4), col.precio, y - 15, { derecha: true })
    texto(eur(l.importe), col.importe, y - 15, { derecha: true })
    y -= alto
  })
  p.drawLine({ start: { x: M, y }, end: { x: ANCHO - M, y }, thickness: 1, color: c.tinta })
  if (doc.preciosConIva && doc.iva) { y -= 12; texto(tx.preciosSinIva, M + 8, y, { tam: 8, color: c.suave }) }
  y -= 14

  // Totales: sin IVA ni IRPF, solo el total.
  sitio(filasTot.length * 16 + 44)
  const xTot = ANCHO - M - 230
  filasTot.forEach(([k, v], i) => {
    texto(k, xTot, y - 12 - i * 16, { color: c.gris })
    texto(v, ANCHO - M - 8, y - 12 - i * 16, { derecha: true })
  })
  y -= filasTot.length * 16 + 6
  p.drawRectangle({ x: xTot - 10, y: y - 30, width: ANCHO - M - xTot + 10, height: 30, color: c.marca })
  texto(tx.total.toUpperCase(), xTot, y - 20, { fuente: negrita, tam: 11, color: c.sobreMarca })
  texto(eur(tot.total), ANCHO - M - 8, y - 21, { fuente: negrita, tam: 15, color: c.sobreMarca, derecha: true })
  y -= 52

  // Forma de pago, notas, despedida y firma.
  const bloque = (titulo: string, cuerpo: string) => {
    const lineas = partir(cuerpo, normal, 10, ANCHO - 2 * M)
    sitio(18 + lineas.length * 13)
    if (titulo) { texto(titulo.toUpperCase(), M, y, { fuente: negrita, tam: 8, color: c.tituloMarca }); y -= 14 }
    lineas.forEach((t, i) => texto(t, M, y - i * 13, { color: c.gris }))
    y -= lineas.length * 13 + 14
  }
  if (pago) bloque(tx.pago, pago)
  if (doc.notas?.trim()) bloque(tx.notas, doc.notas)
  if (emisor.despedida?.trim()) bloque('', emisor.despedida)
  if (firma) {
    const t = encajar(firma, ANCHO_FIRMA, ALTO_FIRMA)
    sitio(t.height + 6)
    p.drawImage(firma, { x: M, y: y - t.height + 6, ...t })
    y -= t.height
  }

  paginas.forEach((pg, i) => {
    p = pg
    pg.drawRectangle({ x: M, y: 42, width: ANCHO - 2 * M, height: 1, color: c.marca })
    texto([nombreMarca, emisor.nif && `${tx.nif} ${emisor.nif}`].filter(Boolean).join(' · '), M, 28, { tam: 8, color: c.suave })
    texto(`${titulo} ${doc.numero}${paginas.length > 1 ? ` · ${tx.pagina} ${i + 1}/${paginas.length}` : ''}`, ANCHO - M, 28, { tam: 8, color: c.suave, derecha: true })
  })
  return pdf.save()
}

/** Comparte el PDF (WhatsApp, Mail…) si el aparato sabe; si no, lo descarga. */
export async function compartirPdf(bytes: Uint8Array, nombre: string) {
  const archivo = new File([bytes.slice().buffer as ArrayBuffer], nombre, { type: 'application/pdf' })
  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: nombre.replace(/\.pdf$/, '') })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(archivo)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
