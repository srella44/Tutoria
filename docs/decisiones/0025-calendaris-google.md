# 0025 · Elegir qué calendarios de Google se ven

**Estado:** aceptada (29/11/2026)

Con Google conectado, la Agenda muestra debajo del botón de conexión una fila de calendarios de la cuenta (principal, propios y compartidos, como el del centro) para marcar cuáles se ven. Sin elección, se usan los marcados en Google Calendar. La elección se guarda en este dispositivo como huellas de los ids (no los ids, que pueden ser correos), para no dejar datos personales en localStorage. Las citas se siguen escribiendo solo en el principal.

## Conexión al recargar
La autorización de Google (una hora) se guarda en sessionStorage: recargar no desconecta; cerrar la pestaña o la app, sí. En localStorage queda solo la marca «ya conectado» (sin datos personales) para que el botón diga «Tornar a connectar» y no pida elegir cuenta. Desconectar a mano borra ambas. Para una conexión permanente haría falta un servidor que guarde un token de renovación (pendiente si se quiere).
