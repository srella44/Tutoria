# 0039 · Mis pendientes y avisos en el iPhone

**Estado:** aceptada · 2026-12-12

## Contexto
El tutor llevaba sus pendientes en una app aparte (encargos de Pretzhet con su proceso y sus ventas, cosas del día a
día y cosas del cole) y quería: que lo que apunta en TUTOR-ia apareciera allí, y que el iPhone le avisara aunque la app
estuviera cerrada. La app aparte no podía hacer ninguna de las dos cosas.

## Decisión
- **App aparte «Mis pendientes» en `/pendientes/`**, con su propio icono en la pantalla de inicio (carita naranja sobre
  menta), su manifiesto (`public/pendientes/manifest.webmanifest`, alcance `/pendientes/`) y su entrada
  (`pendientes/index.html` › `src/main-pendientes.tsx` › `src/AppPendientes.tsx`). El tutor la quería separada de
  TUTOR-ia, pero viendo lo del cole en TUTOR-ia. Comparte código, datos cifrados, PIN y sincronización con TUTOR-ia:
  no es otro producto, es otra puerta a los mismos datos. Secciones: Todo · Pretzhet · Cole · Día a día.
  - TUTOR-ia no tiene ya pantalla ni enlace de Mis pendientes; lo del cole se ve en su Agenda.
  - `src/lib/modoApp.ts` (`APP_PENDIENTES`) adapta lo compartido: la cabecera lleva la carita y no hay navegación de
    TUTOR-ia; la configuración se abre en la misma página (`?ver=ajustes`) sin cursos, frases ni autorizaciones; la
    pantalla del PIN recuerda que es el mismo PIN; la lengua se guarda aparte y empieza en castellano; el aviso de
    instalación es el de esta app.
  - Una sola página, sin rutas: Cloudflare Pages siempre sirve `pendientes/index.html` y la dirección no sale del
    alcance de la app instalada.
  - En el iPhone cada app de la pantalla de inicio tiene su propio almacenamiento: la primera vez se entra con «Ya uso
    TUTOR-ia en otro dispositivo» y el PIN, como en otro aparato (decisión 0012).
- **Colección nueva `quehaceres`** (`Quehacer` en `src/data/types.ts`): encargos de Pretzhet y cosas del día a día, con
  proceso en cinco etapas (demanat, dessenhat, començat, acabat, liurat), pasos, aviso, fijado y, en Pretzhet, cliente,
  precio, coste de material y fecha de cobro. Se cifra y se sincroniza como el resto (`db.ts`, `functions/api/sync.ts`).
- **Escòla no es una colección nueva:** son los Ahèrs de la Agenda (tareas sin responsable). Lo que se apunta en la Agenda
  aparece en Escòla y lo que se apunta en Escòla aparece en la Agenda.
- **Ventas de Pretzhet:** cobrado y beneficio del mes (por fecha de cobro), lo que queda por cobrar, los entregados sin
  cobrar y un resumen de los últimos 6 meses y del año.
- **Estilo propio solo en esta app:** caritas por etapa y los acentos menta y mandarina (`.mis-pendents` en
  `index.css`), elegidos por el tutor. El resto de la app no cambia.
- **Avisos con Web Push** (iOS 16.4+ con la app añadida a la pantalla de inicio):
  - El aparato se suscribe (`src/lib/avisos.ts`) y guarda su suscripción en D1 (`suscripciones`, `functions/api/avisos.ts`).
  - La app sube la lista de **momentos** de aviso (pendientes con aviso y Ahèrs con fecha y hora) a la tabla `avisos`.
    Cada id se sube como huella SHA-256, para que no se pueda relacionar con las filas cifradas de `filas`.
  - Un **Worker aparte con cron** (`workers/avisos`, cada minuto) envía los avisos cuyo momento ha llegado. Pages no admite
    cron; el Worker usa la misma base D1. Es gratis (Workers y D1 en plan gratuito).
  - **El aviso viaja sin contenido** (sin cifrado de carga útil): el servidor nunca conoce el texto. El service worker
    (`public/avisos-sw.js`, cargado con `importScripts` desde la PWA) muestra un texto genérico que la app deja en la
    caché `tutoria-avisos` en el idioma elegido («As un avís: tòca entà veder-lo.»). Al tocarlo se abre `/pendientes/`.
  - Los avisos se activan solo en la app Mis pendientes (Configuración › Avisos en el iPhone), para que no lleguen
    repetidos; TUTOR-ia sigue subiendo los momentos de aviso de sus Ahèrs.
  - Claves VAPID: la pública en `wrangler.toml` (Pages y Worker); la privada solo como secreto en Cloudflare
    (`scripts/claves-vapid.mjs`, docs/despliegue.md §5).

## Consecuencias
- El servidor sabe **a qué horas** hay avisos, pero no de qué tratan ni a qué fila corresponden.
- Los avisos solo funcionan con la sincronización activada (la lista de momentos va por el servidor).
- Un aviso puede llegar hasta un minuto tarde. Los avisos con más de 12 horas de retraso no se envían.
- El texto del aviso es genérico a propósito; si algún día se quiere el título del pendiente en el aviso, habría que
  cifrar la carga útil (RFC 8291) y el servidor tendría que conocer ese texto: se descarta por privacidad.
