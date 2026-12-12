# Despliegue en Cloudflare

TUTOR-ia se publica en **Cloudflare Pages** (app + API de sincronización) con una base **D1** y
**Cloudflare Access** delante. Todo cabe en el plan gratuito.

## 1. Base de datos D1

1. Panel de Cloudflare › **Storage & Databases › D1** › *Create database* › nombre `tutoria`.
2. Abre la base › pestaña **Console** › pega el contenido de `migrations/0001_sync.sql` › *Execute*.

## 2. Proyecto de Pages

1. **Workers & Pages › Create › Pages › Connect to Git** › repositorio `Tutoria`.
2. Rama de producción: `main` (o la rama que se use). Framework: *None*.
   - Build command: `npm run build`
   - Build output directory: `dist`
3. Tras el primer despliegue: **Settings › Bindings › Add › D1 database** › nombre de variable `DB` ›
   base `tutoria`. Vuelve a desplegar.
4. **Custom domains** › `tutoria.pretzhet.app` (activo). Antes, añadir ese hostname a la aplicación de Access TUTOR-ia.
   Si da error 522: revisar en DNS que `tutoria` sea un CNAME a `tutoria-7y6.pages.dev` (proxied) y no un registro antiguo.

## 3. Cloudflare Access (solo entra el tutor)

1. **Zero Trust › Access › Applications › Add › Self-hosted** › dominio `tutoria.pretzhet.app`
   (y el `*.pages.dev` del proyecto).
2. Política: *Allow* › *Emails* › el correo del tutor. Método: código por correo o Google.
3. Copia el **Application Audience (AUD) Tag**.
4. En Pages › **Settings › Variables**: `ACCESS_TEAM_DOMAIN` = `<equipo>.cloudflareaccess.com` y
   `ACCESS_AUD` = el AUD copiado. Vuelve a desplegar.

5. **Icono del iPhone:** al añadir a la pantalla de inicio, iOS pide `/apple-touch-icon.png` sin la sesión de Access y
   recibe la página de acceso, así que pone una «T». Crear otra aplicación *Self-hosted* con dominio
   `tutoria.pretzhet.app` y ruta `apple-touch-icon.png` (repetir para `favicon.svg` y `manifest.webmanifest`),
   con una política **Bypass › Everyone**. Son archivos públicos sin datos. Para la app Ahèrs, ver §6.

6. **Ya no hay enlaces de aportación (decisión 0036):** si se creó la aplicación de Access `TUTOR-ia aportar`
   (Bypass de `/aportar`), **eliminarla** en Zero Trust › Access › Applications: la ruta ya no existe y así no queda
   ninguna excepción al inicio de sesión. Si la base D1 tiene las tablas `aportacions_*`, se pueden borrar pegando
   `migrations/0003_treure_aportacions.sql` en la *Console* de D1 (opcional).

## 4. Primer uso

1. En el aparato principal: crear el PIN (6 cifras recomendado) y guardar la clave de emergencia en papel.
2. Ajustes › **Activar era sincronizacion** › escribir el PIN.
3. En cada aparato nuevo: código del correo de Cloudflare › **Ja utilizi TUTOR-ia en un aute dispositiu** ›
   el mismo PIN. (Si el aparato ya tenía su propio PIN, Ajustes › Activar lo lleva a esa pantalla.)

## 5. Avisos en el iPhone (Ahèrs, decisión 0039)

1. **Base de datos:** consola de D1 › pega `migrations/0004_avisos.sql` › *Execute*.
2. **Claves VAPID** (una sola vez, en el ordenador): `node scripts/claves-vapid.mjs`.
   - Copia `VAPID_PUBLICA` en `wrangler.toml` y en `workers/avisos/wrangler.toml` (no es secreta) y haz commit.
   - La privada **no** va al repositorio: en Pages › **Settings › Variables and Secrets › Add › Secret**
     `VAPID_PRIVADA` (solo para el aviso de prueba) y en el Worker (paso 3). Vuelve a desplegar Pages.
3. **Worker con cron** (envía los avisos cada minuto):
   ```
   npx wrangler login
   npx wrangler deploy -c workers/avisos/wrangler.toml
   npx wrangler secret put VAPID_PRIVADA -c workers/avisos/wrangler.toml
   ```
   Queda en **Workers & Pages › tutoria-avisos** (plan gratuito). No tiene dirección pública (`workers_dev = false`).
4. **Access:** no hace falta tocar nada; los avisos salen del Worker hacia Apple, no entran por `tutoria.pretzhet.app`.
5. **En el iPhone:** los avisos se activan en la app Ahèrs (§6, paso 4).

## 6. App Ahèrs en ahers.pretzhet.app (decisión 0040)

1. **Dominio:** Workers & Pages › proyecto de TUTOR-ia › **Custom domains › Set up a custom domain** ›
   `ahers.pretzhet.app`. Cloudflare crea el registro DNS solo. Es el mismo despliegue: no hay que publicar nada aparte.
2. **Access:** Zero Trust › Access › Applications › la aplicación de TUTOR-ia › **Edit** › añadir el dominio
   `ahers.pretzhet.app` (mismo AUD: no hay que cambiar `ACCESS_AUD`). El icono de la pantalla de
   inicio va dentro de la propia página (no necesita Bypass). Opcional, para el manifiesto: en la aplicación *Bypass*
   «TUTOR-ia icona» (§3.5) añadir, con dominio `ahers.pretzhet.app`, las rutas `ahers/manifest.webmanifest` y
   `ahers/icono-192.png`.
3. **En el iPhone:** Safari › `https://ahers.pretzhet.app` (se va sola a `/ahers/`) › Compartir › **Añadir a pantalla
   de inicio**. Abrir Ahèrs desde el icono › «Ya uso TUTOR-ia en otro dispositivo» › PIN.
4. **Avisos:** en Ahèrs › Configuración › **Avisos en el iPhone › Activar los avisos** › permitir › **Enviar un aviso
   de prueba** (necesita el §5 hecho).

## Empezar de cero (solo sin datos reales)

Si el servidor queda con una cuenta a la que ningún aparato puede entrar: consola de D1 ›
`DELETE FROM filas; DELETE FROM meta;` y repetir el primer uso.

## Desarrollo local

```
npm run build
npx wrangler d1 migrations apply tutoria --local
npx wrangler pages dev dist --binding MODO_DESARROLLO=1
```
