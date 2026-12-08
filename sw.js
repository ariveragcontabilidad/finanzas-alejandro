// Service worker: guarda la app para que abra sin internet y muestra los avisos del día.
// Red primero (para recibir versiones nuevas) y, si no hay conexión, lo guardado.
const CACHE = 'finanzas-v2';
const CACHE_AVISOS = 'finanzas-avisos';
const URL_AGENDA = './avisos/agenda.json';
const URL_MOSTRADOS = './avisos/mostrados.json';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE && c !== CACHE_AVISOS).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  if (new URL(e.request.url).pathname.includes('/avisos/')) return;
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./'))),
  );
});

const pad = (n) => String(n).padStart(2, '0');
function hoy() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function leer(cache, url, porDefecto) {
  const r = await cache.match(url);
  return r ? r.json() : porDefecto;
}

// Muestra una vez cada aviso de hoy (o de días pasados que no se alcanzaron a mostrar, hasta 2 días atrás).
async function mostrarPendientes() {
  if (self.Notification?.permission !== 'granted') return;
  const cache = await caches.open(CACHE_AVISOS);
  const agenda = await leer(cache, URL_AGENDA, []);
  const mostrados = new Set(await leer(cache, URL_MOSTRADOS, []));
  const fecha = hoy();
  const limite = new Date(Date.now() - 2 * 86400000);
  const desde = `${limite.getFullYear()}-${pad(limite.getMonth() + 1)}-${pad(limite.getDate())}`;
  for (const a of agenda) {
    if (a.fecha > fecha || a.fecha < desde || mostrados.has(a.etiqueta)) continue;
    await self.registration.showNotification(a.titulo, { body: a.cuerpo, tag: a.etiqueta, icon: './icono-192.png', badge: './icono-192.png' });
    mostrados.add(a.etiqueta);
  }
  // Solo se recuerdan las etiquetas recientes para que el archivo no crezca.
  const recientes = [...mostrados].filter((t) => t.slice(-10) >= desde);
  await cache.put(URL_MOSTRADOS, new Response(JSON.stringify(recientes), { headers: { 'Content-Type': 'application/json' } }));
}

self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'avisos') e.waitUntil(mostrarPendientes());
});

self.addEventListener('message', (e) => {
  if (e.data?.tipo === 'revisar-avisos') e.waitUntil(mostrarPendientes());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((ventanas) => (ventanas[0] ? ventanas[0].focus() : self.clients.openWindow('./'))),
  );
});
