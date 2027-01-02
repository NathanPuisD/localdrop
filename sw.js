/* Hopdurab hors ligne : la page vient d'internet si possible, sinon de la copie gardée sur le téléphone. */
const CACHE = 'voisidrop-0.9.12';
const PAGE = './index.html';
const LOCAL = ['ouverture.js', 'carotte.js', 'suivi.js', 'suivi.css', 'aide.js', 'aide.css', 'profil.js', 'profil.css', 'accueil.js', 'accueil.css', 'fidele.js', 'fidele.css', 'glisse.js', 'img/produits.webp', 'img/graines.svg', 'img/logo-fonce.webp', 'img/logo-clair.webp', 'img/panier-fonce.webp', 'img/panier-clair.webp', 'carotte.css', 'jardin.js', 'jardin.css', 'entree.js', 'entree.css', 'facture.js', 'fonts/baloo2-latin.woff2', 'fonts/baloo2-latin-ext.woff2', 'api.js', 'config.js', 'admin.html', 'admin.js', 'confidentialite.html', 'conditions.html', 'mentions.html', 'site/', 'site/lang.js', 'site/art.js', 'site/demo.js', 'site/site.js', 'site/pro.js', 'site/plus.js', 'site/suite.js', 'site/compte.js', 'site/atout.js', 'site/commerce.js', 'site/abonnes.js', 'site/commerce.css', 'site/compte.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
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

/* Notification reçue, même app fermée. k : « Oui, publie » d'un commerçant, sans ouvrir l'app (Android et ordinateur ; ailleurs, toucher la notification ouvre « Aujourd\'hui »). */
let CFG = {}; try { self.window = self; importScripts('config.js'); CFG = self.VD_CONFIG || {}; } catch (x) {}
async function propose(k, oui) {
  let n = -1; try { const r = await fetch(`${CFG.url}/rest/v1/rpc/vd_prop_say`, {method:'POST', headers:{apikey:CFG.key, 'Content-Type':'application/json'}, body:JSON.stringify({cle:k, oui})}); if (r.ok) n = await r.json(); } catch (x) {}
  if (oui || n < 0) await self.registration.showNotification('Hopdurab', {body:n > 0 ? (n > 1 ? `C'est en ligne : ${n} paniers.` : 'C\'est en ligne : 1 panier.') : 'Rien n\'a été publié. Touche ici pour le faire toi-même.', icon:'icons/icon-192.png', tag:'vdprop', data:{pro:1}});
}
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification('Hopdurab', {body: (d.b || '').replace(/VoisiDrop|Yadurab/g, 'Hopdurab') || 'Tu as un nouveau message.', icon: 'icons/icon-192.png', tag: 'vd' + (d.id || ''), data: {site: d.p === 'site', k: d.k || '', pro: /^Il te reste quelque chose/.test(d.b || '') ? 1 : 0}, ...(d.k ? {actions: [{action:'oui', title:'Oui, publie'}, {action:'non', title:'Pas aujourd\'hui'}]} : {})}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const nd = e.notification.data || {}; if (nd.k && (e.action === 'oui' || e.action === 'non')) { e.waitUntil(propose(nd.k, e.action === 'oui')); return; }
  const site = !!nd.site, base = self.registration.scope;
  e.waitUntil((async () => {
    for (const w of await self.clients.matchAll({type: 'window', includeUncontrolled: true})) { const p = w.url.slice(base.length); if (w.url.startsWith(base) && !/^(admin|confidentialite|conditions|mentions|commerce|ville)/.test(p) && p.startsWith('site/') === site) { w.postMessage({vd: nd.tk ? 'ticket' : nd.pro ? 'pro' : 'inbox'}); return w.focus(); } }
    return self.clients.openWindow(base + (site ? nd.pro ? 'site/#/pro' : 'site/#/compte/msg' : nd.pro ? 'index.html?app&pro' : nd.tk ? 'index.html?app' : 'index.html?app&msg'));
  })());
});
