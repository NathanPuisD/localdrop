/* VoisiDrop, le site web : accueil, offres, page commerce, partenaire, mon compte.
   Mêmes comptes et même base que l'app. Le site n'enregistre rien lui-même : il envoie des actions et affiche la réponse de la base. */
const NET = window.VDNET, DEMO = /[?&]demo\b/.test(location.search) || !NET.on;
const APP_URL = 'https://nathanpuisd.github.io/localdrop/';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const eur = n => (Math.round((+n || 0) * 100) / 100).toLocaleString(VDL.loc, {style:'currency', currency:'EUR'});
const p2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, today = () => ymd(new Date()), hmNow = () => { const d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
const dfr = (k, o) => new Date(k + 'T12:00').toLocaleDateString(VDL.loc, o || {day:'numeric', month:'short'});
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => p2(b.toString(16))).join('');
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], SEM = [1, 2, 3, 4, 5, 6, 0];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1), pl = (n, a, b) => `${n} ${n > 1 ? b || a + 's' : a}`;
const I = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = {x:I('M6 6l12 12M18 6L6 18'), heart:I('M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'), share:I('M12 3v12M7 8l5-5 5 5M5 14v6h14v-6'), pin:I('M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'), dl:I('M12 4v11M7 11l5 5 5-5M5 20h14'), plus:I('M12 5v14M5 12h14')};

/* ---------- Données ---------- */
const blank = () => ({shops:[], offers:[], res:[], reviews:[], issues:[], scheds:[], users:[], log:[], photos:{}, settings:{commission:.1, boostPrice:4.99, maxBoost:3}, session:null});
let D = blank(), P = blank(), pubState = DEMO ? 'ok' : 'wait', netMsg = '';
const ui = {page:'', q:{}, pos:null, posName:'', f:{q:'', cat:'', tag:'', max:15, now:false, sort:'near'}, push:'', acc:'res', pro:{}};
try { const p = JSON.parse(localStorage.getItem('voisidrop.site.pos')); if (p) { ui.pos = p.pos; ui.posName = p.name; } } catch (e) {}
const me = () => D.users.find(u => u.id === D.session) || null, src = () => DEMO || me() ? D : P;
const shopOf = id => src().shops.find(s => s.id === id), isClosed = (s, d = today()) => s.close1 === d || !!(s.vac && d >= s.vac[0] && d <= s.vac[1]);
const onSale = o => { const s = shopOf(o.shopId); return !!s && s.status === 'active' && !isClosed(s) && o.date === today() && o.qty > 0 && hmNow() < o.to; };
const hav = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
const dist = s => ui.pos && s.lat != null ? hav(ui.pos, [s.lat, s.lng]) : null, km = m => m == null ? '' : m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 1e4 ? 1 : 0).replace('.', ',') + ' km';
const catOf = k => CATS[k] || CATS.trait;

/* Une action : la démo la joue ici, sinon la base répond oui ou dit pourquoi non */
async function act(...ops) {
  if (DEMO) { const c = JSON.parse(JSON.stringify(D)); ops.forEach(o => demoAct(c, o)); D = c; keepDemo(); paint(); return; }
  await NET.act(...ops);
}
const keepDemo = () => { try { localStorage.setItem(DEMO_KEY, JSON.stringify({day:today(), D})); } catch (e) {} };
/* Bouton qui attend la réponse, puis message */
async function go(btn, ops, ok) {
  if (btn) btn.disabled = true;
  try { await act(...[].concat(ops)); if (ok) toast(ok); return true; } catch (e) { toast(e.message); paint(); return false; } finally { if (btn && btn.isConnected) btn.disabled = false; }
}
let pubSig = '', dSig = '';
async function pull() {
  if (DEMO || me()) return;
  try {
    const r = await NET.pub('vd_public'), sig = JSON.stringify({...r, now:0}); pubState = 'ok';
    if (sig !== pubSig) { const ph = P.photos; pubSig = sig; P = {...blank(), ...r, photos:ph}; paint(); }
    const want = [...new Set(P.offers.map(o => o.photo).filter(x => x && !P.photos[x]))].slice(0, 60);
    for (let i = 0; i < want.length; i += 12) { const g = await NET.pub('vd_public_photos', {ids:want.slice(i, i + 12)}); if (Object.keys(g).length) { Object.assign(P.photos, g); paint(); } }
  } catch (e) { const s = e.code === 'net' ? (pubState === 'ok' ? 'ok' : 'net') : 'setup'; if (s !== pubState) { pubState = s; paint(); } }
}

/* ---------- Petits outils d'écran ---------- */
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; try { t.hidePopover(); t.showPopover(); } catch (e) {} clearTimeout(tt); tt = setTimeout(() => { try { t.hidePopover(); } catch (e) {} }, 4200); }
function dlg(html) { const d = $('#dlg'); d.innerHTML = `<button class="x" data-close aria-label="Fermer">${IC.x}</button><div>${html}</div>`; if (!d.open) d.showModal(); d.scrollTop = 0; }
const closeDlg = () => { if ($('#dlg').open) $('#dlg').close(); };
const lib = (js, css) => lib[js] = lib[js] || new Promise((ok, no) => { if (css) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = css; document.head.append(l); } const s = document.createElement('script'); s.src = js; s.onload = ok; s.onerror = () => { delete lib[js]; no(new Error('lib')); }; document.head.append(s); });
const CDN = 'https://cdn.jsdelivr.net/npm/', leaflet = () => lib(CDN + 'leaflet@1.9.4/dist/leaflet.js', CDN + 'leaflet@1.9.4/dist/leaflet.css');
async function qrs() {
  if (!$('[data-qr]')) return;
  try { await lib(CDN + 'qrcode-generator@1.4.4/qrcode.js'); } catch (e) { $$('[data-qr]').forEach(x => { x.textContent = 'QR code indisponible sans connexion.'; }); return; }
  $$('[data-qr]').forEach(x => { const q = window.qrcode(0, 'M'); q.addData(x.dataset.qr); q.make(); x.innerHTML = q.createSvgTag({cellSize:4, margin:0, scalable:true}); x.removeAttribute('data-qr'); });
}
const photo = o => { const u = o.photo && src().photos[o.photo] || (o.img ? `https://images.unsplash.com/photo-${o.img}?w=640&q=70&auto=format&fit=crop` : ''); return `<span class="ph" style="background:color-mix(in srgb,${catOf(o.cat).c} 26%,var(--bg))">${art(o.cat)}${u ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">` : ''}`; };
const offerCard = o => { const s = shopOf(o.shopId), d = dist(s); return `<button class="o" data-offer="${esc(o.id)}">${photo(o)}${o.qty <= 2 ? `<i>${o.qty > 1 ? 'Plus que ' + o.qty : 'Dernier'}</i>` : ''}</span><b class="t">${esc(o.title)}</b><span class="m">${esc(s.name)}${d != null ? ' · ' + km(d) : ''}${s.boost ? ' · Sponsorisé' : ''}</span><span class="pr"><b class="num">${eur(o.price)}</b><s>${eur(o.old)}</s></span><span class="m">${o.from <= hmNow() ? `À retirer avant ${esc(o.to)}` : `À retirer de ${esc(o.from)} à ${esc(o.to)}`}</span></button>`; };
const stars = n => `<span class="st" role="img" aria-label="${n} sur 5">${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))}</span>`;
const rates = id => src().reviews.filter(v => v.shopId === id && !v.hidden), avg = l => l.reduce((t, v) => t + v.stars, 0) / l.length;
const statusBox = () => pubState === 'wait' && !me() ? '<div class="empty"><p>Chargement des offres…</p></div>'
  : pubState === 'net' && !me() ? '<div class="empty"><h3>Pas de connexion</h3><p class="m">Les offres s\'afficheront dès que la connexion revient.</p></div>'
  : pubState === 'setup' && !me() ? '<div class="empty"><h3>Connecte-toi pour voir les offres</h3><p class="m">Les offres ne sont pas encore ouvertes aux visiteurs.</p><button class="b" data-login>Se connecter</button></div>' : '';
const noOffer = () => statusBox() || `<div class="empty">${art('boul')}<h3>${src().shops.length ? 'Plus rien ce soir' : 'Les premiers commerces arrivent'}</h3><p class="m">${src().shops.length ? 'Les nouveaux paniers sortent en fin de journée.' : 'Aucune offre pour l\'instant. Tu tiens un commerce ? Sois le premier du quartier.'}</p><div class="row"><a class="b" href="#/partenaire">Inscrire mon commerce</a>${DEMO ? '' : '<button class="b s" data-demo>Voir la démo du site</button>'}</div></div>`;

/* Une carte par endroit, gardée d'un affichage à l'autre */
const maps = {};
async function mapIn(key, slot, draw) {
  const el = $(slot); if (!el) return;
  try { await leaflet(); } catch (e) { el.innerHTML = '<p class="m" style="padding:16px">La carte a besoin d\'une connexion internet.</p>'; return; }
  if (!el.isConnected) return; let m = maps[key];
  if (!m) { const box = document.createElement('div'); el.replaceChildren(box); m = maps[key] = {box, map:L.map(box, {scrollWheelZoom:key === 'offres'}).setView(ui.pos || [46.6, 2.4], ui.pos ? 14 : 5), lay:L.layerGroup()}; m.lay.addTo(m.map); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(m.map); }
  else if (m.box.parentNode !== el) el.replaceChildren(m.box);
  m.map.invalidateSize(); m.lay.clearLayers(); draw(m.map, m.lay, m);
}
const pin = (t, off) => L.divIcon({className:'', iconSize:[34, 34], iconAnchor:[17, 34], html:`<div class="pin${off ? ' off' : ''}"><span>${esc(t)}</span></div>`});
async function geocode(q) {
  let r; try { r = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=fr,be,ch,lu&q=' + encodeURIComponent(q))).json(); } catch (e) { throw new Error('Recherche impossible sans connexion.'); }
  if (!r || !r[0]) throw new Error('Adresse introuvable. Ajoute la ville ou le code postal.'); return {pos:[+r[0].lat, +r[0].lon], name:String(r[0].display_name).split(',').slice(0, 2).join(',')};
}
function setPos(pos, name) { ui.pos = pos; ui.posName = name; try { localStorage.setItem('voisidrop.site.pos', JSON.stringify({pos, name})); } catch (e) {} if (maps.offres) maps.offres.fit = false; if (!DEMO) NET.seek(pos); }

/* ---------- Pages ---------- */
const PAGES = {};
/* La rue : un commerce par catégorie. La vitrine s'allume quand il y a des offres ce soir. */
const FACADES = [['boul', 250, 'M0 70L100 12 200 70z'], ['pizza', 300, ''], ['trait', 270, 'M0 62Q0 26 36 26H164Q200 26 200 62V70H0z'], ['patis', 320, 'M14 70V30L58 8 100 30 142 8 186 30V70z'], ['fruit', 240, 'M0 70L60 24H140L200 70z']];
const street = () => `<div class="street">${FACADES.map(([c, h, roof]) => {
  const n = src().offers.filter(o => o.cat === c && onSale(o)).length, K = '#1b1a17', Y = '#ffc928', y0 = 330 - h, b = y0 + 60, W = n ? '#fff3c4' : '#4a463d';
  const win = []; for (let y = b + 12; y < 160; y += 40) [22, 82, 142].forEach((x, i) => win.push(`<rect x="${x}" y="${y}" width="36" height="26" rx="2" fill="${(i + y0 + (y - b - 12) / 40) % 3 && n ? Y : '#3a372f'}"/>`));
  return `<a href="#/offres?cat=${c}" aria-label="${CATS[c].l}, ${n ? pl(n, 'offre') : 'rien'} ce soir"><svg viewBox="0 0 200 330" aria-hidden="true">
    ${roof ? `<path d="${roof}" transform="translate(0 ${y0 - 8})" fill="${K}"/>` : `<path d="M-1 ${b}V${y0 + 34}H201V${b}zM24 ${y0 + 34}V${y0 + 12}H50V${y0 + 34}z" fill="${K}"/>`}
    <rect x="-1" y="${b}" width="202" height="${331 - b}" fill="${K}"/>${win.join('')}
    <rect x="12" y="190" width="176" height="26" rx="3" fill="${Y}"/><text x="100" y="208" text-anchor="middle" font-size="16" fill="${K}">${CATS[c].l}</text>
    <rect class="shopw" x="14" y="222" width="118" height="92" fill="${W}"/><rect x="142" y="222" width="44" height="108" fill="${n ? '#ffe08a' : '#33302a'}"/><circle cx="150" cy="280" r="2.5" fill="${K}"/>
    <svg x="32" y="236" width="82" height="82" viewBox="0 0 80 80" opacity="${n ? 1 : .35}">${ART[c]}</svg>
    <path d="M8 220H192L198 242H2z" fill="${CATS[c].c}"/>${[0, 1, 2, 3].map(i => `<path d="M${31 + i * 46} 220h23l${i * 1.2 - 1} 22h-25z" fill="#fff" opacity=".85"/>`).join('')}
    <rect x="38" y="${300}" width="70" height="22" rx="11" fill="${n ? Y : '#6b665a'}"/><text x="73" y="316" text-anchor="middle" font-size="13" fill="${n ? K : '#fff'}">${n ? pl(n, 'offre') : 'Rien'}</text></svg></a>`; }).join('')}</div>`;
PAGES[''] = {t:'VoisiDrop', html:() => { const l = src().offers.filter(onSale).sort((a, b) => ui.pos ? dist(shopOf(a.shopId)) - dist(shopOf(b.shopId)) : a.to.localeCompare(b.to)); return `
  <div class="hero"><div class="wrap"><h1>Les invendus de ton quartier,<br>à prix réduit</h1><p>Le soir, les commerces d'à côté vendent ce qu'il leur reste. Tu réserves ici ou dans l'app, puis tu passes le chercher.</p>
    <form class="find" data-f="find"><input id="q" aria-label="Ta ville ou ton adresse" placeholder="Ta ville ou ton adresse" value="${esc(ui.posName)}" autocomplete="street-address"><button class="b k">Voir les offres</button></form><p class="err" id="qErr" role="alert" style="color:#8c1109;margin:8px 0 0;font-size:15px"></p></div>${street()}</div>
  <section class="wrap"><div class="row sp"><h2>À sauver ce soir</h2>${l.length ? '<a href="#/offres">Voir toutes les offres</a>' : ''}</div>${l.length ? `<div class="grid">${l.slice(0, 8).map(offerCard).join('')}</div>` : `<div style="margin-top:20px">${noOffer()}</div>`}</section>
  <section class="wrap" style="padding-top:0"><h2>Comment ça marche</h2><div class="how">${[['boul', 'Le commerce publie', 'Une photo, deux prix et une heure de retrait. Tu vois ce que tu achètes : ce n\'est pas une surprise.'], ['trait', 'Tu réserves', 'Le montant est bloqué, pas prélevé. Il n\'y a aucun frais pour toi.'], ['fruit', 'Tu passes le chercher', 'Tu montres ton QR code au comptoir. C\'est seulement là que tu es débité.']].map(x => `<div>${art(x[0])}<h3>${x[1]}</h3><p>${x[2]}</p></div>`).join('')}</div></section>
  <section class="app"><div class="wrap two"><div><h2>L'app, pour quand tu es dehors</h2><p style="margin:12px 0 18px;max-width:52ch">Ton compte est le même partout. Réserve sur l'ordinateur, et le QR code t'attend déjà sur ton téléphone, avec l'itinéraire.</p><a class="b" href="../index.html?app">Ouvrir l'app</a></div><div class="row" style="gap:20px"><div class="qr" data-qr="${APP_URL}"></div><p style="max-width:24ch">Scanne avec ton téléphone, puis ajoute l'app à ton écran d'accueil.</p></div></div></section>
  <section class="black"><div class="wrap row sp" style="gap:24px"><div><h2>Tu tiens un commerce ?</h2><p class="m" style="margin-top:8px;font-size:16px">Pas d'abonnement. Tu ne paies que si tu vends.</p></div><a class="b y" href="#/partenaire">Devenir partenaire</a></div></section>`; }, after:qrs};

const filtered = () => { const f = ui.f, n = hmNow(); return src().offers.filter(o => onSale(o) && (!f.cat || o.cat === f.cat) && (!f.tag || (o.tags || []).includes(f.tag)) && (f.max >= 15 || o.price <= f.max) && (!f.now || o.from <= n) && (!f.q.trim() || VDFIND(f.q, o.title, o.desc, shopOf(o.shopId).name, catOf(o.cat).l)))
  .sort((a, b) => f.sort === 'price' ? a.price - b.price : f.sort === 'end' ? a.to.localeCompare(b.to) : f.sort === 'off' ? a.price / a.old - b.price / b.old : (shopOf(b.shopId).boost ? 1 : 0) - (shopOf(a.shopId).boost ? 1 : 0) || (dist(shopOf(a.shopId)) ?? 0) - (dist(shopOf(b.shopId)) ?? 0)); };
const listHtml = l => `<div class="row sp"><h1 style="font-size:28px">${l.length ? pl(l.length, 'offre') + ' ce soir' : 'Offres du soir'}</h1><label style="display:flex;align-items:center;gap:8px;font-weight:400">Trier par <select id="sort" style="width:auto;min-height:40px">${[['near', ui.pos ? 'distance' : 'sélection'], ['price', 'prix'], ['off', 'réduction'], ['end', 'fin proche']].map(x => `<option value="${x[0]}" ${ui.f.sort === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label></div>${l.some(o => shopOf(o.shopId).boost) && ui.f.sort === 'near' ? '<p class="m">Les commerces avec Boost passent en premier.</p>' : ''}
  ${l.length ? `<div class="grid">${l.map(offerCard).join('')}</div>` : `<div style="margin-top:20px">${src().offers.some(onSale) ? `<div class="empty"><h3>${ui.f.q.trim() ? `Rien pour « ${esc(ui.f.q.trim())} » ce soir` : 'Rien avec ces filtres'}</h3><button class="b s" data-nofilter>${ui.f.q.trim() ? 'Voir toutes les offres' : 'Enlever les filtres'}</button></div>` : noOffer()}</div>`}`;
function drawList() { const l = filtered(); $('#list').innerHTML = listHtml(l); mapOffers(l); }
const mapOffers = l => mapIn('offres', '#omap', (map, lay, m) => {
  const by = {}; l.forEach(o => { (by[o.shopId] = by[o.shopId] || []).push(o); });
  const pts = src().shops.filter(s => s.lat != null && s.status === 'active').map(s => { const n = (by[s.id] || []).length; L.marker([s.lat, s.lng], {icon:pin(n || '', !n), title:s.name, zIndexOffset:n * 10}).addTo(lay).bindPopup(`<b>${esc(s.name)}</b><br>${n ? pl(n, 'offre') : 'Rien ce soir'}<br><a href="#/commerce/${esc(s.id)}">Voir le commerce</a>`); return [s.lat, s.lng]; });
  if (ui.pos) L.circleMarker(ui.pos, {radius:8, color:'#fff', weight:3, fillColor:'#1a6fd6', fillOpacity:1}).addTo(lay);
  if (!m.fit) { if (ui.pos) map.setView(ui.pos, 14); else if (pts.length) map.fitBounds(pts, {padding:[40, 40], maxZoom:15}); m.fit = !!(ui.pos || pts.length); }
});
PAGES.offres = {t:'Offres', html:() => { const f = ui.f, R = (n, v, l) => `<label class="ck"><input type="radio" name="${n}" value="${v}" ${f[n] === v ? 'checked' : ''}>${l}</label>`; return `<div class="wrap find3"><div class="side">
    <label>Que cherches-tu ?<input type="search" id="fq" value="${esc(f.q)}" placeholder="Pain, pizza, fruits…" autocomplete="off" enterkeyhint="search"></label>
    <form data-f="place" class="stack" style="gap:8px"><label>Autour de<input id="q" value="${esc(ui.posName)}" placeholder="Ville ou adresse" autocomplete="street-address"></label><div class="row"><button class="b sm">Chercher</button><button class="b s sm" type="button" data-geo>${IC.pin}Ma position</button></div><p class="err" id="qErr" role="alert"></p></form>
    <details class="fl" ${innerWidth > 820 ? 'open' : ''}><summary>Filtres</summary><div><div><h3>Commerce</h3>${R('cat', '', 'Tous')}${Object.entries(CATS).map(([k, c]) => R('cat', k, c.l)).join('')}</div>
    <div><h3>Régime</h3>${R('tag', '', 'Tous')}${Object.entries(TAGS).map(([k, l]) => R('tag', k, l)).join('')}</div>
    <label><span>Prix maximum : <b id="maxL">${f.max >= 15 ? 'tous' : eur(f.max)}</b></span><input type="range" id="max" min="1" max="15" value="${f.max}"></label>
    <label class="ck"><input type="checkbox" id="now" ${f.now ? 'checked' : ''}>À retirer maintenant</label></div></details></div><div id="list">${listHtml(filtered())}</div><div class="mapslot" id="omap"></div></div>`; }, after:() => mapOffers(filtered())};

const hoursRows = s => s.hours ? `<table class="hrs"><tbody>${SEM.map(d => `<tr ${new Date().getDay() === d ? 'aria-current="date"' : ''}><td>${cap(JOURS[d])}</td><td class="r">${s.hours[d] ? `${esc(s.hours[d][0])} à ${esc(s.hours[d][1])}` : 'Fermé'}</td></tr>`).join('')}</tbody></table>` : '<p class="m">Horaires non indiqués.</p>';
PAGES.commerce = {t:() => (shopOf(ui.arg) || {name:'Commerce'}).name, html:() => {
  const s = shopOf(ui.arg); if (!s) return `<section class="wrap">${statusBox() || '<div class="empty"><h3>Ce commerce n\'est pas sur VoisiDrop</h3><p class="m">Il a peut-être été retiré, ou le lien est incomplet.</p><a class="b" href="#/offres">Voir les offres</a></div>'}</section>`;
  const l = src().offers.filter(o => o.shopId === s.id && onSale(o)), v = rates(s.id), u = me(), fav = u && (u.favs || []).includes(s.id);
  return `<div class="cover" style="--cc:${catOf(s.cat).c}"><div class="wrap"><div class="art">${art(s.cat)}</div><div><h1>${esc(s.name)}</h1><p class="m" style="margin:8px 0 14px">${catOf(s.cat).l} · ${esc(s.addr)}${v.length ? ` · ${avg(v).toFixed(1).replace('.', ',')} sur 5 (${v.length} avis)` : ''}</p>
    <div class="row">${!u || u.role === 'client' ? `<button class="b k sm" data-fav="${esc(s.id)}" aria-pressed="${!!fav}">${IC.heart}${fav ? 'Dans tes favoris' : 'Ajouter aux favoris'}</button>` : ''}<button class="b k sm" data-share>${IC.share}Partager</button></div></div></div></div>
  <div class="wrap shopg"><div>${isClosed(s) ? '<p class="bar warn" style="padding:12px 16px;border-radius:10px;margin-bottom:20px">Ce commerce est fermé aujourd\'hui.</p>' : ''}<h2>Ce soir</h2>${l.length ? `<div class="grid">${l.map(offerCard).join('')}</div>` : '<p class="m" style="margin-top:8px">Rien à vendre pour le moment. Les paniers sortent souvent en fin de journée.</p>'}
    <h2 style="margin-top:44px">Avis</h2>${v.length ? v.sort((a, b) => b.at - a.at).slice(0, 30).map(x => `<div class="rv"><div class="row sp"><b>${esc(x.name || 'Client')}</b><span class="m">${dfr(ymd(new Date(x.at)), {day:'numeric', month:'long'})}</span></div>${stars(x.stars)}${x.text ? `<p>${esc(x.text)}</p>` : ''}${x.reply ? `<div class="rep"><b>Réponse du commerce</b><p>${esc(x.reply)}</p></div>` : ''}</div>`).join('') : '<p class="m" style="margin-top:8px">Pas encore d\'avis. Seuls les clients venus chercher un panier peuvent en laisser un.</p>'}</div>
  <div class="stack" style="gap:20px"><div class="mapslot" id="smap" style="height:240px"></div>${s.lat != null ? `<a class="b s" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${+s.lat},${+s.lng}">Itinéraire</a>` : ''}<div><h3>Horaires</h3>${hoursRows(s)}</div>${s.note ? `<div><h3>À savoir</h3><p>${esc(s.note)}</p></div>` : ''}</div></div>`; },
  after:() => { const s = shopOf(ui.arg); if (s && s.lat != null) mapIn('shop', '#smap', (map, lay) => { L.marker([s.lat, s.lng], {icon:pin('')}).addTo(lay); map.setView([s.lat, s.lng], 16); }); }};

const calc = () => { const c = ui.calc = ui.calc || {n:6, p:4, d:5}, com = src().settings.commission, g = c.n * c.p * c.d * 4.33; return {c, g, com, net:g * (1 - com)}; };
PAGES.partenaire = {t:'Devenir partenaire', html:() => { const x = calc(), pc = Math.round(x.com * 1000) / 10; return `<div class="hero"><div class="wrap two" style="padding-bottom:clamp(30px,4.5vw,64px)"><div><h1>Vends ce soir ce que tu jetterais demain</h1><p>Publie tes invendus en fin de journée. Les voisins réservent, paient d'avance et passent avant la fermeture.</p><button class="b k" data-signup="merchant">Inscrire mon commerce</button></div>
  <div class="calc"><h3>Ce que tu récupères par mois</h3><div class="num" id="cNet">${eur(x.net)}</div><p class="m">Estimation si tout est vendu, commission de ${pc} % déjà enlevée.</p>${[['n', 'Paniers par jour', 1, 30, x.c.n], ['p', 'Prix d\'un panier', 1, 20, eur(x.c.p)], ['d', 'Jours par semaine', 1, 7, x.c.d]].map(r => `<label><span class="row sp"><span>${r[1]}</span><b id="c-${r[0]}L">${r[4]}</b></span><input type="range" data-calc="${r[0]}" min="${r[2]}" max="${r[3]}" value="${x.c[r[0]]}"></label>`).join('')}</div></div></div>
  <section class="wrap"><h2>Ce que ça coûte</h2><div class="duo"><div><h3 class="num" style="font-size:34px">${pc} % par vente</h3><p>Aucun abonnement et aucun frais d'entrée. Pas de vente, rien à payer. Tes clients n'ont pas de frais en plus.</p></div><div><h3 class="num" style="font-size:34px">Boost, ${eur(src().settings.boostPrice)} par mois</h3><p>En option. Tes offres passent en premier dans la liste, avec la mention « Sponsorisé ». Tu l'arrêtes quand tu veux.</p></div></div></section>
  <section class="app"><div class="wrap"><h2>Le téléphone au comptoir, l'ordinateur au bureau</h2><div class="duo"><div><h3>Dans l'app</h3><p>Tu prends une photo, tu mets deux prix, c'est en ligne. Quand le client arrive, tu scannes son QR code.</p></div><div><h3>Sur ce site</h3><p>Tu prépares ta semaine, tu publies plusieurs paniers d'un coup, tu suis tes ventes et tu télécharges ton relevé.</p></div></div></div></section>
  <section class="wrap" style="max-width:900px"><h2 style="margin-bottom:10px">Questions fréquentes</h2>${[['Combien de temps ça prend ?', 'Publier un panier se fait en une photo et deux prix. Avec le planning, tes paniers habituels sortent tout seuls les jours choisis.'], ['Et si le client ne vient pas ?', 'Le panier était réservé pour lui : il est payé quand même, sauf s\'il signale un problème.'], ['Quand mon commerce est-il visible ?', 'Après vérification de ton inscription par l\'équipe VoisiDrop.'], ['Les allergènes ?', 'Tu les indiques pour chaque panier. C\'est demandé avant la publication.'], ['Quand suis-je payé ?', 'VoisiDrop est en test : le paiement est simulé et aucun argent réel ne circule pour l\'instant.']].map(q => `<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('')}<p style="margin-top:28px"><button class="b" data-signup="merchant">Inscrire mon commerce</button></p></section>`; }};

/* ---------- Mon compte ---------- */
const myRes = () => { const u = me(); return u ? D.res.filter(r => r.userId === u.id).sort((a, b) => b.created - a.created) : []; };
const shopName = id => (D.shops.find(s => s.id === id) || {name:'Commerce'}).name, paid = r => r.pay && r.pay.status === 'captured';
const STEP = {pending:'À retirer', done:'Récupéré', cancelled:'Annulé', noshow:'Non retiré'};
const ticket = r => `<div class="tk"><div class="qr" data-qr="VOISIDROP:${esc(r.code)}"></div><div class="stack" style="gap:4px"><span class="code">${esc(r.code)}</span><b>${r.qty} × ${esc(r.title)}</b><span><a href="#/commerce/${esc(r.shopId)}">${esc(shopName(r.shopId))}</a>, ${r.date === today() ? 'aujourd\'hui' : dfr(r.date)} de ${esc(r.from)} à ${esc(r.to)}</span><span class="m">${eur(r.pay.amount)} bloqués, débités au retrait</span>${r.date === today() && hmNow() < r.from ? `<span><button class="ln" data-cancel="${esc(r.id)}">Annuler la réservation</button></span>` : ''}</div></div>`;
const gate = (t, s) => `<section class="wrap">${NET.user && !me() && !DEMO ? `<div class="empty"><h3>Chargement de ton compte…</h3><p class="err" role="alert">${esc(netMsg)}</p><button class="b s" data-out>Se déconnecter</button></div>` : `<div class="empty"><h3>${t}</h3><p class="m">${s}</p><div class="row"><button class="b" data-login>Se connecter</button><button class="b s" data-signup="client">Créer un compte</button></div></div>`}</section>`;
const PUSH = {on:['Activées sur cet appareil.', 'Désactiver'], off:['Reçois tes messages même quand le site est fermé.', 'Activer les notifications'], denied:['Bloquées. Autorise VoisiDrop dans les réglages de ton navigateur.'], home:['Sur iPhone, elles marchent dans l\'app ajoutée à l\'écran d\'accueil.'], no:['Ce navigateur ne les gère pas.']};
const pushBox = () => { const x = PUSH[ui.push]; return x ? `<h2 style="margin:36px 0 8px">Notifications</h2><div class="row"><p class="m">${x[0]}</p>${x[1] ? `<button class="b s sm" data-push="${ui.push === 'on' ? '' : 1}">${x[1]}</button>` : ''}</div>` : ''; };
const pushLook = async () => { const s = DEMO ? 'none' : await NET.pushState().catch(() => 'no'); if (s !== ui.push) { ui.push = s; paint(); } };
const ACC = {res:'Réservations', eco:'Économies', fav:'Favoris', msg:'Messages', prof:'Profil'};
const accView = {
  res() {
    const l = myRes(), p = l.filter(r => r.status === 'pending'), h = l.filter(r => r.status !== 'pending'), can = r => r.status === 'done' && !r.rated && Date.now() - (r.doneAt || r.created) < 1728e5 && !D.reviews.some(v => v.resId === r.id);
    return `${p.length ? `<div class="stack" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));margin-bottom:38px">${p.map(ticket).join('')}</div>` : '<div class="empty" style="margin-bottom:38px"><h3>Rien à retirer</h3><a class="b" href="#/offres">Voir les offres du soir</a></div>'}
      <h2>Historique</h2>${h.length ? `<div class="tw"><table><thead><tr><th>Date</th><th>Panier</th><th>Commerce</th><th>Étape</th><th class="r">Montant</th><th></th></tr></thead><tbody>${h.slice(0, 200).map(r => `<tr><td>${dfr(r.date)}</td><td>${r.qty} × ${esc(r.title)}</td><td><a href="#/commerce/${esc(r.shopId)}">${esc(shopName(r.shopId))}</a></td><td><span class="tag ${r.status === 'done' ? 'ok' : r.status === 'noshow' ? 'ko' : ''}">${STEP[r.status]}</span></td><td class="r">${r.pay.status === 'refunded' ? 'Remboursé' : r.pay.status === 'released' ? '0,00 €' : eur(r.pay.amount)}</td><td class="r">${can(r) ? `<button class="ln" data-rate="${esc(r.id)}">Noter</button> ` : ''}${paid(r) ? `<button class="ln" data-receipt="${esc(r.id)}">Reçu</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="m" style="margin-top:8px">Tes paniers récupérés apparaîtront ici.</p>'}`; },
  eco() {
    const l = myRes().filter(r => r.status === 'done'), sum = (a, f) => a.reduce((t, r) => t + f(r), 0), sv = r => (r.old - r.price) * r.qty, n = sum(l, r => r.qty), ms = [...Array(6)].map((_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); return ymd(d).slice(0, 7); }), v = ms.map(m => sum(l.filter(r => r.date.startsWith(m)), sv)), mx = Math.max(...v, 1);
    return `<div class="kp"><div><span class="m">Économisé en tout</span><div class="num">${eur(sum(l, sv))}</div></div><div><span class="m">Paniers sauvés</span><div class="num">${n}</div></div><div><span class="m">Nourriture sauvée</span><div class="num">≈ ${(n * .3).toFixed(1).replace('.', ',')} kg</div></div><div><span class="m">CO₂ évité</span><div class="num">≈ ${(n * .75).toFixed(1).replace('.', ',')} kg</div></div></div>
      <h2 style="margin-bottom:14px">Économies par mois</h2><div class="hb">${ms.map((m, i) => `<span>${cap(dfr(m + '-15', {month:'long'}))}</span><i style="width:${v[i] / mx * 100}%"></i><b>${eur(v[i])}</b>`).join('')}</div><p class="m" style="margin-top:18px">Le poids et le CO₂ sont des estimations : 0,3 kg par panier et 2,5 kg de CO₂ par kilo de nourriture.</p>`; },
  fav() { const l = (me().favs || []).map(shopOf).filter(Boolean); return l.length ? `<div class="tw"><table><tbody>${l.map(s => { const n = D.offers.filter(o => o.shopId === s.id && onSale(o)).length; return `<tr><td style="width:64px"><div style="width:44px">${art(s.cat)}</div></td><td><a href="#/commerce/${esc(s.id)}"><b>${esc(s.name)}</b></a><br><span class="m">${esc(s.addr)}</span></td><td>${n ? `<span class="tag ok">${pl(n, 'offre')} ce soir</span>` : '<span class="m">Rien ce soir</span>'}</td><td class="r"><button class="ln" data-fav="${esc(s.id)}">Retirer</button></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty"><h3>Aucun favori</h3><p class="m">Ajoute un commerce depuis sa page pour le retrouver ici et dans l\'app.</p></div>'; },
  msg() { const l = me().inbox || []; return l.length ? l.map(m => `<div class="rv"><p ${m.read ? '' : 'style="font-weight:700"'}>${esc(m.txt)}</p><span class="m">${new Date(m.at).toLocaleString(VDL.loc, {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'})}</span></div>`).join('') + (l.some(m => !m.read) ? '<p style="margin-top:16px"><button class="b s sm" data-read>Tout marquer comme lu</button></p>' : '') : '<div class="empty"><h3>Aucun message</h3></div>'; },
  prof() { const u = me(); return `<form data-f="prof" class="stack" style="max-width:440px"><label>Prénom<input id="p-name" value="${esc(u.name)}" maxlength="40" required></label><label>Quartier<input id="p-quarter" value="${esc(u.quarter)}" maxlength="60"></label><p class="m">E-mail : ${esc(u.email)}</p><button class="b" style="justify-self:start">Enregistrer</button></form>${pushBox()}<h2 style="margin:36px 0 8px">Mot de passe, données, suppression</h2><p class="m" style="max-width:60ch">Ces réglages sont dans l'app, dans Profil puis Paramètres. <a href="../index.html?app">Ouvrir l'app</a></p><p style="margin-top:24px"><button class="b s red" data-out>Se déconnecter</button></p>`; }
};
PAGES.compte = {t:'Mon compte', html:() => { const u = me(); if (!u) return gate('Ton compte', 'Le même que dans l\'app : tes réservations, tes reçus et tes favoris.'); const cl = u.role === 'client' || myRes().length; if (!cl) ui.acc = ['msg', 'prof'].includes(ui.acc) ? ui.acc : 'prof'; const t = Object.entries(ACC).filter(([k]) => cl || ['msg', 'prof'].includes(k)), un = (u.inbox || []).filter(m => !m.read).length;
  return `<div class="wrap" style="padding-block:34px 60px"><h1>Bonjour ${esc(u.name)}</h1><div class="tabs">${t.map(([k, l]) => `<button data-acc="${k}" aria-pressed="${ui.acc === k}">${l}${k === 'msg' && un ? ` (${un})` : ''}</button>`).join('')}</div>${accView[ui.acc]()}</div>`; }, after:() => { qrs(); if (ui.acc === 'prof') pushLook(); }};

/* ---------- Fenêtres : offre, connexion, reçu, avis ---------- */
function offerDlg(id, n = 1) {
  const o = src().offers.find(x => x.id === id); if (!o || !shopOf(o.shopId)) return toast('Cette offre n\'est plus disponible.');
  const s = shopOf(o.shopId), live = onSale(o), u = me(); n = Math.max(1, Math.min(n, o.qty)); ui.o = {id, n};
  dlg(`${photo(o)}</span><h2 style="margin:18px 0 4px">${esc(o.title)}</h2><p><a href="#/commerce/${esc(s.id)}" data-close>${esc(s.name)}</a> · <span class="m">${esc(s.addr)}</span></p>${o.desc ? `<p style="margin-top:12px">${esc(o.desc)}</p>` : ''}
    <table class="kv" style="margin:14px 0"><tbody><tr><td class="m">Retrait aujourd'hui</td><td class="r">${esc(o.from)} à ${esc(o.to)}</td></tr><tr><td class="m">Allergènes</td><td class="r">${(o.allerg || []).map(a => esc(ALLERG[a])).join(', ') || 'Aucun des 14 déclaré par le commerce'}</td></tr>${(o.tags || []).length ? `<tr><td class="m">Régime</td><td class="r">${o.tags.map(t => esc(TAGS[t] || t)).join(', ')}</td></tr>` : ''}<tr><td class="m">Disponibles</td><td class="r">${o.qty}</td></tr></tbody></table>
    ${!live ? '<p class="err">Cette offre n\'est plus disponible.</p>' : u && u.role !== 'client' ? '<p class="m">Les réservations se font avec un compte client.</p>' : `<div class="row sp"><span class="q"><button data-n="-1" aria-label="Un de moins" ${n < 2 ? 'disabled' : ''}>−</button><b>${n}</b><button data-n="1" aria-label="Un de plus" ${n >= o.qty ? 'disabled' : ''}>+</button></span><span><b class="num" style="font-size:26px">${eur(o.price * n)}</b> <s>${eur(o.old * n)}</s></span></div><button class="b y" style="width:100%;margin-top:14px" data-book>${u ? 'Réserver' : 'Se connecter pour réserver'}</button><p class="m" style="margin-top:10px">Paiement simulé pour le moment : aucun argent réel. Annulation possible jusqu'au début du retrait.</p>`}`);
}
async function book(btn) {
  if (!me()) return authDlg('login', 'client', ui.o);
  const o = src().offers.find(x => x.id === ui.o.id), id = uid(), code = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''); if (!o) return;
  if (!await go(btn, {o:'book', id, code, from:o.from, to:o.to, method:'card', lines:[{id, offer:o.id, qty:ui.o.n}]})) { const still = src().offers.find(x => x.id === ui.o.id); return still ? offerDlg(still.id) : closeDlg(); }
  const r = D.res.find(x => x.id === id); if (!r) return closeDlg();
  dlg(`<h2 style="margin-bottom:14px">C'est réservé</h2>${ticket(r)}<p style="margin:16px 0">Le même ticket t'attend dans l'app, sur ton téléphone. Montre le QR code ou donne le code au comptoir.</p><a class="b" href="#/compte" data-close>Voir mes réservations</a>`); qrs();
}
function authDlg(want, role = 'client', next) {
  ui.auth = {want, role, next};
  if (DEMO) return dlg(`<h2>Démo du site</h2><p style="margin:10px 0 18px">Choisis un compte d'exemple. Rien n'est envoyé, tout reste dans ce navigateur.</p><div class="row"><button class="b" data-as="d-cli">Camille, cliente</button><button class="b s" data-as="d-pro">Karim, boulanger</button></div>`);
  const up = want === 'signup', pro = role === 'merchant';
  dlg(`<h2>${up ? pro ? 'Inscrire ton commerce' : 'Créer ton compte' : 'Se connecter'}</h2><p class="m" style="margin:6px 0 16px">${up ? pro ? 'D\'abord ton compte, puis le formulaire. Déjà client ? Connecte-toi, le même compte suffit.' : 'Il marchera aussi dans l\'app.' : 'Avec le même compte que dans l\'app.'}</p><form data-f="auth" class="stack">${up ? `<label>${pro ? 'Ton prénom' : 'Prénom'}<input id="a-name" autocomplete="given-name" maxlength="40" required></label>` : ''}<label>E-mail<input id="a-mail" type="email" autocomplete="email" required></label><label>Mot de passe<input id="a-pw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="${up ? 8 : 1}" required></label>${up ? '<span class="m">8 caractères au moins.</span><label class="ck" style="align-items:flex-start"><input type="checkbox" id="a-ok" required><span>J\'accepte que mes données servent à faire fonctionner VoisiDrop. <a href="../confidentialite.html" target="_blank">Lire la page confidentialité</a></span></label>' : ''}<p class="err" id="aErr" role="alert"></p><button class="b y">${up ? 'Créer mon compte' : 'Se connecter'}</button></form>
    <div class="row sp" style="margin-top:16px">${up ? '<button class="ln" data-login>J\'ai déjà un compte</button>' : '<button class="ln" data-signup="client">Créer un compte</button><a class="m" href="../index.html?app">Mot de passe oublié : dans l\'app</a>'}</div>`);
}
async function afterAuth() {
  const a = ui.auth || {}; await NET.sync(true); const u = me(); if (!u) throw new Error(netMsg || 'Ton compte ne se charge pas. Réessaie dans un instant.');
  closeDlg(); toast('Bonjour ' + u.name);
  if (a.next && u.role === 'client') return offerDlg(a.next.id, a.next.n);
  if (u.role === 'merchant' || a.role === 'merchant') location.hash = '#/pro'; paint();
}
async function authSubmit(f) {
  const a = ui.auth, btn = f.querySelector('button.y'), err = m => { const e = $('#aErr'); if (e) e.textContent = m; }; btn.disabled = true; err('');
  try {
    if (a.code) { await NET.verify(a.mail, $('#a-code').value.trim(), 'signup'); return await afterAuth(); }
    a.mail = $('#a-mail').value.trim().toLowerCase(); const pw = $('#a-pw').value;
    if (a.want === 'login') await NET.signIn(a.mail, pw);
    else if (!await NET.signUp(a.mail, pw, $('#a-name').value.trim(), a.role)) { a.code = true; return dlg('<h2>Regarde tes e-mails</h2><p style="margin:8px 0 16px">On t\'a envoyé un code pour confirmer ton adresse.</p><form data-f="auth" class="stack"><label>Code<input id="a-code" inputmode="numeric" autocomplete="one-time-code" required></label><p class="err" id="aErr" role="alert"></p><button class="b y">Confirmer</button></form>'); }
    await afterAuth();
  } catch (e) { err(e.message); } finally { if (btn.isConnected) btn.disabled = false; }
}
function receipt(id) {
  const r = D.res.find(x => x.id === id), s = D.shops.find(x => x.id === r.shopId) || {name:'Commerce', addr:''};
  dlg(`<h2>Reçu ${esc(r.code)}</h2><p class="m" style="margin:4px 0 14px">${dfr(r.date, {day:'numeric', month:'long', year:'numeric'})}</p><p><b>${esc(s.name)}</b><br>${esc(s.addr)}</p><table style="margin:14px 0"><tbody><tr><td>${r.qty} × ${esc(r.title)}</td><td class="r">${eur(r.price * r.qty)}</td></tr><tr><td><b>Total</b></td><td class="r"><b>${eur(r.pay.amount)}</b></td></tr></tbody></table><p class="m">Paiement simulé pendant la phase de test. Ce reçu n'est pas une facture.</p><p class="np" style="margin-top:16px"><button class="b s" data-print>Imprimer ou enregistrer en PDF</button></p>`);
}
function rateDlg(id) { const r = D.res.find(x => x.id === id); dlg(`<h2>Ton avis</h2><p class="m" style="margin:4px 0 14px">${esc(r.title)}, ${esc(shopName(r.shopId))}</p><form data-f="rate" data-id="${esc(id)}" class="stack"><label>Note<select id="r-s">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${'★'.repeat(n)} ${['', 'Mauvais', 'Moyen', 'Correct', 'Bon', 'Très bon'][n]}</option>`).join('')}</select></label><label>Commentaire (facultatif)<textarea id="r-t" maxlength="300"></textarea></label><button class="b y">Publier mon avis</button></form>`); }

/* ---------- Affichage ---------- */
function chrome() {
  const u = me(), pro = u && u.role === 'merchant';
  $('#nav').innerHTML = [['offres', 'Offres'], ...(pro ? [['pro', 'Mon commerce']] : u ? [['compte', 'Mes réservations']] : []), ...(pro || u && u.role === 'admin' ? [] : [[u && D.shops.some(s => s.owner === u.id) ? 'pro' : 'partenaire', 'Commerçants']])].map(([k, l]) => `<a href="#/${k}" ${ui.page === k ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  $('#acts').innerHTML = u ? `<a class="b s sm" href="#/compte">${esc(u.name)}</a>` : `<button class="b s sm" data-login>Se connecter</button><button class="b sm hide" data-signup="client">Créer un compte</button>`;
  const off = !DEMO && NET.state().offline;
  $('#bar').innerHTML = DEMO ? `<div class="bar warn"><div class="wrap row sp"><span><b>Démo.</b> Commerces, clients et ventes inventés. Rien n'est envoyé.</span>${NET.configured ? '<button class="ln" data-real>Quitter la démo</button>' : ''}</div></div>` : off ? '<div class="bar"><div class="wrap">Pas de connexion. Les derniers chiffres reçus restent affichés.</div></div>' : NET.user && !u && netMsg ? `<div class="bar warn"><div class="wrap row sp"><span>Ton compte ne se charge pas : ${esc(netMsg)}</span><button class="ln" data-out>Se déconnecter</button></div></div>` : '';
  $('#demoLink').hidden = DEMO;
}
/* Redessine sans déranger quelqu'un qui écrit */
let shown = '';
function paint(force) {
  chrome(); const p = PAGES[ui.page] || PAGES[''], a = document.activeElement;
  document.title = ui.page ? `${VDL.t(typeof p.t === 'function' ? p.t() : p.t)} - VoisiDrop` : 'VoisiDrop';
  if (!force && (ui.dirty || a && $('#main').contains(a) && a.matches('input:not([type=radio],[type=checkbox],[type=range]),textarea,select'))) { ui.late = true; return; }
  ui.late = false; if (!force && ui.page === 'offres' && $('#list')) return drawList();
  const h = p.html(); if (!force && h === shown) return; shown = h; $('#main').innerHTML = h; if (p.after) p.after();
}
function route() {
  const [path, q] = location.hash.replace(/^#\/?/, '').split('?'), [page, arg] = path.split('/'), x = new URLSearchParams(q || '');
  const was = ui.page + '/' + ui.arg; ui.page = PAGES[page] ? page : ''; ui.arg = arg ? decodeURIComponent(arg) : ''; ui.dirty = false;
  if (ui.page === 'offres' && x.has('q')) ui.f.q = x.get('q').slice(0, 60);
  if (ui.page === 'compte' && ACC[ui.arg]) ui.acc = ui.arg;
  if (ui.page === 'offres' && x.has('cat')) ui.f.cat = CATS[x.get('cat')] ? x.get('cat') : '';
  closeDlg(); paint(true); if (was !== ui.page + '/' + ui.arg) { scrollTo(0, 0); $('#main').focus({preventScroll:true}); }
}

/* ---------- Gestes ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a'), d = t && t.dataset; if (e.target === $('#dlg')) return closeDlg(); if (!d) return;
  if ('close' in d) return closeDlg();
  if (d.offer) return offerDlg(d.offer);
  if (d.n) return offerDlg(ui.o.id, ui.o.n + +d.n);
  if ('book' in d) return book(t);
  if ('login' in d) return authDlg('login', 'client', ui.auth && ui.auth.next);
  if (d.signup) { const u = me(); if (u) { location.hash = '#/pro'; return; } return authDlg('signup', d.signup, ui.auth && ui.auth.next); }
  if (d.as) { D.session = d.as; keepDemo(); const n = ui.auth && ui.auth.next; closeDlg(); if (d.as === 'd-pro') location.hash = '#/pro'; paint(true); if (n && d.as === 'd-cli') offerDlg(n.id, n.n); return; }
  if ('demo' in d) { e.preventDefault(); location.href = location.pathname + '?demo' + (ui.page ? location.hash : ''); return; }
  if ('real' in d) { if (NET.demo) return NET.mode('real'); location.href = location.pathname + location.hash; return; }
  if ('out' in d) { if (DEMO) { D.session = null; keepDemo(); } else { await NET.signOut(); D = blank(); dSig = ''; netMsg = ''; pull(); } ui.auth = null; location.hash = '#/'; paint(true); return toast('Tu es déconnecté.'); }
  if (d.fav) { const u = me(); if (!u) return authDlg('login'); const f = u.favs || [], has = f.includes(d.fav); return go(t, {o:'me', p:{favs:has ? f.filter(x => x !== d.fav) : [...f, d.fav]}}, has ? 'Retiré des favoris.' : 'Ajouté aux favoris.'); }
  if ('share' in d) { const url = location.href.split('?')[0].split('#')[0] + location.hash; if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({title:document.title, url}).catch(() => {}); try { await navigator.clipboard.writeText(url); toast('Lien copié.'); } catch (x) { dlg(`<h2>Lien à partager</h2><p style="margin-top:10px;overflow-wrap:anywhere">${esc(url)}</p>`); } return; }
  if ('push' in d) { t.disabled = true; try { await (d.push ? NET.pushOn() : NET.pushOff()); toast(d.push ? 'Notifications activées.' : 'Notifications arrêtées.'); } catch (x) { toast(x.message); } ui.push = ''; return pushLook(); }
  if (d.acc) { ui.acc = d.acc; return paint(true); }
  if (d.cancel) { if (t.dataset.sure) return go(t, {o:'cancel', id:d.cancel}, 'Réservation annulée. Rien n\'a été prélevé.'); t.dataset.sure = 1; t.textContent = 'Confirmer l\'annulation'; return; }
  if (d.receipt) return receipt(d.receipt); if (d.rate) return rateDlg(d.rate);
  if ('print' in d) return print(); if ('read' in d) return go(t, {o:'read'});
  if ('nofilter' in d) { ui.f = {q:'', cat:'', tag:'', max:15, now:false, sort:'near'}; return paint(true); }
  if ('geo' in d) { if (!navigator.geolocation) return toast('Position indisponible sur cet appareil.'); t.disabled = true; navigator.geolocation.getCurrentPosition(p => { setPos([p.coords.latitude, p.coords.longitude], 'Ma position'); paint(true); }, () => { t.disabled = false; toast('Position refusée. Écris ta ville à la place.'); }, {timeout:9000}); return; }
  if (window.proClick) proClick(d, t, e);
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, k = f.dataset.f, b = f.querySelector('button:not([type=button])');
  if (k === 'find' || k === 'place') {
    const q = $('#q').value.trim(); if (!q) { if (k === 'find') location.hash = '#/offres'; return; }
    if (q !== ui.posName || !ui.pos) { b.disabled = true; $('#qErr').textContent = ''; try { const r = await geocode(q); setPos(r.pos, r.name); } catch (x) { $('#qErr').textContent = x.message; b.disabled = false; return; } b.disabled = false; }
    if (k === 'find') location.hash = '#/offres'; else paint(true);
  } else if (k === 'auth') authSubmit(f);
  else if (k === 'prof') { document.activeElement.blur(); go(b, {o:'me', p:{name:$('#p-name').value.trim(), quarter:$('#p-quarter').value.trim()}}, 'Profil enregistré.'); }
  else if (k === 'rate') { const id = f.dataset.id; if (await go(b, {o:'review', id:uid(), p:{resId:id, stars:+$('#r-s').value, tags:[], text:$('#r-t').value.trim()}}, 'Merci, ton avis est publié.')) closeDlg(); }
  else if (window.proSubmit) proSubmit(k, f, b);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.name === 'cat' || t.name === 'tag') { ui.f[t.name] = t.value; return drawList(); }
  if (t.id === 'max') { ui.f.max = +t.value; $('#maxL').textContent = ui.f.max >= 15 ? 'tous' : eur(ui.f.max); return drawList(); }
  if (t.id === 'fq') { ui.f.q = t.value; return drawList(); }
  if (t.id === 'now') { ui.f.now = t.checked; return drawList(); }
  if (t.id === 'sort') { ui.f.sort = t.value; return drawList(); }
  if (t.dataset.calc) { const c = ui.calc; c[t.dataset.calc] = +t.value; $(`#c-${t.dataset.calc}L`).textContent = t.dataset.calc === 'p' ? eur(c.p) : c[t.dataset.calc]; $('#cNet').textContent = eur(calc().net); return; }
  if (window.proInput) proInput(t);
});
document.addEventListener('focusout', () => setTimeout(() => { if (ui.late) paint(); }, 0));

function boot() {
  if (VDL.code !== 'fr') JOURS.forEach((_, i) => { JOURS[i] = VDL.day(i); });
  VDL.start();
  $('#brand').innerHTML = LOGO + 'VoisiDrop';
  if (DEMO) { let s = null; try { s = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch (e) {} D = s && s.day === today() && s.D ? s.D : {...demoData(), session:s && s.D ? s.D.session : null}; keepDemo(); }
  addEventListener('hashchange', route); route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.vd === 'inbox') location.hash = '#/compte/msg'; });
  if (DEMO) { addEventListener('storage', e => { if (e.key === DEMO_KEY && e.newValue) { D = JSON.parse(e.newValue).D; paint(); } }); setInterval(() => paint(), 60000); return; }
  NET.start({state:() => D, applied:() => { netMsg = ''; const s = JSON.stringify([D.shops, D.offers, D.res, D.reviews, D.scheds, D.users, D.settings, Object.keys(D.photos || {}).length]); if (s !== dSig) { dSig = s; paint(); } }, refused:l => toast(l[0].msg), status:chrome, failed:e => { netMsg = e.code === 'net' ? '' : e.message; if (!me()) paint(); }, out:m => { D = blank(); dSig = ''; pull(); paint(true); if (m) toast(m); }});
  pull(); setInterval(() => { if (!document.hidden) { pull(); paint(); } }, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  /* Connecté ou déconnecté dans l'app, dans un autre onglet */
  addEventListener('storage', e => { if (e.key === 'voisidrop.auth' && e.newValue && !NET.user) location.reload(); });
}
