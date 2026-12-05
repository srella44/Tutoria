-- Decisión 0036: ya no hay enlaces de aportación (/aportar). Borra sus tablas si se habían creado (0002, retirada).
-- Opcional y sin riesgo: los datos de esas tablas estaban cifrados y ya no los lee nadie.
DROP TABLE IF EXISTS aportacions_respostes;
DROP TABLE IF EXISTS aportacions_enllacos;
DROP TABLE IF EXISTS aportacions_limits;
