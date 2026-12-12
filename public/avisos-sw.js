// Avisos de Mis pendientes (decisión 0039): al tocarlos se abre la app aparte, en /pendientes/. Lo carga el service worker de la PWA (importScripts, vite.config.ts).
// El aviso llega sin contenido: el servidor no sabe de qué trata. Los textos los deja la app en la caché
// «tutoria-avisos» en el idioma elegido (src/lib/avisos.ts); si no están, se muestra solo el nombre de la app.
self.addEventListener('push', (evento) => {
  evento.waitUntil((async () => {
    let textos = { titulo: 'Mis pendientes', cuerpo: '' }
    try {
      const guardado = await (await caches.open('tutoria-avisos')).match('/avisos-textos')
      if (guardado) textos = { ...textos, ...(await guardado.json()) }
    } catch { /* sin caché: textos por defecto */ }
    await self.registration.showNotification(textos.titulo, {
      body: textos.cuerpo,
      icon: '/pendientes/icono-192.png',
      badge: '/pendientes/icono-192.png',
      tag: 'mis-pendientes',
      renotify: true,
      data: { url: '/pendientes/' },
    })
  })())
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const url = new URL(evento.notification.data?.url ?? '/pendientes/', self.location.origin).href
  evento.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const v of ventanas) {
      if ('focus' in v) {
        await v.focus()
        if ('navigate' in v) await v.navigate(url).catch(() => undefined)
        return
      }
    }
    await self.clients.openWindow(url)
  })())
})
