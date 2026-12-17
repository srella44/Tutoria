// Ahèrs › Presupuestos y facturas de Pretzhet (decisión 0043). Página «?ver=facturas»: lista, datos del emisor y editor.
// Se puede abrir con «&nuevo=presupuesto|factura&de=<id del encargo>» para empezar desde un encargo.
import clsx from 'clsx'
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, FileText, ImagePlus, Plus, Receipt, Settings2, Share, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Campo, Grupo, claseInput, claseTextarea, Hoja, TextareaCrece } from '../components/Hoja'
import { PageHeader } from '../components/ui'
import { useStore } from '../data/store'
import type { ClienteDocumento, ClienteRegistrado, DatosEmisor, DocumentoVenta, ImagenDocumento, LineaDocumento, MarcaEmisor, TamanoImagen, TipoDocumento } from '../data/types'
import { comoBorrador, facturaCompleta, faltaFactura, siguienteNumero, calcularTotales, clientesConocidos, clientesRegistrados, documentoNuevo, documentosDe, documentosDeCliente, emisorCompleto, emisorDe, emisorVacio, facturaDePresupuesto, firmaDe, firmasDe, imagenesDe, marcaDe, nombreArchivo, numeroRepetido, registrarCliente } from '../lib/facturacion'
import { nombreLengua, textosDe, useI18n, type Lang } from '../lib/i18n'
import { prepararLogo } from '../lib/logos'
import { COLOR_MARCA, compartirPdf, generarPdfDocumento, repartirFilas, type TextosPdf } from '../lib/pdfFactura'

const eur = (n: number, lang: string) => n.toLocaleString(lang === 'oc' ? 'ca-ES' : 'es-ES', { style: 'currency', currency: 'EUR' })
const IVAS = [21, 10, 4, 0]
const vacio = (s?: string) => s?.trim() || undefined
const LENGUAS: Lang[] = ['oc', 'es']

/** Hace el PDF y lo comparte; sin datos del emisor, avisa y abre su formulario. */
function useCompartir(onFaltaEmisor: () => void) {
  const { t, lang } = useI18n()
  const { facturacion } = useStore()
  const [ocupado, setOcupado] = useState(false)
  /** `imagenes`: las del editor abierto (aún sin guardar); si no, las guardadas. */
  const compartir = async (doc: DocumentoVenta, imagenes?: Pick<ImagenDocumento, 'datos' | 'tamano'>[]) => {
    if (doc.borrador || (doc.tipo === 'factura' && !facturaCompleta(doc))) return
    const emisor = emisorDe(facturacion)
    if (!emisor || !emisorCompleto(emisor)) {
      alert(t.fcFaltaEmisor)
      onFaltaEmisor()
      return
    }
    // El PDF va en la lengua del documento, que puede no ser la de la app.
    const lengua = doc.lengua ?? lang
    const x = textosDe(lengua)
    const fotos = doc.tipo === 'presupuesto' ? imagenes ?? imagenesDe(facturacion, doc.id) : []
    const titulo = doc.tipo === 'factura' ? x.fcFactura : fotos.length ? x.fcPropuesta : x.fcPresupuesto
    const textos: TextosPdf = {
      titulo: doc.tipo === 'factura' ? x.fcFactura : x.fcPresupuesto, propuesta: x.fcPropuesta, presupuesto: x.fcPresupuesto,
      numero: x.fcNumero, fecha: x.fcFecha, validoHasta: x.fcValidoHasta, de: x.fcDe, para: x.fcPara, nif: x.fcNif,
      concepto: x.fcConcepto, cantidad: x.fcCantidad, precio: x.fcPrecio, importe: x.fcImporte, base: x.fcBase, iva: x.fcIva,
      irpf: x.fcIrpf, total: x.fcTotal, notas: x.fcNotas, pago: x.fcPago, pagoEn: x.fcPagoEn, dias: x.fcDias,
      pagina: x.fcPagina, preciosSinIva: x.fcPreciosSinIva,
    }
    setOcupado(true)
    try {
      const bytes = await generarPdfDocumento(doc, emisor, marcaDe(emisor, doc), fotos, textos, lengua)
      await compartirPdf(bytes, nombreArchivo(doc, titulo))
    } finally {
      setOcupado(false)
    }
  }
  return { compartir, ocupado }
}

export function Facturas() {
  const { t, lang } = useI18n()
  const { facturacion, quehaceres } = useStore()
  const [params, setParams] = useSearchParams()
  const docs = documentosDe(facturacion)
  const emisor = emisorDe(facturacion)
  // Si se llega desde un encargo, el editor se abre ya con sus datos.
  const [editando, setEditando] = useState<DocumentoVenta | undefined>(() => {
    const nuevo = params.get('nuevo')
    if (nuevo !== 'presupuesto' && nuevo !== 'factura') return undefined
    return documentoNuevo(nuevo, facturacion, quehaceres.find((q) => q.id === params.get('de')), undefined, lang)
  })
  // El acceso inferior a Facturas vuelve a su lista incluso desde Clientes o Presupuestos.
  const tipo = params.get('tipo') ?? params.get('nuevo')
  const vista = tipo === 'presupuesto' || tipo === 'clientes' ? tipo : 'factura'
  const setVista = (s: TipoDocumento | 'clientes') => {
    setParams(s === 'factura' ? { ver: 'facturas' } : { ver: 'facturas', tipo: s }, { replace: true })
  }
  const [editandoEmisor, setEditandoEmisor] = useState(false)
  const [editandoCliente, setEditandoCliente] = useState<ClienteRegistrado>()
  const clientes = clientesRegistrados(facturacion)
  const nuevoCliente = (): ClienteRegistrado => ({ id: crypto.randomUUID(), tipo: 'cliente', nombre: '' })
  const { compartir, ocupado } = useCompartir(() => setEditandoEmisor(true))
  useEffect(() => {
    // pdf-lib se carga ya, para que al compartir el iPhone no pierda el toque del dedo esperando.
    void import('pdf-lib')
    if (!params.has('nuevo')) return
    const p = new URLSearchParams(params)
    if (p.get('nuevo') === 'presupuesto') p.set('tipo', 'presupuesto')
    else p.delete('tipo')
    p.delete('nuevo')
    p.delete('de')
    setParams(p, { replace: true })
  }, [params, setParams])

  const lista = docs.filter((d) => d.tipo === vista).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.numero.localeCompare(a.numero))
  const grupo = (d: DocumentoVenta) => d.borrador ? t.fcBorradores : d.fecha.slice(0, 4)
  const grupos = [...new Set(lista.map(grupo))].sort((a, b) => b.localeCompare(a))
  const facturados = new Set(docs.filter((d) => !d.borrador).map((d) => d.presupuestoId).filter(Boolean))

  return (
    <>
      <PageHeader title={<span className="max-[359px]:text-base">{t.fcTitulo}</span>} />
      <div className="mis-pendents mx-auto max-w-3xl space-y-3 px-4 py-4">
        <div className="flex flex-col gap-3 sm:flex-row-reverse sm:items-center">
          <button onClick={() => (vista === 'clientes' ? setEditandoCliente(nuevoCliente()) : setEditando(documentoNuevo(vista, facturacion, undefined, undefined, lang)))}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-(--mp-acento) px-4 font-bold text-white shadow-sm active:scale-[.98]">
            <Plus size={21} aria-hidden />{vista === 'factura' ? t.fcNuevaFactura : vista === 'presupuesto' ? t.fcNuevoPresupuesto : t.fcNuevoCliente}
          </button>
          <div className="grid min-w-0 flex-1 grid-cols-[1fr_1.25fr_1fr] rounded-2xl border border-line bg-surface p-1 sm:grid-cols-3" role="group" aria-label={t.fcTitulo}>
            {(['factura', 'presupuesto', 'clientes'] as const).map((x) => (
              <button key={x} aria-pressed={vista === x} onClick={() => setVista(x)}
                className={clsx('flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-xs font-semibold min-[380px]:text-sm',
                  vista === x ? 'bg-ink text-white' : 'text-muted')}>
                {x === 'factura' ? t.fcFacturas : x === 'presupuesto' ? t.fcPresupuestos : t.fcClientes}
                <span className="text-xs tabular-nums">{x === 'clientes' ? clientes.length : docs.filter((d) => d.tipo === x).length}</span>
              </button>
            ))}
          </div>
        </div>

        <button onClick={() => setEditandoEmisor(true)}
          className={clsx('flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left', emisorCompleto(emisor) ? 'border-line bg-surface' : 'border-(--mp-acento) bg-(--mp-acento)/[0.07]')}>
          <Receipt size={22} className="shrink-0 text-muted" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold uppercase text-muted">{t.fcEmisor}</span>
            <span className="block truncate font-semibold">{emisorCompleto(emisor) ? `${emisor!.nombre} · ${emisor!.nif}` : t.fcSinEmisor}</span>
          </span>
          <span className="text-sm font-semibold text-accent">{t.fcEditar}</span>
        </button>

        {vista === 'clientes' && (clientes.length === 0
          ? <p className="rounded-3xl border border-dashed border-line p-6 text-center text-sm text-muted">{t.fcSinClientes}</p>
          : (
            <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
              {clientes.map((c) => {
                const suyos = documentosDeCliente(facturacion, c)
                const facturado = suyos.filter((d) => d.tipo === 'factura' && !d.borrador).reduce((s, d) => s + calcularTotales(d).total, 0)
                return (
                  <li key={c.id}>
                    <button onClick={() => setEditandoCliente(c)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-(--mp-acento)/12 font-bold text-(--mp-acento)" aria-hidden>
                        {c.nombre.trim().charAt(0).toLocaleUpperCase() || '?'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{c.nombre || '—'}</span>
                        <span className="block truncate text-sm text-muted">{[c.nif, c.telefono, c.email].filter(Boolean).join(' · ') || t.fcSinDatosCliente}</span>
                      </span>
                      {suyos.length > 0 && (
                        <span className="shrink-0 text-right text-sm tabular-nums">
                          {facturado > 0 && <span className="block font-semibold">{eur(facturado, lang)}</span>}
                          <span className="block text-muted"><FileText size={13} className="inline align-[-2px]" aria-hidden /> {suyos.length}</span>
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          ))}

        {vista !== 'clientes' && lista.length === 0 && <p className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-muted">{vista === 'factura' ? t.fcSinFacturas : t.fcSinPresupuestos}</p>}
        {vista !== 'clientes' && grupos.map((anyo) => (
          <section key={anyo}>
            <h2 className="px-1 pb-1.5 text-sm font-semibold text-muted">{anyo}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
              {lista.filter((d) => grupo(d) === anyo).map((d) => (
                <li key={d.id} className="flex items-center gap-2 pr-2">
                  <button onClick={() => setEditando(d)} className="flex min-w-0 flex-1 items-center gap-3 px-3.5 py-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{d.cliente.nombre || d.lineas.find((l) => l.concepto.trim())?.concepto || '—'}{d.asunto && <span className="font-normal text-muted"> · {d.asunto}</span>}</span>
                      <span className="block text-sm text-muted tabular-nums">
                        {d.borrador ? <span className="font-semibold text-warn">{t.fcBorrador}</span> : d.numero} · {new Date(`${d.fecha}T12:00`).toLocaleDateString(lang === 'oc' ? 'ca-ES' : 'es-ES')}
                        {facturados.has(d.id) && <span className="ml-1.5 rounded-full bg-(--mp-verde)/12 px-2 py-0.5 text-xs font-semibold text-(--mp-verde)">{t.fcFacturado}</span>}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{eur(calcularTotales(d).total, lang)}</span>
                  </button>
                  {!d.borrador && (d.tipo !== 'factura' || facturaCompleta(d)) && <button onClick={() => void compartir(d)} disabled={ocupado} aria-label={t.fcPdf} title={t.fcPdf}
                    className="grid size-10 shrink-0 place-items-center rounded-full text-(--mp-acento) hover:bg-bg disabled:opacity-40">
                    <Share size={19} aria-hidden />
                  </button>}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="px-1 text-xs text-muted">{t.fcVerifactu}</p>
      </div>

      {editando && <EditorDocumento key={editando.id} inicial={editando} onClose={() => { if (!editandoEmisor) setEditando(undefined) }} onAbrir={(d) => { setVista(d.tipo); setEditando(d) }}
        onFaltaEmisor={() => setEditandoEmisor(true)} />}
      {editandoCliente && <EditorCliente key={editandoCliente.id} inicial={editandoCliente} onClose={() => setEditandoCliente(undefined)}
        onDocumento={(tipo, c) => { setEditandoCliente(undefined); setVista(tipo); setEditando(documentoNuevo(tipo, facturacion, undefined, undefined, lang, c)) }}
        onAbrir={(d) => { setEditandoCliente(undefined); setVista(d.tipo); setEditando(d) }} />}
      {editandoEmisor && <EditorEmisor inicial={emisor ?? emisorVacio(lang)} onClose={() => setEditandoEmisor(false)} />}
    </>
  )
}

/** Número con coma o punto decimal; mientras se escribe se guarda el texto tal cual. */
function CampoNumero({ valor, onCambiar, className, ...rest }: { valor: number; onCambiar: (n: number) => void; className?: string; 'aria-label'?: string; name?: string }) {
  const [texto, setTexto] = useState<string>()
  const mostrado = texto ?? (Number.isFinite(valor) ? String(valor).replace('.', ',') : '')
  return (
    <input inputMode="decimal" value={mostrado} className={className} {...rest}
      onChange={(e) => {
        setTexto(e.target.value)
        const n = Number(e.target.value.replace(',', '.'))
        if (e.target.value.trim() === '' || Number.isFinite(n)) onCambiar(e.target.value.trim() === '' ? 0 : n)
      }}
      onBlur={() => setTexto(undefined)} />
  )
}

function EditorDocumento({ inicial, onClose, onAbrir, onFaltaEmisor }: {
  inicial: DocumentoVenta
  onClose: () => void
  onAbrir: (d: DocumentoVenta) => void
  onFaltaEmisor: () => void
}) {
  const { t, lang } = useI18n()
  const { facturacion, quehaceres, guardarFacturacion, borrarFacturacion } = useStore()
  const docs = documentosDe(facturacion)
  const existe = docs.some((d) => d.id === inicial.id)
  const porEmitir = inicial.tipo === 'factura' && (!existe || inicial.borrador)
  const [d, setD] = useState(() => inicial.borrador ? { ...inicial, numero: siguienteNumero(docs, 'factura', inicial.fecha) } : inicial)
  const emisor = emisorDe(facturacion)
  const marcas = emisor?.marcas ?? []
  const marcaElegida = marcaDe(emisor, d)
  const guardadas = imagenesDe(facturacion, inicial.id)
  const [imagenes, setImagenes] = useState<ImagenDocumento[]>(guardadas)
  const { compartir, ocupado } = useCompartir(onFaltaEmisor)
  const cambiar = (c: Partial<DocumentoVenta>) => setD((x) => ({ ...x, ...c }))
  const cambiarCliente = (c: Partial<ClienteDocumento>) => setD((x) => ({ ...x, cliente: { ...x.cliente, ...c } }))
  const cambiarLinea = (id: string, c: Partial<LineaDocumento>) => setD((x) => ({ ...x, lineas: x.lineas.map((l) => (l.id === id ? { ...l, ...c } : l)) }))
  const conocidos = clientesConocidos(facturacion)
  const repetido = numeroRepetido(docs, d)
  const tot = calcularTotales(d)
  const encargo = d.quehacerId ? quehaceres.find((q) => q.id === d.quehacerId) : undefined
  const factura = docs.find((x) => x.presupuestoId === d.id)

  const limpio = (): DocumentoVenta => ({
    ...d,
    numero: d.numero.trim(),
    cliente: { id: d.cliente.id, nombre: d.cliente.nombre.trim(), nif: vacio(d.cliente.nif)?.toUpperCase(), direccion: vacio(d.cliente.direccion), email: vacio(d.cliente.email) },
    lineas: d.lineas.filter((l) => l.concepto.trim() || l.precio).map((l) => ({ ...l, concepto: l.concepto.trim() })),
    notas: d.notas?.trim() || undefined,
    asunto: d.asunto?.trim() || undefined,
  })
  const falta = d.tipo === 'factura' ? faltaFactura(d) : null
  const faltaEmisor = d.tipo === 'factura' && !emisorCompleto(emisor)
  const [correoIncorrecto, setCorreoIncorrecto] = useState(false)
  const revisarNumero = !d.numero.trim() || repetido
  const valido = !revisarNumero && !falta && !faltaEmisor && !correoIncorrecto
  const etiquetas = { fecha: t.fcFecha, cliente: t.fcCliente, concepto: t.fcConcepto, cantidad: t.fcCantidad, precio: t.fcPrecio, total: t.fcPositivo }
  const pendiente = (() => {
    if (revisarNumero) return { texto: t.fcNumero, campo: 'numero' }
    if (correoIncorrecto) return { texto: t.fcEmail, campo: 'email' }
    if (falta) {
      const texto = etiquetas[falta.campo]
      if (!('id' in falta)) return { texto, campo: falta.campo }
      const nombre = falta.campo === 'total' ? 'precio' : falta.campo
      return { texto, campo: falta.id ? `${nombre}-${falta.id}` : 'anadir' }
    }
    return faltaEmisor ? { texto: t.fcEmisorCorto, campo: 'emisor' } : null
  })()
  const irAlCampo = (form: HTMLFormElement | null, nombre: string) => {
    if (nombre === 'emisor') return onFaltaEmisor()
    const campo = form?.elements.namedItem(nombre)
    if (campo instanceof HTMLElement) {
      const detalle = campo.closest('details')
      if (detalle) detalle.open = true
      campo.focus({ preventScroll: true })
      campo.scrollIntoView({ block: 'center' })
    }
  }
  const conContenido = Boolean(d.cliente.nombre.trim() || d.cliente.nif?.trim() || d.cliente.email?.trim() || d.cliente.direccion?.trim() ||
    d.notas?.trim() || d.asunto?.trim() || d.lineas.some((l) => l.concepto.trim() || l.precio))
  const guardar = () => {
    // El cliente queda registrado (o se completan sus datos) y el documento guarda su id.
    const { fila, cliente } = registrarCliente(facturacion, limpio().cliente)
    if (fila) guardarFacturacion(fila)
    const x = { ...limpio(), cliente, borrador: undefined }
    setD(x)
    guardarFacturacion(x)
    // Imágenes del diseño: una fila cada una; las quitadas se borran.
    imagenes.forEach((img, orden) => guardarFacturacion({ ...img, orden }))
    guardadas.filter((g) => !imagenes.some((i) => i.id === g.id)).forEach((g) => borrarFacturacion(g.id))
    return x
  }
  const borrar = () => {
    guardadas.forEach((g) => borrarFacturacion(g.id))
    borrarFacturacion(d.id)
  }
  const anadirImagenes = async (archivos: FileList | null) => {
    const nuevas = await Promise.all([...(archivos ?? [])].map(async (f) => ({
      id: crypto.randomUUID(), tipo: 'imagen' as const, documentoId: d.id, datos: await imagenReducida(f, 1200, 'image/jpeg'), orden: 0,
    })))
    setImagenes((xs) => [...xs, ...nuevas])
  }
  const titulo = inicial.borrador ? t.fcBorrador : existe ? `${d.tipo === 'factura' ? t.fcFactura : t.fcPresupuesto} ${d.numero}` : d.tipo === 'factura' ? t.fcNuevaFactura : t.fcNuevoPresupuesto

  return (
    <Hoja titulo={titulo} onClose={onClose} textoGuardar={porEmitir ? t.fcGuardarBorrador : undefined}
      puedeGuardar={porEmitir ? conContenido : valido}
      onGuardar={() => {
        if (porEmitir) guardarFacturacion(comoBorrador(d))
        else guardar()
        onClose()
      }}
      pie={<>
        <div className="mis-pendents flex w-full flex-wrap items-center justify-between gap-x-2 border-b border-line pb-1">
          <button type="button" className="inline-flex min-h-11 min-w-0 flex-wrap items-center gap-x-2 text-sm text-muted" onClick={(ev) => ev.currentTarget.form?.querySelector('[data-totales]')?.scrollIntoView({ block: 'center' })}>
            {t.fcTotal} <output className="text-xl font-bold text-ink tabular-nums wrap-anywhere">{eur(tot.total, lang)}</output>
            <ChevronDown size={16} aria-hidden />
          </button>
          {pendiente ? (
            <button type="button" onClick={(ev) => irAlCampo(ev.currentTarget.form, pendiente.campo)} className="flex min-h-11 items-center gap-1 text-xs font-semibold text-(--mp-acento)">
              <CircleAlert size={15} aria-hidden />{t.fcRevisar} · {pendiente.texto}<ChevronRight size={14} aria-hidden />
            </button>
          ) : porEmitir && <span role="status" className="flex items-center gap-1 text-xs font-semibold text-(--mp-verde)"><CheckCircle2 size={16} aria-hidden />{t.fcLista}</span>}
        </div>
        {porEmitir ? (
          <button type="button" disabled={!valido} onClick={(ev) => {
            if (!valido || !ev.currentTarget.form?.reportValidity()) return
            guardar()
            onClose()
          }} className="mis-pendents min-h-11 flex-1 rounded-xl bg-(--mp-verde) px-2 text-sm font-bold text-white disabled:bg-bg disabled:text-muted">{t.fcEmitir}</button>
        ) : (
          <button type="button" disabled={ocupado || !valido} onClick={() => { const x = guardar(); void compartir(x, imagenes) }}
            className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-accent hover:bg-bg disabled:opacity-40">
            <Share size={17} aria-hidden /> {ocupado ? t.fcGenerando : t.fcPdf}
          </button>
        )}
      </>}>
      <div className="mis-pendents space-y-4">
        {(encargo || factura) && (
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
            {encargo && <span>{t.fcEncargo}: <b className="text-ink">{encargo.emoji} {encargo.titulo}</b></span>}
            {factura && <button type="button" onClick={() => onAbrir(factura)} className="font-semibold text-(--mp-verde) underline">{factura.borrador ? t.fcBorrador : `${t.fcFacturado} · ${factura.numero}`}</button>}
          </p>
        )}
        {d.tipo === 'presupuesto' && existe && !factura && (
          <button type="button" onClick={() => { const p = guardar(); onAbrir(facturaDePresupuesto(p, facturacion)) }}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-(--mp-verde) font-semibold text-white">
            <Receipt size={18} aria-hidden /> {t.fcHacerFactura}
          </button>
        )}
        <div className="grid grid-cols-1 gap-3 min-[350px]:grid-cols-2">
          <Campo label={porEmitir ? t.fcNumeroPropuesto : t.fcNumero}>
            <input name="numero" aria-invalid={revisarNumero} value={d.numero} onChange={(e) => cambiar({ numero: e.target.value })} className={clsx(claseInput, 'font-semibold tabular-nums', repetido && 'border-danger')} />
          </Campo>
          <Campo label={t.fcFecha}>
            <input name="fecha" type="date" value={d.fecha} onChange={(e) => {
              const fecha = e.target.value
              if (fecha) cambiar({ fecha, ...(porEmitir && d.numero === siguienteNumero(docs, 'factura', d.fecha) && { numero: siguienteNumero(docs, 'factura', fecha) }) })
            }} className={`${claseInput} min-w-0`} />
          </Campo>
          {repetido && <p className="col-span-full -mt-1 text-sm font-semibold text-danger">{t.fcNumeroRepetido}</p>}
          {porEmitir && <p className="col-span-full -mt-2 text-xs text-muted">{t.fcAvisoBorrador}</p>}
        </div>
        <button type="button" onClick={onFaltaEmisor}
          className={clsx('flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold', faltaEmisor ? 'bg-(--mp-acento)/10 text-(--mp-acento)' : 'bg-bg text-ink')}>
          {faltaEmisor ? <CircleAlert size={18} aria-hidden /> : <FileText size={18} aria-hidden />}
          <span className="min-w-0 flex-1 wrap-anywhere">{faltaEmisor ? t.fcSinEmisor : t.fcEmisorCorto}{!faltaEmisor && emisor?.nombre && ` · ${emisor.nombre}`}</span>
          <ChevronRight className="shrink-0" size={17} aria-hidden />
        </button>

        <section className="rounded-2xl border border-line px-3 pt-3">
          <label className="block">
            <span className="mb-2 flex items-center gap-2 font-bold"><UserRound size={18} className="text-accent" aria-hidden />{t.fcCliente}</span>
            <input name="cliente" list="clientes-facturacion" value={d.cliente.nombre} className={claseInput}
              onChange={(e) => {
                const c = conocidos.find((x) => x.nombre.toLocaleLowerCase() === e.target.value.trim().toLocaleLowerCase())
                if (c) setCorreoIncorrecto(false)
                // Al elegir un cliente conocido se rellenan sus datos; si se escribe otro nombre, deja de ser ese cliente.
                setD((x) => ({ ...x, cliente: c ? { ...c, nombre: e.target.value } : { ...x.cliente, id: undefined, nombre: e.target.value } }))
              }} />
            <datalist id="clientes-facturacion">{conocidos.map((c) => <option key={c.nombre} value={c.nombre} />)}</datalist>
          </label>
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold text-accent">
              <span className="min-w-0 flex-1 wrap-anywhere">{[d.cliente.nif, d.cliente.email, d.cliente.direccion].filter(Boolean).join(' · ') || t.fcFiscal}</span>
              <ChevronDown size={16} className="shrink-0 group-open:rotate-180" aria-hidden />
            </summary>
            <div className="grid grid-cols-2 gap-3 pb-3">
              <Campo label={t.fcNif}><input value={d.cliente.nif ?? ''} onChange={(e) => cambiarCliente({ nif: e.target.value })} autoCapitalize="characters" className={claseInput} /></Campo>
              <Campo label={t.fcEmail}>
                <input type="email" name="email" aria-invalid={correoIncorrecto} value={d.cliente.email ?? ''}
                  onInvalid={(e) => irAlCampo(e.currentTarget.form, 'email')}
                  onChange={(e) => { setCorreoIncorrecto(e.target.validity.typeMismatch); cambiarCliente({ email: e.target.value }) }}
                  className={clsx(claseInput, correoIncorrecto && 'border-danger')} />
              </Campo>
              <div className="col-span-2"><Campo label={t.fcDireccion}>
                <TextareaCrece value={d.cliente.direccion ?? ''} onChange={(e) => cambiarCliente({ direccion: e.target.value })} rows={2} className={claseTextarea} />
              </Campo></div>
              <p className="col-span-full text-xs text-muted">{t.fcClienteAyuda}</p>
            </div>
          </details>
        </section>

        <section>
          <h2 className="mb-2 flex items-center gap-2 font-bold"><Receipt size={18} className="text-accent" aria-hidden />{t.fcConceptos}</h2>
          <ul className="space-y-2">
            {d.lineas.map((l) => (
              <li key={l.id} className="rounded-2xl border border-line bg-surface p-2.5">
                <div className="flex items-center gap-2">
                  <input name={`concepto-${l.id}`} value={l.concepto} onChange={(e) => cambiarLinea(l.id, { concepto: e.target.value })} placeholder={t.fcConcepto} aria-label={t.fcConcepto}
                    className={clsx(claseInput, 'min-w-0 flex-1 font-medium')} />
                  <button type="button" onClick={() => cambiar({ lineas: d.lineas.filter((x) => x.id !== l.id) })} aria-label={t.fcQuitarLinea} title={t.fcQuitarLinea}
                    className="grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-bg"><X size={18} aria-hidden /></button>
                </div>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <label className="w-16 min-[380px]:w-20"><span className="mb-0.5 block text-[11px] font-semibold text-muted">{t.fcCantidad}</span>
                    <CampoNumero name={`cantidad-${l.id}`} valor={l.cantidad} onCambiar={(cantidad) => cambiarLinea(l.id, { cantidad })} className={clsx(claseInput, 'tabular-nums')} /></label>
                  <span className="pb-3 text-muted">×</span>
                  <label className="w-24 min-[380px]:w-28"><span className="mb-0.5 block text-[11px] font-semibold text-muted">{t.fcPrecio} (€)</span>
                    <CampoNumero name={`precio-${l.id}`} valor={l.precio} onCambiar={(precio) => cambiarLinea(l.id, { precio })} className={clsx(claseInput, 'tabular-nums')} /></label>
                  <span className="min-w-16 flex-1 self-center text-right font-bold tabular-nums wrap-anywhere">{eur(Math.round(l.cantidad * l.precio * 100) / 100, lang)}</span>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" name="anadir" onClick={(e) => {
            const form = e.currentTarget.form
            const id = crypto.randomUUID()
            cambiar({ lineas: [...d.lineas, { id, concepto: '', cantidad: 1, precio: 0 }] })
            requestAnimationFrame(() => irAlCampo(form, `concepto-${id}`))
          }}
            className="mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-(--mp-acento)/40 bg-(--mp-acento)/5 px-2 text-sm font-semibold text-(--mp-acento)">
            <Plus size={18} aria-hidden /> {t.fcAnadirLinea}
          </button>
        </section>

        <details className="group rounded-2xl border border-line px-3">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 py-2">
            <Settings2 size={18} aria-hidden className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <b className="block text-sm">{t.fcOpciones}</b>
              <span className="block text-xs text-muted wrap-anywhere">
                {[d.asunto || t.fcAsunto, nombreLengua[lang][d.lengua ?? lang], d.tipo === 'factura' ? t.fcDiasPago : t.fcValidoHasta, marcaElegida?.nombre].filter(Boolean).join(' · ')}
              </span>
            </span>
            <ChevronDown size={17} className="shrink-0 group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-3 pb-3">
            <Campo label={t.fcAsunto}>
              <input value={d.asunto ?? ''} onChange={(e) => cambiar({ asunto: e.target.value })} className={clsx(claseInput, 'font-semibold')} />
            </Campo>
            <div className="grid grid-cols-1 gap-3 min-[410px]:grid-cols-2">
              {d.tipo === 'presupuesto' ? (
                <div className="col-span-full"><Campo label={t.fcValidoHasta}>
                  <input type="date" value={d.validoHasta ?? ''} onChange={(e) => cambiar({ validoHasta: e.target.value || undefined })} className={`${claseInput} min-w-0`} />
                </Campo></div>
              ) : (
                <Campo label={t.fcDiasPago}>
                  <CampoNumero valor={d.diasPago ?? 0} onCambiar={(n) => cambiar({ diasPago: Math.round(n) || undefined })} className={clsx(claseInput, 'tabular-nums')} />
                </Campo>
              )}
              <div className={d.tipo === 'presupuesto' ? 'col-span-full' : undefined}>
                <SelectorLengua valor={d.lengua ?? lang} onCambiar={(lengua) => cambiar({ lengua })} />
              </div>
            </div>
            {marcas.length > 0 && (
              <Campo label={t.fcMarca}>
                <span className="flex items-center gap-3">
                  {marcaElegida?.logo && <img src={marcaElegida.logo} alt="" className="h-11 w-16 shrink-0 object-contain" />}
                  <select value={marcaElegida?.id ?? ''} onChange={(ev) => cambiar({ marcaId: ev.target.value })} className={clsx(claseInput, 'min-w-0 flex-1 font-semibold')}
                    style={{ borderColor: marcaElegida?.color }}>
                    {marcas.map((m) => <option key={m.id} value={m.id}>{m.nombre || '—'}</option>)}
                  </select>
                </span>
              </Campo>
            )}
            <SelectorFirma doc={d} onCambiar={(firmaId) => cambiar({ firmaId })} />
          </div>
        </details>

        {d.tipo === 'presupuesto' && (
          <div>
            <p className="text-xs font-semibold uppercase text-muted">{t.fcImagenes}</p>
            <p className="mb-2 text-xs text-muted">{t.fcImagenesAyuda}</p>
            <ImagenesPropuesta imagenes={imagenes} onCambiar={setImagenes} />
            <label className="mt-2 flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-sm font-semibold text-muted">
              <ImagePlus size={20} className="text-(--mp-acento)" aria-hidden />{t.fcAnadirImagenes}
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void anadirImagenes(e.target.files); e.target.value = '' }} />
            </label>
          </div>
        )}

        <section data-totales className="space-y-3">
          <h2 className="font-bold">{t.fcImpuestos}</h2>
          <ImpuestosCampos iva={d.iva} irpf={d.irpf} preciosConIva={d.preciosConIva} onCambiar={cambiar} />

          <dl className="space-y-1 rounded-2xl bg-bg p-3.5 tabular-nums">
            <Fila nombre={t.fcBase}>{eur(tot.base, lang)}</Fila>
            <Fila nombre={`${t.fcIva} ${d.iva} %`}>{eur(tot.cuotaIva, lang)}</Fila>
            {!!d.irpf && <Fila nombre={`${t.fcIrpf} ${d.irpf} %`}>−{eur(tot.cuotaIrpf, lang)}</Fila>}
            <div className="flex items-center justify-between border-t border-line pt-1.5 text-lg font-bold"><dt>{t.fcTotal}</dt><dd className="text-(--mp-verde)">{eur(tot.total, lang)}</dd></div>
          </dl>
          {!valido && d.tipo === 'factura' && <p className="text-sm text-muted">{t.fcRequisitos}</p>}
        </section>

        <Campo label={t.fcNotas}>
          <TextareaCrece value={d.notas ?? ''} onChange={(e) => cambiar({ notas: e.target.value })} rows={3} className={claseTextarea} />
        </Campo>

        {existe && (
          <button type="button" onClick={() => { if (confirm(t.fcBorrarConfirm)) { borrar(); onClose() } }}
            className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 font-semibold text-danger hover:bg-danger-soft">
            <Trash2 size={17} aria-hidden /> {t.borrar}
          </button>
        )}
      </div>
    </Hoja>
  )
}

function Fila({ nombre, children }: { nombre: string; children: ReactNode }) {
  return <div className="flex items-center justify-between text-sm"><dt className="text-muted">{nombre}</dt><dd className="font-semibold">{children}</dd></div>
}

/** IVA, retención y si los precios ya llevan el IVA (en cada documento y, por defecto, en los datos del emisor). */
function ImpuestosCampos({ iva, irpf, preciosConIva, onCambiar }: {
  iva: number
  irpf?: number
  preciosConIva: boolean
  onCambiar: (c: { iva?: number; irpf?: number; preciosConIva?: boolean }) => void
}) {
  const { t } = useI18n()
  return (
    <div className="space-y-3">
      <div className="grid gap-3 min-[450px]:grid-cols-2">
        <Grupo label={`${t.fcIva} (%)`}>
          <div className="flex gap-1">
            {IVAS.map((v) => (
              <button key={v} type="button" onClick={() => onCambiar({ iva: v })} aria-pressed={iva === v}
                className={clsx('h-11 flex-1 rounded-xl border text-sm font-semibold tabular-nums', iva === v ? 'border-ink bg-ink text-white' : 'border-line bg-surface')}>{v}</button>
            ))}
          </div>
        </Grupo>
        <Campo label={`${t.fcIrpf} (%)`}>
          <CampoNumero valor={irpf ?? 0} onCambiar={(n) => onCambiar({ irpf: n || undefined })} className={clsx(claseInput, 'tabular-nums')} />
        </Campo>
      </div>
      <label className="flex min-h-11 items-start gap-2.5">
        <input type="checkbox" checked={preciosConIva} onChange={(e) => onCambiar({ preciosConIva: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-(--mp-verde)" />
        <span><span className="block font-semibold">{t.fcPreciosConIva}</span><span className="block text-xs text-muted">{t.fcPreciosConIvaAyuda}</span></span>
      </label>
    </div>
  )
}

/** Reduce una imagen (logo y firma a 400 px en PNG; fotos del diseño a 1200 px en JPEG) para que cada fila cifrada sea pequeña. */
async function imagenReducida(archivo: File, max = 400, tipo: 'image/png' | 'image/jpeg' = 'image/png'): Promise<string> {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const escala = Math.min(1, max / Math.max(img.width, img.height))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(img.width * escala)
    lienzo.height = Math.round(img.height * escala)
    const ctx = lienzo.getContext('2d')!
    if (tipo === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, lienzo.width, lienzo.height) }
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height)
    return lienzo.toDataURL(tipo, 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function EditorEmisor({ inicial, onClose }: { inicial: DatosEmisor; onClose: () => void }) {
  const { t } = useI18n()
  const { guardarFacturacion } = useStore()
  const [e, setE] = useState(inicial)
  const cambiar = (c: Partial<DatosEmisor>) => setE((x) => ({ ...x, ...c }))
  const texto = (k: 'nombre' | 'nif' | 'direccion' | 'email' | 'telefono' | 'iban' | 'pie' | 'despedida') => ({
    value: e[k] ?? '',
    onChange: (ev: { target: { value: string } }) => cambiar({ [k]: ev.target.value }),
  })
  const guardar = () => {
    const limpio = (s?: string) => s?.trim() || undefined
    guardarFacturacion({
      ...e, nombre: e.nombre.trim(), marcas: e.marcas?.map((m) => ({ ...m, nombre: m.nombre.trim() })), nif: e.nif.trim().toUpperCase(), direccion: e.direccion.trim(), email: limpio(e.email),
      telefono: limpio(e.telefono), iban: limpio(e.iban)?.toUpperCase(), pie: limpio(e.pie), despedida: limpio(e.despedida),
    })
    onClose()
  }
  return (
    <Hoja titulo={t.fcEmisorCorto} onClose={onClose} onGuardar={guardar}>
      <div className="mis-pendents space-y-4">
        <p className="text-sm text-muted">{t.fcEmisorAyuda}</p>
        <EditorMarcas marcas={e.marcas ?? []} onCambiar={(marcas) => cambiar({ marcas })} />
        <Campo label={t.fcNombreEmisor}><input {...texto('nombre')} className={claseInput} /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo label={t.fcNif}><input {...texto('nif')} autoCapitalize="characters" className={claseInput} /></Campo>
          <Campo label={t.fcTelefono}><input type="tel" {...texto('telefono')} className={claseInput} /></Campo>
        </div>
        <Campo label={t.fcDireccion}><TextareaCrece {...texto('direccion')} rows={2} className={claseTextarea} /></Campo>
        <Campo label={t.fcEmail}><input type="email" {...texto('email')} className={claseInput} /></Campo>
        <Campo label={t.fcIban}><input {...texto('iban')} autoCapitalize="characters" className={clsx(claseInput, 'tabular-nums')} /></Campo>
        <Campo label={t.fcPie} ayuda={t.fcPieAyuda}><TextareaCrece {...texto('pie')} rows={2} className={claseTextarea} /></Campo>
        <Campo label={t.fcDespedida} ayuda={t.fcDespedidaAyuda}><TextareaCrece {...texto('despedida')} rows={3} className={claseTextarea} /></Campo>
        {/* Con marcas, cada una lleva su sello (decisión 0049): la firma general solo se pide si no hay marcas, o para quitar una antigua. */}
        {(!e.marcas?.length || e.firma) && <div>
          <p className="mb-1 text-xs font-semibold uppercase text-muted">{t.fcFirma}</p>
          <div className="flex items-center gap-3">
            <label className="flex h-20 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-line bg-bg px-3 text-sm font-semibold text-muted">
              {e.firma
                ? <img src={e.firma} alt={t.fcCambiarFirma} className="size-full object-contain" />
                : <><ImagePlus size={20} aria-hidden /> {t.fcSubirFirma}</>}
              <input type="file" accept="image/png,image/jpeg" className="sr-only" aria-label={e.firma ? t.fcCambiarFirma : t.fcSubirFirma}
                onChange={async (ev) => { const f = ev.target.files?.[0]; if (f) cambiar({ firma: await imagenReducida(f) }) }} />
            </label>
            {e.firma && <button type="button" onClick={() => cambiar({ firma: undefined })} className="min-h-11 shrink-0 px-2 text-sm text-muted underline">{t.fcQuitarFirma}</button>}
          </div>
        </div>}
        <div className="rounded-2xl bg-ink/[0.04] p-3">
          <p className="mb-2 text-xs font-semibold uppercase text-muted">{t.fcPorDefecto}</p>
          <div className="space-y-3">
            <ImpuestosCampos iva={e.iva} irpf={e.irpf} preciosConIva={e.preciosConIva} onCambiar={cambiar} />
            <div className="grid grid-cols-2 gap-3">
              <Campo label={t.fcDiasPago}>
                <CampoNumero valor={e.diasPago ?? 0} onCambiar={(n) => cambiar({ diasPago: Math.round(n) || undefined })} className={clsx(claseInput, 'tabular-nums')} />
              </Campo>
              <SelectorLengua valor={e.lengua ?? 'es'} onCambiar={(lengua) => cambiar({ lengua })} />
            </div>
          </div>
        </div>
      </div>
    </Hoja>
  )
}

function SelectorLengua({ valor, onCambiar }: { valor: Lang; onCambiar: (l: Lang) => void }) {
  const { t, lang } = useI18n()
  return (
    <Grupo label={t.fcLengua}>
      <div className="flex gap-1">
        {LENGUAS.map((l) => (
          <button key={l} type="button" onClick={() => onCambiar(l)} aria-pressed={valor === l}
            className={clsx('h-11 flex-1 rounded-xl border text-sm font-semibold', valor === l ? 'border-ink bg-ink text-white' : 'border-line bg-surface')}>
            {nombreLengua[lang][l]}
          </button>
        ))}
      </div>
    </Grupo>
  )
}

/** Con qué se firma el documento (decisión 0049): automática, la firma general, el sello de una marca o sin firma. */
function SelectorFirma({ doc, onCambiar }: { doc: DocumentoVenta; onCambiar: (firmaId: string | undefined) => void }) {
  const { t } = useI18n()
  const { facturacion } = useStore()
  const emisor = emisorDe(facturacion)
  const firmas = firmasDe(emisor)
  if (!firmas.length) return null
  const auto = firmaDe(emisor, { marcaId: doc.marcaId })
  const elegida = doc.firmaId === 'ninguna' || firmas.some((f) => f.id === doc.firmaId) ? doc.firmaId : undefined
  const opciones: { id?: string; imagen?: string; nombre: string }[] = [
    { id: undefined, imagen: auto, nombre: t.fcFirmaAuto },
    ...firmas.map((f) => ({ id: f.id, imagen: f.imagen, nombre: f.marca ? f.marca.nombre || '—' : t.fcFirmaGeneral })),
    { id: 'ninguna', nombre: t.fcSinFirma },
  ]
  return (
    <Grupo label={t.fcFirma}>
      <div className="grid grid-cols-3 gap-2">
        {opciones.map((o) => (
          <button key={o.id ?? 'auto'} type="button" onClick={() => onCambiar(o.id)} aria-pressed={elegida === o.id}
            className={clsx('flex flex-col items-center gap-1 rounded-2xl border-2 bg-surface p-1.5 text-xs font-semibold', elegida === o.id ? 'border-(--mp-acento)' : 'border-line')}>
            <span className="flex h-16 w-full items-center justify-center overflow-hidden rounded-xl bg-white p-1">
              {o.imagen ? <img src={o.imagen} alt="" className="max-h-full max-w-full object-contain" /> : <X size={18} className="text-muted" aria-hidden />}
            </span>
            <span className="max-w-full truncate">{o.nombre}</span>
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">{t.fcFirmaDocAyuda}</p>
    </Grupo>
  )
}

/** Marcas del emisor: se añaden subiendo el logo (se recorta y se saca su color); nombre y color se pueden cambiar. */
function EditorMarcas({ marcas, onCambiar }: { marcas: MarcaEmisor[]; onCambiar: (m: MarcaEmisor[]) => void }) {
  const { t } = useI18n()
  const cambiar = (id: string, c: Partial<MarcaEmisor>) => onCambiar(marcas.map((m) => (m.id === id ? { ...m, ...c } : m)))
  const anadir = async (archivos: FileList | null) => {
    const nuevas = await Promise.all([...(archivos ?? [])].map(async (f) => {
      const { datos, color } = await prepararLogo(f)
      return { id: crypto.randomUUID(), nombre: '', logo: datos, color: color ?? COLOR_MARCA }
    }))
    onCambiar([...marcas, ...nuevas])
  }
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-muted">{t.fcMarcas}</p>
      <p className="mb-2 text-xs text-muted">{t.fcMarcasAyuda}</p>
      <ul className="space-y-2">
        {marcas.map((m) => (
          <li key={m.id} className="rounded-2xl border-2 bg-surface p-2" style={{ borderColor: m.color }}>
            <div className="flex items-center gap-2">
            <label className="grid h-14 w-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl bg-white" title={t.fcCambiarLogo}>
              {m.logo ? <img src={m.logo} alt="" className="size-full object-contain p-1" /> : <ImagePlus size={20} className="text-muted" aria-hidden />}
              <input type="file" accept="image/png,image/jpeg" className="sr-only" aria-label={t.fcCambiarLogo}
                onChange={async (ev) => { const f = ev.target.files?.[0]; if (f) { const { datos, color } = await prepararLogo(f); cambiar(m.id, { logo: datos, ...(color && { color }) }) } }} />
            </label>
            <input value={m.nombre} onChange={(ev) => cambiar(m.id, { nombre: ev.target.value })} aria-label={t.fcNombreMarca} placeholder={t.fcNombreMarca}
              className={clsx(claseInput, 'min-w-0 flex-1 font-semibold')} />
            <input type="color" value={m.color} onChange={(ev) => cambiar(m.id, { color: ev.target.value })} aria-label={t.fcColor} title={t.fcColor}
              className="size-11 shrink-0 cursor-pointer rounded-xl border border-line bg-surface p-1" />
            <button type="button" onClick={() => onCambiar(marcas.filter((x) => x.id !== m.id))} aria-label={t.fcQuitarMarca} title={t.fcQuitarMarca}
              className="grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-bg"><X size={18} aria-hidden /></button>
            </div>
            {/* Sello propio de la marca (decisión 0049): los documentos de esta marca lo llevan por defecto. */}
            <div className="mt-2 flex items-center gap-2">
              <label className="flex h-16 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-line bg-bg px-2 text-sm font-semibold text-muted">
                {m.firma
                  ? <img src={m.firma} alt={`${t.fcSelloMarca} ${m.nombre}`} className="size-full object-contain p-1" />
                  : <><ImagePlus size={18} aria-hidden /> {t.fcSubirSello}</>}
                <input type="file" accept="image/png,image/jpeg" className="sr-only" aria-label={`${t.fcSelloMarca} ${m.nombre}`.trim()}
                  onChange={async (ev) => { const f = ev.target.files?.[0]; if (f) cambiar(m.id, { firma: await imagenReducida(f) }); ev.target.value = '' }} />
              </label>
              {m.firma && <button type="button" onClick={() => cambiar(m.id, { firma: undefined })} className="min-h-11 shrink-0 px-2 text-sm text-muted underline">{t.fcQuitarFirma}</button>}
            </div>
          </li>
        ))}
      </ul>
      <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-2 font-semibold text-(--mp-acento)">
        <Plus size={18} aria-hidden /> {t.fcAnadirMarca}
        <input type="file" accept="image/png,image/jpeg" multiple className="sr-only" onChange={(ev) => { void anadir(ev.target.files); ev.target.value = '' }} />
      </label>
    </div>
  )
}

/** Ficha de un cliente registrado: sus datos, sus presupuestos y facturas, y atajos para hacerle uno nuevo. */
function EditorCliente({ inicial, onClose, onDocumento, onAbrir }: {
  inicial: ClienteRegistrado
  onClose: () => void
  onDocumento: (tipo: TipoDocumento, c: ClienteRegistrado) => void
  onAbrir: (d: DocumentoVenta) => void
}) {
  const { t, lang } = useI18n()
  const { facturacion, guardarFacturacion, borrarFacturacion } = useStore()
  const [c, setC] = useState(inicial)
  const existe = clientesRegistrados(facturacion).some((x) => x.id === c.id)
  const suyos = documentosDeCliente(facturacion, inicial).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.numero.localeCompare(a.numero))
  const cambiar = (x: Partial<ClienteRegistrado>) => setC((y) => ({ ...y, ...x }))
  const texto = (k: 'nombre' | 'nif' | 'telefono' | 'email') => ({ value: c[k] ?? '', onChange: (e: { target: { value: string } }) => cambiar({ [k]: e.target.value }) })
  const guardar = () => {
    const x: ClienteRegistrado = {
      id: c.id, tipo: 'cliente', nombre: c.nombre.trim(), nif: vacio(c.nif)?.toUpperCase(), direccion: vacio(c.direccion),
      email: vacio(c.email), telefono: vacio(c.telefono), notas: vacio(c.notas),
    }
    guardarFacturacion(x)
    return x
  }
  const valido = Boolean(c.nombre.trim())
  return (
    <Hoja titulo={existe ? c.nombre || t.fcCliente : t.fcNuevoCliente} onClose={onClose} onGuardar={() => { guardar(); onClose() }} puedeGuardar={valido}>
      <div className="mis-pendents space-y-4">
        <Campo label={t.fcNombreCliente}><input {...texto('nombre')} className={clsx(claseInput, 'font-semibold')} /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo label={t.fcNif}><input {...texto('nif')} autoCapitalize="characters" className={claseInput} /></Campo>
          <Campo label={t.fcTelefono}><input type="tel" {...texto('telefono')} className={claseInput} /></Campo>
        </div>
        <Campo label={t.fcEmail}><input type="email" {...texto('email')} className={claseInput} /></Campo>
        <Campo label={t.fcDireccion}>
          <TextareaCrece value={c.direccion ?? ''} onChange={(e) => cambiar({ direccion: e.target.value })} rows={2} className={claseTextarea} />
        </Campo>
        <Campo label={t.fcNotas}>
          <TextareaCrece value={c.notas ?? ''} onChange={(e) => cambiar({ notas: e.target.value })} rows={2} className={claseTextarea} />
        </Campo>

        <div className="grid grid-cols-2 gap-2">
          {(['presupuesto', 'factura'] as TipoDocumento[]).map((tipo) => (
            <button key={tipo} type="button" disabled={!valido} onClick={() => onDocumento(tipo, guardar())}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface px-2 text-sm font-semibold text-(--mp-acento) disabled:opacity-40">
              <Plus size={16} aria-hidden /> {tipo === 'presupuesto' ? t.fcPresupuesto : t.fcFactura}
            </button>
          ))}
        </div>

        {suyos.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold uppercase text-muted">{t.fcDocumentosCliente}</p>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {suyos.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => onAbrir(d)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{d.tipo === 'factura' ? t.fcFactura : t.fcPresupuesto} {d.borrador ? t.fcBorrador : d.numero}</span>
                      <span className="block truncate text-xs text-muted">{new Date(`${d.fecha}T12:00`).toLocaleDateString(lang === 'oc' ? 'ca-ES' : 'es-ES')}{d.asunto && ` · ${d.asunto}`}</span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{eur(calcularTotales(d).total, lang)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {existe && (
          <button type="button" onClick={() => { if (confirm(t.fcBorrarCliente)) { borrarFacturacion(c.id); onClose() } }}
            className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 font-semibold text-danger hover:bg-danger-soft">
            <Trash2 size={17} aria-hidden /> {t.borrar}
          </button>
        )}
      </div>
    </Hoja>
  )
}

const TAMANOS: (TamanoImagen | undefined)[] = [undefined, 'pequena', 'mediana', 'grande']
const ALTO_VISTA: Record<TamanoImagen | 'auto', string> = { auto: 'max-h-40', pequena: 'max-h-32', mediana: 'max-h-44', grande: 'max-h-64' }

/**
 * Las imágenes de la propuesta tal como irán en el PDF (mismas filas y anchos). Al tocar una se elige su tamaño
 * (un tercio, la mitad, todo el ancho o automático), se cambia de orden o se quita.
 */
function ImagenesPropuesta({ imagenes, onCambiar }: { imagenes: ImagenDocumento[]; onCambiar: (xs: ImagenDocumento[]) => void }) {
  const { t } = useI18n()
  const [elegida, setElegida] = useState<string>()
  const i = imagenes.findIndex((x) => x.id === elegida)
  const actual = imagenes[i]
  const mover = (paso: number) => {
    const xs = [...imagenes]
    ;[xs[i], xs[i + paso]] = [xs[i + paso], xs[i]]
    onCambiar(xs)
  }
  const nombreTamano = (x?: TamanoImagen) => (x === 'pequena' ? t.fcTamPequena : x === 'mediana' ? t.fcTamMediana : x === 'grande' ? t.fcTamGrande : t.fcTamAuto)
  if (!imagenes.length) return null
  return (
    <div className="space-y-2">
      <div className="space-y-2 rounded-2xl border border-line bg-white p-2">
        {repartirFilas(imagenes.map((x) => x.tamano)).map((fila) => (
          <div key={fila.map((c) => imagenes[c.indice].id).join()} className="flex items-center justify-center gap-2">
            {fila.map(({ indice, fraccion }) => {
              const img = imagenes[indice]
              return (
                <button key={img.id} type="button" onClick={() => setElegida(elegida === img.id ? undefined : img.id)} aria-pressed={elegida === img.id}
                  aria-label={`${indice + 1} · ${nombreTamano(img.tamano)}`} style={{ width: `calc(${fraccion} * (100% + 0.5rem) - 0.5rem)` }}
                  className={clsx('relative grid place-items-center rounded-xl border-2 bg-bg p-0.5', elegida === img.id ? 'border-(--mp-acento)' : 'border-transparent')}>
                  <img src={img.datos} alt="" className={clsx('w-full rounded-lg object-contain', ALTO_VISTA[img.tamano ?? 'auto'])} />
                  {img.tamano && <span className="absolute bottom-1 left-1 rounded-full bg-ink/75 px-1.5 text-[10px] font-semibold text-white">{nombreTamano(img.tamano)}</span>}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      {actual ? (
        <div className="space-y-2 rounded-2xl border border-(--mp-acento)/40 bg-(--mp-acento)/[0.06] p-2.5">
          <Grupo label={t.fcTamano}>
            <div className="flex gap-1">
              {TAMANOS.map((x) => (
                <button key={x ?? 'auto'} type="button" aria-pressed={actual.tamano === x}
                  onClick={() => onCambiar(imagenes.map((y) => (y.id === actual.id ? { ...y, tamano: x } : y)))}
                  className={clsx('h-10 flex-1 rounded-xl border text-sm font-semibold', actual.tamano === x ? 'border-ink bg-ink text-white' : 'border-line bg-surface')}>
                  {nombreTamano(x)}
                </button>
              ))}
            </div>
          </Grupo>
          <p className="text-xs text-muted">{t.fcTamanoAyuda}</p>
          <div className="flex gap-1">
            <button type="button" disabled={i === 0} onClick={() => mover(-1)}
              className="flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-line bg-surface text-sm font-semibold disabled:opacity-40">
              <ArrowLeft size={16} aria-hidden /> {t.fcAntes}
            </button>
            <button type="button" disabled={i === imagenes.length - 1} onClick={() => mover(1)}
              className="flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-line bg-surface text-sm font-semibold disabled:opacity-40">
              {t.fcDespues} <ArrowRight size={16} aria-hidden />
            </button>
            <button type="button" onClick={() => { onCambiar(imagenes.filter((y) => y.id !== actual.id)); setElegida(undefined) }}
              className="flex h-10 items-center justify-center gap-1 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-danger-soft">
              <Trash2 size={16} aria-hidden /> {t.fcQuitarImagen}
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted">{t.fcTocaImagen}</p>
      )}
    </div>
  )
}
