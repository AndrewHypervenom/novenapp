// Se suma al service worker que genera vite-plugin-pwa. Al publicar una versión
// nueva, las páginas que siguen abiertas con la anterior se recargan solas. Si no,
// pedirían archivos que ya no existen, y la pandereta quedaría sin 3D y muda.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((pages) => {
      // Sin esperar la recarga: es ella la que espera a que termine esta activación
      pages.forEach((page) => page.navigate(page.url).catch(() => {}));
    }),
  );
});
