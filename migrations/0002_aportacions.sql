-- Aportaciones al informe trimestral (decisión 0034). Las funciones crean estas tablas solas si faltan
-- (src/lib/informe/servidor.ts, ESQUEMA); este fichero es la referencia para la consola de D1 o wrangler.
-- El servidor solo guarda el SHA-256 de cada token, el abast cifrado (AES-GCM con la clave del fragmento de la URL)
-- y las respuestas selladas para la clave pública del tutor.
CREATE TABLE IF NOT EXISTS aportacions_enllacos (hash TEXT PRIMARY KEY, iv TEXT NOT NULL, c TEXT NOT NULL,
  expira INTEGER NOT NULL, revocat INTEGER NOT NULL DEFAULT 0, creat INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS aportacions_respostes (hash TEXT NOT NULL, client TEXT NOT NULL, segell TEXT NOT NULL,
  rebut INTEGER NOT NULL, PRIMARY KEY (hash, client));
CREATE INDEX IF NOT EXISTS aportacions_respostes_rebut ON aportacions_respostes (rebut);
CREATE TABLE IF NOT EXISTS aportacions_limits (clau TEXT PRIMARY KEY, finestra INTEGER NOT NULL, n INTEGER NOT NULL);
