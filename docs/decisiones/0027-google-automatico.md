# 0027 · Las citas se envían solas a Google Calendar

**Estado:** aceptada (29/11/2026)

**Contexto.** Una amassada creada en Tutoria no aparecía en Google Calendar: había que abrirla y marcar
«Enviar a Google Calendar». El tutor espera verla en el calendario sin más.

**Decisión.**
- Con Google conectado y datos propios (nunca los de ejemplo), `SincronizacionGoogle` envía cada amassada o
  Claustre que no haya pasado (desde ayer) al calendario principal, y la actualiza si cambian la fecha o el tipo.
- Color «Salvia» (colorId 2) en todas las citas de Tutoria.
- Título genérico como hasta ahora: «Amassada de Tutoria» para las amassades; el tipo para Claustre. Sin nombres.
- Si se elimina la cita, se quita el evento. Si el tutor desmarca la casilla, la cita guarda `google: false` y
  ya no se vuelve a enviar; al marcarla de nuevo, vuelve.
- Cada dispositivo recuerda en localStorage qué citas ha enviado (id aleatorio → fecha y título genérico): no
  son datos personales. El evento se busca en Google por el id de la cita, así que dos dispositivos no lo duplican.
