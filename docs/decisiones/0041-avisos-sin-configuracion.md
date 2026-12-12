# 0041 · Avisos sin configurar nada a mano

**Estado:** aceptada · 2026-12-12 · simplifica la puesta en marcha de la decisión 0039

## Contexto
Los avisos de Ahèrs no funcionaban porque faltaba todo lo que había que hacer a mano en Cloudflare: crear las tablas,
generar las claves VAPID en un ordenador, copiar la clave privada como secreto en dos sitios y publicar el Worker con
`wrangler`. El tutor trabaja desde el iPhone y no tiene por qué manejar claves ni la línea de órdenes.

## Decisión
- **Tablas solas:** la API de avisos y el Worker crean `avisos` y `suscripciones` si no existen
  (`asegurarTablas` en `servidor/webpush.ts`, las mismas de `migrations/0004_avisos.sql`).
- **Claves solas:** la primera vez que hacen falta, el servidor genera el par VAPID con WebCrypto y lo guarda en D1
  (`meta`, clave `vapid`); la API y el Worker leen el mismo. La clave privada nunca sale del servidor ni pasa por
  nadie. Si se ponen `VAPID_PUBLICA` y `VAPID_PRIVADA` en la configuración, se usan esas (opcional).
- **Worker publicado por GitHub Actions** (`.github/workflows/worker-avisos.yml`): al unir cambios en
  `workers/avisos/` o `servidor/` en la rama de producción, o a mano con «Run workflow». Solo necesita el secreto del
  repositorio `CLOUDFLARE_API_TOKEN`; sin él, no hace nada.

## Consecuencias
- La clave privada VAPID está en D1, con los datos cifrados. Solo sirve para enviar avisos sin contenido a los
  aparatos suscritos del tutor.
- Si se vacía la tabla `meta` («Empezar de cero»), se crean claves nuevas y hay que volver a activar los avisos en cada
  aparato.
- `scripts/claves-vapid.mjs` queda solo para quien quiera poner claves propias.
