# AGENTS.md · Tutoria

Instrucciones para cualquier agente de código (Claude Code, Codex) que trabaje en este repositorio.
La fuente de verdad del producto es el documento «Tutoria · Proyecto definitivo»; aquí se resume lo necesario para programar.
Ese documento no está en este repositorio: si necesitas algo de él, pídeselo a Sergio. Lo decidido después está en `docs/decisiones/`.

## Ramas y publicación (leer antes de tocar nada)

- **Rama de trabajo y de producción: `claude/escola-garona-workspace-wzcvfw`.** Cloudflare Pages publica esa rama en
  `tutoria.pretzhet.app` y `ahers.pretzhet.app` (es un solo despliegue). Comprobado el 2026-12-15.
- **`main` y la rama por defecto de GitHub (`claude/artifact-session-ogtx7c`) están atrasadas.** Lo que se sube a ellas
  solo sale como vista previa, no en la web. No trabajes ni fusiones en ellas.
- Forma de trabajar: rama corta desde la de producción › pull request contra la de producción › fusionar.
  Sergio quiere ver cada cambio publicado: no dejes trabajo terminado en ramas sueltas.
- **Cada despliegue obliga a actualizar la app** en todos los aparatos (decisión 0031). Junta los cambios pequeños. Si un
  commit no cambia la app (solo documentación), empieza su mensaje con `[CF-Pages-Skip]` y Cloudflare no publica; en una
  fusión, el prefijo va en el título del commit de fusión.
- Si cambia la rama de producción (por ejemplo a `main`), hay que cambiarla en tres sitios: Cloudflare (proyecto
  `tutoria` › Settings › Builds), `.github/workflows/worker-avisos.yml` y este apartado.

## Cómo trabajar con Sergio

- Sergio no programa. Explícale en castellano llano qué has cambiado y qué va a ver distinto en la app. Sin jerga y sin
  pedirle que use la terminal.
- Lo que haya que hacer en un panel (Cloudflare, GitHub, Google) se le da en pasos, uno a uno, con el nombre exacto de
  cada botón, como en `docs/despliegue.md`. Puede estar con el iPhone, sin ordenador delante.
- **El aranés lo valida él.** Un texto nuevo en aranés sigue `docs/glossari-aranes.md`, se le enseña en el chat (aranés y
  castellano) para que lo revise y se apunta en `docs/pendientes.md`. No cambies por tu cuenta textos ya validados.
- El glosario es común con Mister (repositorio `CONVOCATOR-ia`): si cambia, se cambian las dos copias.
- Si un cambio quita o mueve algo que él usa, pregúntale antes.

## Qué es

Tutoria es el cuaderno digital de tutoría personal de un maestro tutor de Primaria en la Val d'Aran:
alumnado, familias, reuniones, observaciones, evaluación e informes en un único lugar.
PWA para un solo usuario, en `tutoria.pretzhet.app`, sin cuotas. En la interfaz el nombre se escribe «TUTOR-ia».

El mismo repositorio y el mismo despliegue llevan **Ahèrs** (`ahers.pretzhet.app`, decisión 0040): la app aparte de
encargos, presupuestos y facturas de Pretzhet y pendientes del día a día. Solo comparte con Tutoria las tareas del cole.

## Principios (deciden cualquier duda)

1. **Funciona sin IA.** Todo flujo esencial (acta, observación, informe) se completa sin IA.
2. **La IA no inventa ni evalúa.** Solo ordena y redacta lo registrado. Nunca diagnostica, interpreta ni propone notas.
3. **Capturar en 5 segundos.** La captura rápida es la función más importante.
4. **Privacidad por diseño.** Cifrado en el dispositivo, datos mínimos, plazos de conservación. Nada personal sale sin anonimizar.
5. **Una sola entidad.** Observaciones, incidencias, comunicaciones, reuniones, evaluaciones… son `Registro` con `tipo`.
6. **Aranés primero.** Interfaz y documentos en aranés (normativa del Institut d'Estudis Aranesi); castellano como segundo idioma.
7. **Hecho para muchos años.** Cursos, promoción y archivo desde el principio.
8. **Sin cuotas.** Solo planes gratuitos.

## Reglas para agentes

- **Nunca datos reales.** Solo alumnado ficticio (`src/data/demo.ts`). No añadas nombres, fotos ni textos reales al repo.
  **El repositorio es público:** tampoco claves ni contraseñas. Los secretos van en Cloudflare o en GitHub Secrets.
- **Textos de interfaz** solo en `src/lib/i18n.tsx`, con su versión `oc` (aranés) y `es`. Sigue el vocabulario de `docs/glossari-aranes.md`; no inventes aranés nuevo sin marcarlo en `docs/pendientes.md` para validación.
- **Cifrado:** todo lo que se guarde en IndexedDB pasa por `src/data/db.ts` (`preparar`/`leer`), que cifra con la llave de datos. No escribas en IndexedDB por otra vía ni guardes datos personales en `localStorage`.
- **Registros protegidos** (Te escoti, temas delicados) nunca muestran su texto sin desbloqueo.
- **Nada sale del dispositivo** sin pasar por la anonimización (`src/lib/anonimizar.ts`, decisión 0028) y sin que el tutor
  vea antes el texto exacto que se envía. Las contraseñas y correos del alumnado nunca van a la IA. A servicios
  lingüísticos solo palabras sueltas.
- **Nunca pagar nada** (decisión 0033): ni APIs de pago ni planes de pago. El proyecto de Google de la clave de Gemini
  no debe tener nunca la facturación activada.
- Cada decisión de arquitectura relevante → un fichero nuevo en `docs/decisiones/` (formato ADR corto). Usa el número
  siguiente al último (el 0027 está repetido: no lo renumeres).
- Al terminar una tarea: actualiza `docs/funcionalidades.md` (qué existe) y `docs/pendientes.md` (qué falta).
- Antes de hacer commit: `npm run build`, `npm run lint` y `npm test` sin errores.

## Stack

| Pieza | Elección |
| --- | --- |
| Interfaz | React 19 + TypeScript + Vite, Tailwind CSS 4; PWA (`vite-plugin-pwa`) |
| Rutas | `react-router-dom` |
| Iconos | `lucide-react` |
| Datos locales | IndexedDB con Dexie; cada fila cifrada con AES-GCM (`src/lib/cripto.ts`, PIN y clave de recuperación, decisión 0009) |
| Sincronización | Pages Functions (`functions/api/`) + D1 (`migrations/`), solo filas cifradas (decisión 0010) |
| Acceso | Cloudflare Access; un único PIN para todos los dispositivos (decisión 0012) |
| Firma / PDF | Firma propia (`src/components/PadFirma.tsx`, Mòde firma) y `pdf-lib`; lectura de PDF con `pdfjs-dist` |
| Ayuda de IA | `functions/api/ia.ts`: Gemini en plan gratuito si existe el secreto `GEMINI_API_KEY` y, si no responde o no hay clave, Workers AI de Cloudflare. Solo texto anonimizado (decisiones 0028 y 0033) |
| Google Calendar | `functions/api/google.ts` y `src/lib/googleCalendar.ts` (decisiones 0025 y 0026) |
| Avisos en el iPhone | Web Push desde un Worker con cron (`workers/avisos/`), solo para Ahèrs (decisiones 0039 a 0041) |
| Actualización | Cada despliegue obliga a actualizar; aviso para instalar la app (decisión 0031) |

## Estructura

```
index.html · src/main.tsx · src/App.tsx              Tutoria (rutas)
ahers/index.html · src/main-ahers.tsx · src/AppAhers.tsx   Ahèrs (decisión 0040)
src/
  components/          Layout (barra inferior / lateral), Ajustes, QuickCapture, RegistroItem, ui,
                       Cerradura (PIN), ModoFirma y PadFirma, AjudaIA, PantallaActualizacion, AvisInstalar
  pages/               Inicio (horario, pòst-its, hoy), Agenda (calendario, Apunts y Pendents), Alumnado, AlumnoFicha,
                       Reuniones, Reunion (modo reunión), Informe; MisPendents y Facturas son de Ahèrs
  data/types.ts        modelo de datos
  data/demo.ts         alumnado ficticio (fechas relativas a hoy)
  data/store.tsx       estado y ciclo de sincronización
  data/db.ts           IndexedDB (Dexie), cifrado por fila, cola y sincronización
  lib/i18n.tsx         textos oc / es
  lib/fechas.ts        utilidades de fecha
  lib/cripto.ts        llave de datos, PIN, clave de recuperación (AES-GCM, PBKDF2)
  lib/anonimizar.ts    cambia nombres y datos por marcas antes de enviar nada a la IA
  lib/ia.ts            llamada a la ayuda de IA desde la app
  lib/actualizacion.ts actualización obligatoria (decisión 0031); lib/version.ts da el id de cada build
  lib/modoApp.ts       distingue Tutoria de Ahèrs
  lib/scenaris.ts      enlace de solo lectura con Scenaris (decisión 0032)
  lib/estil/ · lib/informe/ · lib/notes/   estilo del tutor, informe trimestral y notas finales (decisiones 0035 a 0038)
functions/api/         sync, ia, google, avisos, recuperacion y _middleware (Cloudflare Pages Functions + D1)
servidor/webpush.ts    envío de avisos Web Push (lo usan la API y el Worker)
workers/avisos/        Worker con cron que envía los avisos (decisiones 0039 y 0041)
.github/workflows/     publica el Worker de avisos al subir cambios suyos a la rama de producción
migrations/            esquema de D1
test/functions/        pruebas de la API
docs/
  decisiones/          ADR
  funcionalidades.md   qué hace la app hoy
  pendientes.md        qué falta, material y validaciones pendientes
  glossari-aranes.md   vocabulario de aranés validado por Sergio
  despliegue.md        Cloudflare, Access, avisos y dominio de Ahèrs, paso a paso
```

## Comandos

```
npm install
npm run dev       # desarrollo
npm run build     # comprobación de tipos + build
npm run lint      # oxlint
npm test          # Vitest (src/**/*.test.ts[x] y test/**/*.test.ts)
npm run preview   # sirve dist/
npx wrangler pages dev dist --binding MODO_DESARROLLO=1   # app + API con D1 local (ver docs/despliegue.md)
```

## Diseño

iPhone 17 como referencia táctil. Sobrio, un color de acento (`--color-accent`), zonas táctiles ≥ 44 px,
siempre tema claro, sin modo oscuro (decisión 0007). Menú: barra inferior siempre visible, Alumnat · Amassades · + · Claustre · Agenda; a Inici se vuelve con el logo (decisión 0030).
Inici muestra horario, pòst-its y lo de hoy. iPad/ordenador: barra lateral. Ajustes siempre en el engranaje arriba a la derecha.
Ahèrs tiene estilo propio (caritas por etapa, acentos menta y mandarina) solo en sus pantallas.
