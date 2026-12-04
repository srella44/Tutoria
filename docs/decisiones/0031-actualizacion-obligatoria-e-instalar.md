# 0031 · Actualización obligatoria y aviso de instalar

**Estado:** aceptada · 2026-12-04 · sustituye el aviso discreto de versión nueva (2026-11-28). Misma idea que la ADR 0011 de escola-garona, sin compartir paquete.

## Contexto
Se pide, para todas las apps, que tras publicar cambios el usuario esté **obligado** a actualizar, y que al abrir en un
móvil o tableta se explique cómo añadir la app a la pantalla de inicio. Tutoria es local-first (IndexedDB cifrada) y se
usa en amassades con familias: actualizar nunca puede cortar el Mòde firma ni perder lo escrito.

## Decisión
**Versión de cada build.** `vite.config.ts` da a cada build un id único (`AAAA.MM.DD-HHMMSS[-commit]`, `src/lib/version.ts`),
lo define en la app (`__BUILD_ID__`) y escribe `dist/version.json`. Cada despliegue obliga a actualizar sin tocar nada a mano.

**Detección** (`src/lib/actualizacion.ts`, inyectable y probado): `/version.json` sin caché al arrancar, al volver a la app
(focus, visibilitychange, online) y cada 5 minutos; además el service worker nuevo en espera (`onNeedRefresh`) y la API.

**Pantalla** (`PantallaActualizacion.tsx`): completa, sin cerrar, «Ia ua version naua dera aplicacion» y «Actualizar ara».
Gana sobre cualquier otra cosa (también el aviso de instalar). Al tocarla: espera a que acaben las escrituras cifradas en
IndexedDB (`esperarEscrituras`), activa el service worker nuevo (`SKIP_WAITING`; si no, la recarga traería la copia vieja
precacheada) y recarga. No intenta subir la cola: tras publicar, la API ya rechaza la versión vieja, y la cola se queda en
el aparelh y la sube la versión nueva. Sin bucles: registro en sessionStorage y reintento con espera creciente (2…60 s).

**Aplazar hasta un punto seguro.** La pantalla espera (y sale sola después) mientras:
- el **Mòde firma** está abierto (`useRetencion('firma')`): nunca durante la ceremonia, tampoco en la pantalla del PIN;
- se está en una **amassada** (`/reunion/:id`): con la familia delante no se recarga;
- un formulario **`Hoja`** tiene algo escrito (evento `input`/`change`) o la **captura rápida** tiene texto;
- hay un campo de texto con el foco, o se ha escrito en cualquier campo hace menos de 90 s (formularios en línea sin
  enregistrar que no se pueden detectar uno a uno).
Sobre la pantalla del PIN sí sale: ahí no hay nada que perder.

**API.** `functions/api/_middleware.ts`: si la petición trae `X-Version` (solo `/api/sync` la manda) y no coincide con el
`/version.json` del propio despliegue (leído por `env.ASSETS`), 409 `{error:'VERSION'}` sin tocar D1. La app lo convierte en
la pantalla (aplazada igual que siempre). Sin cabecera (apps de antes de este cambio, recuperación, Google, IA) no se comprueba.

**Aviso de instalar** (`AvisInstalar.tsx`, `src/lib/instalar.ts`): en iPhone/iPad (incluido el iPad que se presenta como
«Macintosh» con `maxTouchPoints > 1`) y Android, si no se abre ya instalada (`display-mode: standalone`, `navigator.standalone`).
iPhone/iPad: Compartir de Safari → «Añadir a pantalla de inicio» → «Añadir» (se avisa que salen en el idioma del aparelh y
que hay que usar Safari). Android: botón «Installar» con `beforeinstallprompt` (capturado al cargar); si no, menú ⋮ →
«Instalar aplicación». «Ara non» (hasta la próxima apertura, en memoria) y «Non tornar a mostrar» (localStorage, en try/catch).
Sale **al abrir, también sobre la pantalla del PIN**: en iPhone/iPad la app de la pantalla de inicio tiene su propio
almacenamiento, separado del de Safari, así que conviene instalarla antes de crear el PIN y los datos. Es una hoja modal
que se cierra con un toque, no tapa el teclado del PIN a la vez. Nunca con el Mòde firma ni con la pantalla de actualización.

## Consecuencias
- Tras un despliegue, todos pasan a la versión nueva en menos de 5 minutos o a la primera sincronización, salvo que estén
  firmando, en una amassada o escribiendo: entonces al acabar.
- Mientras se aplaza, la sincronización da error (409) y los cambios esperan en la cola local.
- Pruebas: `src/lib/actualizacion.test.ts`, `src/lib/instalar.test.ts`, `PantallaActualizacion.test.tsx` (firma) y `AvisInstalar.test.tsx`.
