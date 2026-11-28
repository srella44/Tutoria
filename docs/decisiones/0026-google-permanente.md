# 0026 · Conexión permanente con Google Calendar

**Estado:** aceptada (29/11/2026)

El tutor quiere que el calendario quede conectado hasta que él lo desconecte. Un token de Google en el navegador dura una hora, así que:

- La app pide un **código** a Google (Google Identity Services, `initCodeClient`, ventana emergente).
- `functions/api/google.ts` lo cambia por un **token de renovación** y lo guarda **cifrado** (AES-GCM con una llave derivada del secreto de cliente) en D1, tabla `meta`, clave `google`.
- La app pide a `/api/google` un token de acceso al abrirse, al volver a ella y antes de que caduque. No hay que volver a conectar.
- «Desconnectar» revoca el permiso en Google y borra el token.
- Todo `/api` está detrás de Cloudflare Access.

Requisitos: `GOOGLE_CLIENT_ID` (público, en `wrangler.toml`) y el **secreto** `GOOGLE_CLIENT_SECRET` en Cloudflare Pages (lo pega el tutor). La app de Google debe estar **en producción** (no en prueba): en modo prueba Google caduca los tokens de renovación a los 7 días. Sin el secreto, la app sigue usando la conexión de una hora en el navegador.
