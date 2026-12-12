# 0040 · Ahèrs: app aparte que solo comparte lo del cole

**Estado:** aceptada · 2026-12-12 · sustituye la parte de la decisión 0039 que ponía Mis pendientes dentro de TUTOR-ia

## Contexto
El tutor quiere sus encargos (Pretzhet, cosas del día a día y del cole) en una app aparte, con su propio nombre e icono.
Lo del cole tiene que estar sincronizado en los dos sentidos con TUTOR-ia, pero Pretzhet y Día a día no tienen nada que
hacer en TUTOR-ia, y la app aparte no necesita los datos del alumnado.

## Decisión
- **Nombre y dirección:** «Ahèrs» (tareas, en aranés), en `ahers.pretzhet.app`. Es un dominio más del mismo proyecto de
  Cloudflare Pages: la misma API, la misma D1 y la misma aplicación de Access (mismo AUD).
- **Página propia en `/ahers/`** (`ahers/index.html` › `src/main-ahers.tsx` › `src/AppAhers.tsx`), con su manifiesto
  (`public/ahers/manifest.webmanifest`, alcance `/ahers/`) e icono. En `ahers.pretzhet.app` la página de TUTOR-ia se
  va sola a `/ahers/` (`src/main.tsx`): así no hace falta ninguna función ni regla en el servidor.
- **Base de datos propia:** en modo Ahèrs (`src/lib/modoApp.ts`) la IndexedDB se llama `ahers`, no `tutoria`. Aunque
  las dos apps se abrieran en el mismo origen, nunca compartirían filas ni el punto de sincronización.
- **Misma cuenta, sincronización parcial** (`sincronizaTabla` en `src/data/db.ts`):
  - Ahèrs solo sube y baja `ahers` (donde están las tareas del cole) y `quehaceres` (sus encargos). La API acepta
    `GET /api/sync?tablas=…` y solo devuelve esas tablas: el resto de datos de TUTOR-ia no llega al aparato.
  - TUTOR-ia ya no baja ni sube `quehaceres`: Pretzhet y Día a día no salen en TUTOR-ia.
  - Lo del cole son las tareas sin responsable de la Agenda: lo que se apunta en un sitio aparece en el otro.
  - Se entra con el mismo PIN («Ya uso TUTOR-ia en otro dispositivo»), como un aparato más (decisión 0012).
- **Avisos solo desde Ahèrs:** es la única app que sube la lista de momentos de aviso (encargos con aviso y tareas del
  cole con fecha y hora) y la única donde se activan. TUTOR-ia no la sube; así una no borra la lista de la otra.
- **Icono dentro de la página:** al construir, el icono de la pantalla de inicio y el favicon de `ahers/index.html` se
  ponen como dirección `data:` (`vite.config.ts`). Al añadir la app, el iPhone pide el icono sin la sesión de Access y
  recibía la página de acceso en lugar de la imagen; así no depende de ninguna regla *Bypass*.
- Lengua aparte (`ahers.lang`), en castellano por defecto.

## Consecuencias
- Hay que añadir `ahers.pretzhet.app` como dominio del proyecto de Pages y a la aplicación de Access, y dejar sin sesión
  el manifiesto y los iconos de `/ahers/` (docs/despliegue.md §3.5 y §6).
- Ahèrs guarda la llave de datos de la cuenta (es el mismo PIN), pero solo descarga y guarda las dos tablas.
- Los pòst-its con hora de TUTOR-ia no avisan en el iPhone; solo las tareas del cole y los encargos.
