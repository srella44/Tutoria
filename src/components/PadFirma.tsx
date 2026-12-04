// Superficie de firma a pantalla completa del Mòde firma: un firmante, una línea base fina «como en papel».
// Guarda la firma igual que antes (PNG 640 × 200 en data URL), recortada al trazo para que llene la casilla del PDF.
import { useEffect, useRef, type PointerEvent } from 'react'
import { encajarFirma, unirCajas, type Caja } from '../lib/ceremoniaFirma'

const TINTA = '#132d49'
const GROSOR = 3 // px CSS
const ASPECTO = 640 / 200

export function PadFirma({ imagen, onChange, etiqueta, pieDerecha, legal, compacto }: {
  imagen?: string
  onChange: (imagen?: string) => void
  /** Nombre · papel, debajo de la línea; también nombre accesible de la superficie. */
  etiqueta: string
  pieDerecha: string
  legal: string
  compacto?: boolean
}) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const trazo = useRef<{ id: number; x: number; y: number; mx: number; my: number; movido: boolean } | null>(null)
  // Caja (px del lienzo) con todo lo que hay dibujado: trazos nuevos y la firma guardada redibujada.
  const caja = useRef<Caja | null>(null)
  // Última imagen que salió de aquí: si vuelve por props no se redibuja (el trazo no salta de sitio).
  const exportada = useRef<string | undefined>(undefined)
  const actual = useRef(imagen)
  useEffect(() => { actual.current = imagen }, [imagen])
  const base = compacto ? 84 : 120 // distancia de la línea base al pie, px CSS

  // Tamaño real del lienzo (px de pantalla) y redibujo de la firma guardada al montar o al girar el aparato.
  useEffect(() => {
    const superficie = lienzo.current
    if (!superficie) return
    let cancelado = false
    const dibujarGuardada = () => {
      const rect = superficie.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      const ancho = Math.max(1, Math.round(rect.width * dpr))
      const alto = Math.max(1, Math.round(rect.height * dpr))
      if (superficie.width === ancho && superficie.height === alto && superficie.dataset.listo) return
      superficie.dataset.listo = '1'
      superficie.width = ancho
      superficie.height = alto
      caja.current = null
      const ctx = superficie.getContext('2d')
      const guardada = actual.current
      if (!ctx || !guardada) return
      const img = new Image()
      img.onload = () => {
        if (cancelado) return
        // La firma guardada se coloca sobre la línea base, como si se acabara de hacer.
        const margen = (compacto ? 28 : 64) * dpr
        const lineaY = alto - base * dpr
        const maxAncho = ancho - margen * 2
        const maxAlto = Math.max(40 * dpr, lineaY - 24 * dpr)
        const anchoImg = Math.min(maxAncho, maxAlto * ASPECTO, 760 * dpr)
        const altoImg = anchoImg / ASPECTO
        const x = margen + (maxAncho - anchoImg) / 2
        const y = lineaY - altoImg * 0.8
        ctx.clearRect(0, 0, ancho, alto)
        ctx.drawImage(img, x, y, anchoImg, altoImg)
        caja.current = { x, y, ancho: anchoImg, alto: altoImg }
      }
      img.src = guardada
    }
    dibujarGuardada()
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(dibujarGuardada)
    observador?.observe(superficie)
    return () => {
      cancelado = true
      observador?.disconnect()
    }
  }, [base, compacto])

  // «Tornar a començar» (o la firma borrada desde fuera): se limpia el lienzo.
  useEffect(() => {
    if (imagen || !lienzo.current) return
    if (exportada.current === undefined && !caja.current) return
    const superficie = lienzo.current
    superficie.getContext('2d')?.clearRect(0, 0, superficie.width, superficie.height)
    caja.current = null
    exportada.current = undefined
  }, [imagen])

  function punto(e: { clientX: number; clientY: number }, superficie: HTMLCanvasElement) {
    const rect = superficie.getBoundingClientRect()
    return {
      x: (e.clientX - rect.left) * (superficie.width / (rect.width || 1)),
      y: (e.clientY - rect.top) * (superficie.height / (rect.height || 1)),
    }
  }

  function exportar(superficie: HTMLCanvasElement) {
    const dibujo = caja.current
    if (!dibujo) return undefined
    const dpr = window.devicePixelRatio || 1
    const holgura = GROSOR * dpr
    const origen = {
      x: Math.max(0, dibujo.x - holgura), y: Math.max(0, dibujo.y - holgura),
      ancho: dibujo.ancho + holgura * 2, alto: dibujo.alto + holgura * 2,
    }
    const salida = document.createElement('canvas')
    salida.width = 640
    salida.height = 200
    const ctx = salida.getContext('2d')
    if (!ctx) return undefined
    // Escala máxima: la firma no crece más de 2,5 veces lo que ocuparía el ancho entero de la superficie.
    const encaje = encajarFirma(origen, undefined, (640 / superficie.width) * 2.5)
    ctx.drawImage(superficie, origen.x, origen.y, origen.ancho, origen.alto, encaje.x, encaje.y, encaje.ancho, encaje.alto)
    return salida.toDataURL('image/png')
  }

  function acabar(e: PointerEvent<HTMLCanvasElement>) {
    if (trazo.current?.id !== e.pointerId) return
    const movido = trazo.current.movido
    trazo.current = null
    if (!movido) return
    const png = exportar(e.currentTarget)
    exportada.current = png
    onChange(png)
  }

  function mover(e: PointerEvent<HTMLCanvasElement>) {
    const anterior = trazo.current
    const superficie = e.currentTarget
    if (anterior?.id !== e.pointerId) return
    e.preventDefault()
    const ctx = superficie.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const eventos = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : []
    const puntos = (eventos.length ? eventos : [e]).map((ev) => punto(ev, superficie))
    ctx.strokeStyle = TINTA
    ctx.lineWidth = GROSOR * dpr
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    let { x, y, mx, my } = anterior
    let movido = anterior.movido
    for (const p of puntos) {
      if (Math.hypot(p.x - x, p.y - y) < 0.8 * dpr) continue
      // Curva por los puntos medios: trazo suave también con el dedo.
      const nx = (x + p.x) / 2
      const ny = (y + p.y) / 2
      ctx.beginPath()
      ctx.moveTo(mx, my)
      ctx.quadraticCurveTo(x, y, nx, ny)
      ctx.stroke()
      caja.current = unirCajas({ x: Math.min(x, p.x), y: Math.min(y, p.y), ancho: Math.abs(p.x - x), alto: Math.abs(p.y - y) }, caja.current)
      x = p.x; y = p.y; mx = nx; my = ny
      movido = true
    }
    trazo.current = { id: e.pointerId, x, y, mx, my, movido }
  }

  return (
    <div className="firma-pad relative min-h-0 flex-1 overflow-hidden rounded-[20px] border border-line bg-white shadow-[0_2px_8px_#143a4c10]">
      <span aria-hidden className="pointer-events-none absolute font-light leading-none text-[#9fb3c3]"
        style={compacto ? { left: 12, bottom: base + 6, fontSize: 22 } : { left: 40, bottom: base + 6, fontSize: 26 }}>×</span>
      <div aria-hidden className="pointer-events-none absolute border-b-[1.5px] border-[#9fb3c3]"
        style={{ left: compacto ? 28 : 64, right: compacto ? 28 : 64, bottom: base }} />
      <div aria-hidden className="pointer-events-none absolute flex justify-between gap-3 text-muted"
        style={{ left: compacto ? 28 : 64, right: compacto ? 28 : 64, bottom: compacto ? 56 : 84, fontSize: compacto ? 12 : 14 }}>
        <span className="min-w-0 truncate">{etiqueta}</span><span className="shrink-0">{pieDerecha}</span>
      </div>
      <p className="pointer-events-none absolute text-muted"
        style={compacto ? { left: 20, right: 20, bottom: 14, fontSize: 11.5, lineHeight: 1.35 } : { left: 64, right: 64, bottom: 28, fontSize: 13 }}>
        {legal}
      </p>
      <canvas ref={lienzo} role="img" aria-label={etiqueta} data-testid="pad-firma"
        className="absolute inset-0 size-full cursor-crosshair touch-none select-none"
        onPointerDown={(e) => {
          if (trazo.current || (e.pointerType === 'mouse' && e.button !== 0)) return
          e.preventDefault()
          e.currentTarget.setPointerCapture?.(e.pointerId)
          const p = punto(e, e.currentTarget)
          trazo.current = { id: e.pointerId, ...p, mx: p.x, my: p.y, movido: false }
        }}
        onPointerMove={mover}
        onPointerUp={acabar}
        onPointerCancel={acabar}
        onLostPointerCapture={acabar}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  )
}
