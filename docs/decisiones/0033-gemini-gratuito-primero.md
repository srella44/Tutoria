# 0033 · Gemini (plan gratuito) primero; Workers AI de reserva

**Estado:** aceptada · 2026-12-04 · amplía la 0028 (ayuda de IA) y la 0032 (borradores de toda la clase).

## Contexto
El tutor quiere «la mejor IA gratuita» para «Ajuda IA» y los borradores de la clase. Workers AI (Llama 3.3 70B) funciona,
pero su aranés tiene más interferencias y su cuota diaria gratuita se acaba pronto con los informes de toda la clase.
Prueba del 04/12/2026 con una clave gratuita de Google AI Studio y un prompt ficticio (punto compatible con OpenAI):

| Modelo | Resultado |
| --- | --- |
| `gemini-4-hydrogen` | Bien, ~10-14 s. El mejor aranés de los probados. |
| `gemini-3.5-flash` | Bien, ~5-15 s. Algo más de interferencias. |
| `gemini-3.8-flash` | Bien pero ~75 s y más catalanismos (no se usa por defecto). |
| `gemini-4-neon`, `gemini-4-carbon`, `gemini-pro-latest`, `gemini-3.1-pro-preview` | 429: sin cuota gratuita. |
| `gemini-2.5-pro`, `gemini-4-argon` | 404 para usuarios nuevos. |

Son modelos «que piensan»: `max_tokens` cuenta también el razonamiento y, sin margen, la respuesta visible salía cortada.

## Decisión del usuario
- **La mejor IA gratuita**, con Gemini como proveedor principal.
- **Acepta** que, en el plan gratuito, Google pueda usar los prompts para mejorar sus productos. Por eso los prompts
  siguen **exactamente igual de anonimizados** que hasta ahora (0028): nombres → marcas, sin teléfonos, correos, DNI
  ni contraseñas, revisados por el tutor antes de enviar, y la segunda barrera del servidor (rechaza correos y teléfonos).
- **Nunca pagar nada.** Ni facturación, ni modelos de pago, ni nivel de pago. **El proyecto de Google de la clave no debe
  tener NUNCA la facturación activada**: sin facturación, al acabar la cuota Google responde 429 y no cobra; con
  facturación, el mismo uso se cobraría. Si algún día Google pide activar la facturación para seguir, se deja de usar
  Gemini (Workers AI queda solo).

## Cómo funciona (`functions/api/ia.ts`)
1. Si existe el secreto `GEMINI_API_KEY`: `GEMINI_MODEL` (por defecto `gemini-4-hydrogen`; solo de una lista de modelos
   gratuitos) y después `gemini-3.5-flash`, por `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`
   con `reasoning_effort: "low"` y `max_tokens` = tope visible de la tarea + 7000 de margen para el razonamiento.
2. Se pasa al siguiente con 429 (sin cuota), 5xx, tiempo agotado, error del modelo, respuesta vacía o cortada
   (`finish_reason: length`).
3. Si fallan todos los de Gemini, o no hay clave: Workers AI exactamente como antes (mismo modelo, `IA_MODEL`, topes por
   tarea). **Sin la clave, el comportamiento es idéntico al anterior.**
- **Tiempos:** cada llamada a Gemini, 60 s como mucho; Gemini en total, 90 s (no se empieza otro modelo con menos de 15 s),
  para que siempre quede turno a Workers AI.
- **Mismo prompt** para los dos, ajustado para Gemini: lista de catalanismos a evitar («Ath delà», «Atau meteis»,
  «Encoratjatz», «Cordialament», «fet»…) con su forma aranesa según `docs/glossari-aranes.md` («hèt», «veir»,
  «pantalha», «baishar») y sin saludos ni despedidas. Sigue prohibido inventar, evaluar o diagnosticar.
- **Quién responde:** la respuesta lleva `font` (`proveidor`, `model` y, si Gemini no respondió, `gemini: quota|error`).
  «Ajuda IA» lo muestra en pequeño bajo la propuesta: «Gemini», «Cloudflare», «Cloudflare (Gemini sense quòta aué)» o
  «Cloudflare (Gemini non a pogut respóner)».
- **Errores:** `limit` (y la pausa de la cola «era rèsta deman») **solo cuando todo está agotado**: Gemini sin cuota (o
  sin clave) y Workers AI en su límite diario. Si Gemini falló por otro motivo y Workers AI está en su límite: `ocupada`;
  la cola se para sin pausa y «Contunhar» sigue enseguida.

## Límites del plan gratuito
Las cuotas gratuitas de Gemini son por proyecto y por modelo (peticiones por minuto y por día) y Google las cambia sin
aviso; se renuevan cada día (medianoche del Pacífico). Workers AI tiene su propia cuota diaria (medianoche UTC). La cola
de la clase pausa hasta la medianoche local, una aproximación: «Contunhar» permite probar antes.

## Configuración
`GEMINI_API_KEY` como **Secret** en Workers & Pages › tutoria › Settings › Variables and Secrets (Production), creada en
Google AI Studio en un proyecto **sin facturación**, y volver a desplegar. Los `[vars]` de `wrangler.toml` mandan sobre
las variables de texto del panel, pero los secretos se conservan (como `GOOGLE_CLIENT_SECRET`). `GEMINI_MODEL` no hace
falta (el valor por defecto está en el código).

## Pruebas
`test/functions/ia.test.ts` (fetch y Workers AI simulados: cadena, tiempos, lectura de la respuesta, `limit`/`ocupada`,
segunda barrera) y `src/lib/colaInformes.test.ts` (`ocupada` no pausa). Las llamadas reales solo con texto ficticio.
