// Service worker mínimo: permite instalar la app y abrir su "cascarón" sin conexión.
// NUNCA guarda respuestas de la API (pedidos, teléfonos, etc.): esas siempre van a la red.
const CACHE = 'ww-staff-v2';
const SHELL = ['./', 'index.html', 'staff.js', 'manifest.json', 'icon-192.png', 'icon-512.png',
               '../site/assets/css/portal.css', '../site/assets/js/portal.js', '../site/assets/js/config.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/') || url.origin !== location.origin) return;   // API y otros dominios: red directa
  // Red primero (siempre la versión más nueva); si no hay red, lo guardado.
  e.respondWith(fetch(e.request).then((res) => {
    const copia = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
