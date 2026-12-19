/* VoisiDrop hors ligne : la page vient d'internet si possible, sinon de la copie gardée sur le téléphone. */
const CACHE = 'voisidrop-2.0';
const PAGE = './index.html';
const LOCAL = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'
];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const r = await fetch(PAGE, {cache: 'no-store'});
    if (!r.ok) throw new Error('page');
    await c.put(PAGE, r);
    await Promise.allSettled([...LOCAL, ...LIBS].map(u => c.add(u)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('voisidrop-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
async function page(req) {
  const c = await caches.open(CACHE);
  const net = fetch(req.url, {cache: 'no-store'}).then(async r => { if (r.ok) await c.put(PAGE, r.clone()); return r; });
  net.catch(() => {});
  const old = await c.match(PAGE);
  if (!old) return net;
  /* Réseau très lent : après 4 s on affiche la copie */
  return Promise.race([net, new Promise(ok => setTimeout(() => ok(old), 4000))]).catch(() => old);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.endsWith('version.json')) return;
  if (e.request.mode === 'navigate') { e.respondWith(page(e.request)); return; }
  if (u.origin === location.origin || LIBS.includes(u.href)) {
    e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
  }
});
