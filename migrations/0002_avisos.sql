-- Avisos en el iPhone (decisión 0032). El servidor no guarda ningún texto: solo cuándo hay que avisar.
-- id = huella SHA-256 del id del pendiente, para que no se pueda relacionar con las filas cifradas.
CREATE TABLE IF NOT EXISTS avisos (
  id TEXT PRIMARY KEY,
  cuando INTEGER NOT NULL,          -- momento del aviso (ms desde 1970, UTC)
  enviado INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS avisos_cuando ON avisos (enviado, cuando);

-- Suscripciones Web Push de cada aparato (dirección del servicio de Apple, Google o Mozilla).
CREATE TABLE IF NOT EXISTS suscripciones (
  endpoint TEXT PRIMARY KEY,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  creada INTEGER NOT NULL
);
