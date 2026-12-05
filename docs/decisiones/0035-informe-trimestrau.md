# 0035 · Informe trimestrau digital y enlaces privados de aportación

**Estado:** sustituida en parte por la 0036 (2026-12-05): ya no hay enlaces de aportación, página /aportar,
plantilla PDF, fotos ni PDF; el informe se escribe en Tutoria y se pega en Canva. Sigue valiendo el modelo de secciones
y de modos por trimestre. · aceptada · 2026-12-04 · usa la 0031 (actualización obligatoria) y la 0028/0033 (Ajuda IA).

## Contexto
El tutor hace cada trimestre el informe de Primaria de toda la clase. En el T1 es la plantilla del centro (PDF de 12
páginas apaisadas, Canva, sin campos de formulario): una escala Pòc · A viatges · Soent · Tostemp en tres grupos de
columnas (ALUMNAT, MÈSTRES, FAMILHES) y cajas «Satisfaccion/Milhora». En el T2 es un informe cualitativo de unas 5
páginas, solo texto por secciones. Rellenan partes distintas el tutor, los especialistas (cada uno su área), el
alumnado (autoevaluación) y las familias. Hoy todo va en papel o en copias del PDF.

Condiciones: solo plan gratuito; la plantilla es real y **nunca** entra en el repositorio; el servidor **nunca** ve los
datos en claro; los colaboradores no tienen cuenta ni pasan por Cloudflare Access; nada más se hace público.

## Decisión

### Datos (cifrados y sincronizados como el resto)
- `informes` (uno por curso y trimestre): modo (`escala` | `qualitatiu`), especialista de cada área, secciones,
  áreas de autoevaluación, plantilla, nombre de la escuela y el **par de claves ECDH P-256 del tutor**.
- `informesAlumnes`: valores por campo `{ v, t, de }`; `fotosInforme` (JPEG recortado al marco);
  `enllacosInforme` (token y clave solo aquí y en la URL); `plantillesInforme` (PDF en trozos de 600 kB para que cada
  fila cifrada quepa en la sincronización).
- Claves de campo: `n|indicador|grupo|materia` (nivel 0–3), `c|caja` (texto de una caja), `s|sección` (texto cualitativo).

### Modo por trimestre
- Por defecto T1 y T3 escala, T2 cualitativo; se cambia en la pantalla (T3 por confirmar, `docs/pendientes.md`).
- Escala: `src/lib/informe/mapa.ts` (generado con `scripts/informe/extraer_mapa.py` a partir de la plantilla, solo
  coordenadas y los textos de los indicadores) coloca las «X», los textos, el nombre y la foto sobre la plantilla
  que sube el tutor. `comprovarPlantilla` exige 12 páginas del mismo tamaño.
- Cualitativo: las secciones son **datos** (título, nivel, responsable, formato, relleno desde Scenaris o asistencia,
  ejemplos de estilo para la IA). El tutor las renombra, añade, quita y ordena. El PDF se genera con los colores de la
  plantilla (portada, «COMA SÒ» en columna lateral, ámbitos en bandas, «UN DESIR» destacado).

### Enlaces privados
URL: `https://tutoria.pretzhet.app/aportar/#<token>.<clau>`.
- `token`: 16 bytes aleatorios; `clau`: 32 bytes aleatorios. Van en el **fragmento**, que el navegador no manda nunca
  al servidor ni en el `Referer` (además `Referrer-Policy: no-referrer`).
- El servidor solo guarda `SHA-256("tutoria-aportar:" + token)`, el **abast cifrado** con AES-GCM y la `clau`
  (AAD `tutoria-abast-v1`) y la caducidad. El abast dice qué alumnos y qué campos ve el enlace, y lleva la clave
  pública del tutor.
- Un enlace por especialista y área (toda la clase), uno por alumno (su autoevaluación, solo su nombre) y uno por
  familia (solo su hijo o hija). Caducan (15–90 días; máximo 150 en el servidor) y se revocan.
- Respuestas **selladas para el tutor**: ECDH efímero con la clave pública del tutor → HKDF-SHA256 → AES-GCM; el
  contexto `tutoria-aportacio-v1|hash|aparelh` es a la vez *info* de HKDF y AAD (un sello no sirve para otro enlace u
  otro aparelh). Una fila por enlace y aparelh (como mucho 6), que se sustituye en cada envío.
- El aparelh del colaborador guarda un **brolhon** cifrado con la `clau` (localStorage) y lo manda entero con pausa
  de 1,5 s, al volver la conexión y cada 30 s. Sin conexión se puede seguir con el abast guardado: no se pierde nada.
- El tutor recoge (`Recuperar respòstes` y al abrir la pantalla), abre los sellos con su clave privada y **fusiona**:
  solo alumnos y campos del abast del enlace, valores válidos (nivel 0–3, texto ≤ 1500), por campo gana el más
  reciente y el momento del aparelh nunca pasa del de llegada al servidor (un reloj adelantado no gana al tutor).
  Idempotente. El tutor puede corregir cualquier campo después.

### API
- Pública, fuera del middleware de Access: `POST /aportar/api/obrir` y `POST /aportar/api/respondre`
  (`functions/aportar/api/[accio].ts`). Sin cookies, `no-store`, `noindex`.
- Del tutor, detrás de Access (`/api/*`): `POST /api/informe/enllac` (registrar, revocar, eliminar; solo el hash) y
  `GET /api/informe/respostes?desde=`.
- D1: `aportacions_enllacos`, `aportacions_respostes`, `aportacions_limits` (`migrations/0002_aportacions.sql`; la API
  también las crea si faltan). Se borran solos los enlaces caducados hace más de 30 días y sus respuestas.

### Página pública y Cloudflare Access
- `/aportar/` es un build aparte (`vite.aportar.config.ts` → `dist/aportar`, assets en `/aportar/assets/`), sin service
  worker, solo en aranés, botones de 48 px, guardado automático y aviso de estado al pie.
- Cabeceras en `public/_headers`: CSP estricta (`default-src 'none'`, solo `self`), `no-referrer`, `noindex`,
  `nosniff`, `frame-ancestors 'none'`.
- Access: **una** aplicación *Self-hosted* nueva con dominio `tutoria.pretzhet.app`, ruta `aportar` y política
  **Bypass › Everyone** (pasos en `docs/despliegue.md`). Cubre `/aportar/`, sus assets, su `version.json` y
  `/aportar/api/*`; todo lo demás (la app y `/api/*`) sigue detrás de Access. El service worker de la app no toca
  `/aportar` (ni precache ni navegación).
- Actualización obligatoria (0031) también en `/aportar`: mira `/aportar/version.json` y se aplaza mientras se escribe
  o queda brolhon por guardar; antes de recargar guarda y manda.

### Foto y PDF
- Foto de portada solo si la autorización «Fòto» del alumno está en **òc/tostemp** (`si`); si no, aviso y portada
  neutra. Se recorta en el aparelh a la proporción del marco.
- PDF en el aparelh con pdf-lib (fuentes estándar; lo que no se puede escribir se quita), uno o toda la clase en zip
  (fflate). Los metadatos de la plantilla (título, autor…) **no** pasan al informe.

### Ajuda IA
Tarea `seccio` (prosa por sección o caja, primera persona para el alumnado y tercera para los maestros), por el
camino de siempre (anonimizar, revisar, aplicar). `peticioSeccio` acepta `exemplesEstil` por sección: hook para
«aprender mi estilo» cuando haya informes de referencia.

## Modelo de amenazas
| Riesgo | Mitigación |
| --- | --- |
| Servidor o base comprometidos | Solo hashes, abast cifrado con una clave que nunca llega al servidor y respuestas selladas para la clave privada del tutor (cifrada con el resto de sus datos). Sin la URL completa no se lee nada. |
| Enlace perdido o reenviado | Quien lo tenga ve el abast (nombres de su alcance) y puede escribir en él, pero **no puede leer** lo que ya se ha mandado (las respuestas son de solo escritura). El tutor revoca y crea otro; todo lo que entra se puede revisar y corregir. Caducidad obligatoria. |
| Un enlace intenta escribir fuera de su parte | La fusión descarta alumnos y claves fuera del abast y valores inválidos; se cuenta como rechazado. |
| Revocación | El servidor responde 410 a abrir y responder; lo ya recibido se conserva hasta «Eliminar». |
| Fuerza bruta de tokens | 128 bits de azar; límites por IP (abrir 30/min, fallos 10/min) y por enlace (60 envíos/min); IP solo como hash. |
| Abuso de tamaño | Cuerpo ≤ 400 kB, abast ≤ 200 kB, sello ≤ 300 kB, ≤ 6 aparelhs por enlace, textos ≤ 1500 caracteres. |
| Fuga por Referer, historial o caché | Fragmento fuera de las peticiones, `no-referrer`, `no-store`; el brolhon local va cifrado con la clave del enlace. |
| Inyección de scripts en la página pública | React escapa el texto; CSP sin `unsafe-inline` en scripts y sin orígenes externos. |
| Reloj del aparelh adelantado | El momento se limita al de llegada al servidor. |
| Exposición de más rutas | El bypass de Access es solo `/aportar`; la API del tutor está en `/api/informe/*`, detrás del middleware de Access. |

Límites conocidos: quien tenga un enlace de especialista ve los nombres de la clase (es su trabajo); un móvil perdido
con el brolhon guardado lo descifra solo con la URL (que está en el historial de ese aparelh).

## Consecuencias
- El tutor debe subir la plantilla en blanco del centro (no la del ejemplo con marcas) y crear la aplicación de Access.
- La plantilla y los datos reales no están en el repositorio; las pruebas usan una plantilla generada y alumnado ficticio.
- Si cambia la plantilla del centro (páginas, tablas), hay que regenerar `mapa.ts` con el script.
