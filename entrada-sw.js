// Deja abrir el escáner sin internet. Solo guarda la página; la lista la guarda la propia página.
const CAJA = 'entrada-1', PAGINA = '/entrada', PIEZAS = ['/lib/jsQR.js', '/img/piedra.webp'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll([PAGINA, ...PIEZAS]))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('entrada-') && x !== CAJA).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.respondWith((async () => { // la versión nueva si hay red; si tarda, la guardada
    const caja = await caches.open(CAJA), red = fetch(PAGINA).then(r => { if (r.ok) caja.put(PAGINA, r.clone()); return r; });
    red.catch(() => {});
    return await Promise.race([red, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => caja.match(PAGINA)) || red;
  })());
  else if (PIEZAS.includes(u.pathname)) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
