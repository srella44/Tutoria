// Si al abrir la app no ha llegado la hoja de estilos, se recarga una vez (decisión 0046).
// Pasa sobre todo justo al publicar una versión: la página puede venir de un despliegue y sus archivos, de otro.
// Sin estilos la app funciona, pero se ve como un documento sin formato.

const CLAVE = 'estilos-recargado'

/** ¿Se ha aplicado la hoja de estilos? Sus variables de color solo existen si ha llegado. */
export const hayEstilos = (raiz: Element = document.documentElement) => getComputedStyle(raiz).getPropertyValue('--color-bg').trim() !== ''

export function vigilarEstilos() {
  const comprobar = () => {
    if (hayEstilos()) {
      sessionStorage.removeItem(CLAVE)
      return
    }
    // Una sola vez por sesión, para no entrar en un bucle si el problema es otro.
    if (sessionStorage.getItem(CLAVE)) return
    sessionStorage.setItem(CLAVE, '1')
    location.reload()
  }
  // `load` llega cuando la hoja de estilos ha cargado o ha fallado; se espera un poco más por si acaso.
  if (document.readyState === 'complete') setTimeout(comprobar, 1000)
  else addEventListener('load', () => setTimeout(comprobar, 1000), { once: true })
}
