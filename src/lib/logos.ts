// Logos de las marcas (decisión 0043): al subir uno se recortan sus márgenes blancos y se saca su color, para que en el
// PDF ocupe su sitio y la tabla y el total vayan del color de la marca sin tener que elegirlo.

const casiBlanco = (r: number, g: number, b: number, a: number) => a < 16 || (r > 235 && g > 235 && b > 235)

/** Caja con lo que no es fondo (blanco o transparente); undefined si la imagen está vacía. */
export function recorte(px: Uint8ClampedArray, ancho: number, alto: number) {
  let x0 = ancho, y0 = alto, x1 = -1, y1 = -1
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = (y * ancho + x) * 4
      if (casiBlanco(px[i], px[i + 1], px[i + 2], px[i + 3])) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  return x1 < 0 ? undefined : { x: x0, y: y0, ancho: x1 - x0 + 1, alto: y1 - y0 + 1 }
}

/** Color más presente entre los vivos (ni grises, ni casi negros, ni casi blancos), en #rrggbb. */
export function colorDominante(px: Uint8ClampedArray): string | undefined {
  const cubos = new Map<number, { n: number; r: number; g: number; b: number }>()
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]]
    if (a < 128) continue
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    const s = max ? (max - min) / max : 0
    if (s < 0.4 || max < 90) continue
    let h = 0
    if (max === r) h = ((g - b) / (max - min) + 6) % 6
    else if (max === g) h = (b - r) / (max - min) + 2
    else h = (r - g) / (max - min) + 4
    const clave = Math.floor((h / 6) * 24) % 24
    const c = cubos.get(clave) ?? { n: 0, r: 0, g: 0, b: 0 }
    cubos.set(clave, { n: c.n + 1, r: c.r + r, g: c.g + g, b: c.b + b })
  }
  const mejor = [...cubos.values()].sort((a, b) => b.n - a.n)[0]
  if (!mejor || mejor.n < 20) return undefined
  return '#' + [mejor.r, mejor.g, mejor.b].map((v) => Math.round(v / mejor.n).toString(16).padStart(2, '0')).join('')
}

/** ¿Sobre este color se lee mejor texto oscuro que blanco? (amarillos, cian claro…) */
export function colorClaro(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3
}

/** Logo listo para guardar: sin márgenes, 480 px como mucho, PNG; y su color. */
export async function prepararLogo(archivo: File): Promise<{ datos: string; color?: string }> {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, 1600 / Math.max(img.width, img.height))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(img.width * k)
    lienzo.height = Math.round(img.height * k)
    const ctx = lienzo.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height)
    const px = ctx.getImageData(0, 0, lienzo.width, lienzo.height).data
    const caja = recorte(px, lienzo.width, lienzo.height) ?? { x: 0, y: 0, ancho: lienzo.width, alto: lienzo.height }
    const margen = Math.round(Math.max(caja.ancho, caja.alto) * 0.02)
    const x = Math.max(0, caja.x - margen), y = Math.max(0, caja.y - margen)
    const ancho = Math.min(lienzo.width - x, caja.ancho + 2 * margen), alto = Math.min(lienzo.height - y, caja.alto + 2 * margen)
    const e = Math.min(1, 480 / Math.max(ancho, alto))
    const salida = document.createElement('canvas')
    salida.width = Math.round(ancho * e)
    salida.height = Math.round(alto * e)
    salida.getContext('2d')!.drawImage(lienzo, x, y, ancho, alto, 0, 0, salida.width, salida.height)
    return { datos: salida.toDataURL('image/png'), color: colorDominante(px) }
  } finally {
    URL.revokeObjectURL(url)
  }
}
