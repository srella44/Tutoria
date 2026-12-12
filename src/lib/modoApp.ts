// Mis pendientes es una app aparte (decisión 0039): mismo código, mismos datos y misma cuenta que TUTOR-ia,
// pero se abre en /pendientes/ con su propio icono en la pantalla de inicio.
export const APP_PENDIENTES = typeof location !== 'undefined' && /^\/pendientes(\/|$)/.test(location.pathname)
