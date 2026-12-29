/* Hopdurab hors ligne : la page vient d'internet si possible, sinon de la copie gardée sur le téléphone. */
const CACHE = 'voisidrop-7.2';
const PAGE = './index.html';
const LOCAL = ['ouverture.js', 'carotte.js', 'glisse.js', 'img/ouverture.webp', 'img/ouverture-retour.webp', 'img/logo-fonce.webp', 'img/logo-clair.webp', 'img/panier-fonce.webp', 'img/panier-clair.webp', 'carotte.css', 'jardin.js', 'jardin.css', 'entree.js', 'entree.css', 'facture.js', 'fonts/baloo2-latin.woff2', 'fonts/baloo2-latin-ext.woff2', 'api.js', 'config.js', 'admin.html', 'admin.js', 'confidentialite.html', 'conditions.html', 'mentions.html', 'site/', 'site/lang.js', 'site/art.js', 'site/demo.js', 'site/site.js', 'site/pro.js', 'site/plus.js', 'site/suite.js', 'site/compte.js', 'site/atout.js', 'site/commerce.js', 'site/commerce.css', 'site/compte.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  ...['es', 'it', 'de', 'pt', 'nl', 'pl', 'tr', 'ar'].map(l => `lang/${l}.js`), ...['en', 'es', 'it', 'de', 'pt', 'nl', 'pl', 'tr', 'ar'].map(l => `site/lang/${l}.js`)];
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
/* Langues et fichiers de l'app : toujours la version qui va avec la page, sinon la copie */
async function lang(u) {
  const key = u.origin + u.pathname, c = await caches.open(CACHE);
  const net = fetch(u.href, {cache: 'no-store'}).then(async r => { if (!r.ok) throw new Error('lang'); await c.put(key, r.clone()); return r; });
  net.catch(() => {});
  const old = await c.match(key);
  if (!old) return net;
  return Promise.race([net, new Promise(ok => setTimeout(() => ok(old), 4000))]).catch(() => old);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.endsWith('version.json')) return;
  /* Le site et l'admin ont leurs propres pages : jamais celle de l'app à leur place */
  if (u.origin === location.origin && (/\/(admin|confidentialite|conditions|mentions)\.html$/.test(u.pathname) || u.pathname.includes('/site/') || /\/(commerce|ville)\//.test(u.pathname))) { e.respondWith(lang(u)); return; }
  if (e.request.mode === 'navigate') { e.respondWith(page(e.request)); return; }
  if (u.origin === location.origin && (u.pathname.includes('/lang/') || /\/(api|config|admin|ouverture|glisse)\.js$/.test(u.pathname))) { e.respondWith(lang(u)); return; }
  if (u.origin === location.origin || LIBS.includes(u.href)) {
    e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
  }
});

/* Notification reçue, même app fermée */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification('Hopdurab', {body: (d.b || '').replace(/VoisiDrop|Yadurab/g, 'Hopdurab') || 'Tu as un nouveau message.', icon: 'icons/icon-192.png', tag: 'vd' + (d.id || ''), data: {site: d.p === 'site'}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const nd = e.notification.data || {}, site = !!nd.site, base = self.registration.scope;
  e.waitUntil((async () => {
    for (const w of await self.clients.matchAll({type: 'window', includeUncontrolled: true})) { const p = w.url.slice(base.length); if (w.url.startsWith(base) && !/^(admin|confidentialite|conditions|mentions|commerce|ville)/.test(p) && p.startsWith('site/') === site) { w.postMessage({vd: nd.tk ? 'ticket' : 'inbox'}); return w.focus(); } }
    return self.clients.openWindow(base + (site ? 'site/#/compte/msg' : nd.tk ? 'index.html?app' : 'index.html?app&msg'));
  })());
});
