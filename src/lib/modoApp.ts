// Ahèrs es una app aparte (decisión 0040) en ahers.pretzhet.app, que se abre en /ahers/. Mismo código y misma cuenta
// (PIN) que TUTOR-ia, pero su propia base de datos: solo comparte con TUTOR-ia lo del cole (los Ahèrs de la Agenda).
export const APP_AHERS = typeof location !== 'undefined' && /^\/ahers(\/|$)/.test(location.pathname)
/** Dirección de la app Ahèrs dentro de su dominio (alcance de la app instalada). */
export const RAIZ_AHERS = '/ahers/'
