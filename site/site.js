/* Hopdurab, le site web : accueil, offres, page commerce, partenaire, mon compte.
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
const IC = {aim:I('M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v3M12 19v3M2 12h3M19 12h3'), bell:I('M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4'), x:I('M6 6l12 12M18 6L6 18'), heart:I('M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'), share:I('M12 3v12M7 8l5-5 5 5M5 14v6h14v-6'), pin:I('M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'), dl:I('M12 4v11M7 11l5 5 5-5M5 20h14'), plus:I('M12 5v14M5 12h14')};

/* ---------- Données ---------- */
const blank = () => ({shops:[], offers:[], res:[], reviews:[], issues:[], scheds:[], users:[], log:[], weekly:[], abos:[], losses:[], fid:[], photos:{}, settings:{commission:.2, boostPrice:4.99, maxBoost:3, proPrice:14.99, comCmd:.2}, session:null});
let D = blank(), P = blank(), pubState = DEMO ? 'ok' : 'wait', netMsg = '';
const ui = {page:'', q:{}, pos:null, posName:'', f:{}, push:'', acc:'vue', pro:{}};
const KM = [1, 2, 5, 10, 20, 50], ALL = 999, freeF = () => ({q:'', cat:'', tag:'', max:15, at:'', km:ui.km || 5, sort:'near'});
try { const p = JSON.parse(localStorage.getItem('voisidrop.site.pos')); if (p) { ui.pos = p.pos; ui.posName = p.name; ui.km = p.km; } } catch (e) {}
ui.f = freeF();
const me = () => D.users.find(u => u.id === D.session) || null, src = () => DEMO || me() ? D : P;
const shopOf = id => src().shops.find(s => s.id === id), isClosed = (s, d = today()) => s.close1 === d || !!(s.vac && d >= s.vac[0] && d <= s.vac[1]);
/* Une commande pour un autre jour se prend et s'annule jusqu'à 21 h la veille */
const before21 = d => d > ago(-1) || d === ago(-1) && hmNow() < '21:00', isCmd = o => o.kind === 'cmd';
const onSale = o => { const s = shopOf(o.shopId); return !!s && s.status === 'active' && !isClosed(s, o.date) && o.qty > 0 && (isCmd(o) ? before21(o.date) : o.date === today() && hmNow() < o.to); };
const dayName = d => d === today() ? 'aujourd\'hui' : d === ago(-1) ? 'demain' : dfr(d, {weekday:'long', day:'numeric', month:'long'});
const hav = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
const dist = s => ui.pos && s.lat != null ? hav(ui.pos, [s.lat, s.lng]) : null, km = m => m == null ? '' : m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 1e4 ? 1 : 0).replace('.', ',') + ' km';
/* « Autour de chez toi » : dès qu'on sait où tu es, on ne garde que les commerces dans le rayon choisi */
const inKm = s => !ui.pos || ui.f.km >= ALL || !!(s && s.lat != null && dist(s) <= ui.f.km * 1000);
const byDist = (a, b) => (dist(shopOf(a.shopId)) ?? 9e9) - (dist(shopOf(b.shopId)) ?? 9e9);
const tonight = () => src().offers.filter(o => !isCmd(o) && onSale(o)), orders = () => src().offers.filter(o => isCmd(o) && onSale(o) && inKm(shopOf(o.shopId)) && !hidden1(o)).sort((a, b) => a.date.localeCompare(b.date) || (ui.pos ? byDist(a, b) : 0)), around = () => tonight().filter(o => inKm(shopOf(o.shopId)) && !hidden1(o)).sort((a, b) => ui.pos ? byDist(a, b) : a.to.localeCompare(b.to));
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
    const want = [...new Set([...[...P.offers, ...P.weekly || []].map(o => o.photo), ...P.shops.flatMap(s => s.x && s.x.photos || [])].filter(x => x && !P.photos[x]))].slice(0, 60);
    for (let i = 0; i < want.length; i += 12) { const g = await NET.pub('vd_public_photos', {ids:want.slice(i, i + 12)}); if (Object.keys(g).length) { Object.assign(P.photos, g); paint(); } }
  } catch (e) { const s = e.code === 'net' ? (pubState === 'ok' ? 'ok' : 'net') : 'setup'; if (s !== pubState) { pubState = s; paint(); } }
}

/* ---------- Petits outils d'écran ---------- */
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; try { t.hidePopover(); t.showPopover(); } catch (e) {} clearTimeout(tt); tt = setTimeout(() => { try { t.hidePopover(); } catch (e) {} }, 4200); }
function dlg(html, cls) { const d = $('#dlg'); d.className = cls || ''; d.innerHTML = `<button class="x" data-close aria-label="Fermer">${IC.x}</button><div>${html}</div>`; if (!d.open) d.showModal(); d.scrollTop = 0; }
const closeDlg = () => { if ($('#dlg').open) $('#dlg').close(); };
const SRI = {'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js':'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH','https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css':'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H','https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js':'sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k'};
const lib = (js, css) => lib[js] = lib[js] || new Promise((ok, no) => { if (css) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = css; if (SRI[css]) { l.integrity = SRI[css]; l.crossOrigin = 'anonymous'; } document.head.append(l); } const s = document.createElement('script'); s.src = js; if (SRI[js]) { s.integrity = SRI[js]; s.crossOrigin = 'anonymous'; } s.onload = ok; s.onerror = () => { delete lib[js]; no(new Error('lib')); }; document.head.append(s); });
const CDN = 'https://cdn.jsdelivr.net/npm/', leaflet = () => lib(CDN + 'leaflet@1.9.4/dist/leaflet.js', CDN + 'leaflet@1.9.4/dist/leaflet.css');
async function qrs() {
  if (!$('[data-qr]')) return;
  try { await lib(CDN + 'qrcode-generator@1.4.4/qrcode.js'); } catch (e) { $$('[data-qr]').forEach(x => { x.textContent = 'QR code indisponible sans connexion.'; }); return; }
  $$('[data-qr]').forEach(x => { const q = window.qrcode(0, 'M'); q.addData(x.dataset.qr); q.make(); x.innerHTML = q.createSvgTag({cellSize:4, margin:0, scalable:true}); x.removeAttribute('data-qr'); });
}
const photo = o => { const u = o.photo && src().photos[o.photo] || (o.img ? `https://images.unsplash.com/photo-${o.img}?w=640&q=70&auto=format&fit=crop` : ''); return `<span class="ph" style="background:color-mix(in srgb,${catOf(o.cat).c} 26%,var(--bg))">${art(o.cat)}${u ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">` : ''}`; };
const pct = o => Math.round((1 - o.price / o.old) * 100), when = o => isCmd(o) ? `${cap(dayName(o.date))}, de ${esc(o.from)} à ${esc(o.to)}` : o.from <= hmNow() ? `À retirer avant ${esc(o.to)}` : `À retirer de ${esc(o.from)} à ${esc(o.to)}`;
const offerCard = o => { const s = shopOf(o.shopId), d = dist(s); return `<article class="o" data-shop="${esc(s.id)}"><a href="#/offre/${esc(o.id)}">${photo(o)}${o.qty <= 2 ? `<i>${o.qty > 1 ? 'Plus que ' + o.qty : 'Dernier'}</i>` : ''}</span><b class="t">${esc(o.title)}</b><span class="m">${esc(s.name)}${d != null ? ' · ' + km(d) : ''}${s.boost ? ' · Sponsorisé' : ''}</span></a><div class="pr"><span><b class="num">${eur(o.price)}</b>${isCmd(o) ? '' : ` <s>${eur(o.old)}</s>`}</span><button class="b s sm" data-offer="${esc(o.id)}" aria-label="${isCmd(o) ? 'Commander' : 'Réserver'} ${esc(o.title)}">${isCmd(o) ? 'Commander' : 'Réserver'}</button></div><span class="m">${when(o)}</span>${alTag(o)}</article>`; };
const stars = n => `<span class="st" role="img" aria-label="${n} sur 5">${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))}</span>`;
const rates = id => src().reviews.filter(v => v.shopId === id && !v.hidden), avg = l => l.reduce((t, v) => t + v.stars, 0) / l.length;
const statusBox = () => pubState === 'wait' && !me() ? '<div class="empty"><p>Chargement des offres…</p></div>'
  : pubState === 'net' && !me() ? '<div class="empty"><h3>Pas de connexion</h3><p class="m">Les offres s\'afficheront dès que la connexion revient.</p></div>'
  : pubState === 'setup' && !me() ? '<div class="empty"><h3>Connecte-toi pour voir les offres</h3><p class="m">Les offres ne sont pas encore ouvertes aux visiteurs.</p><button class="b" data-login>Se connecter</button></div>' : '';
const noOffer = () => statusBox() || `<div class="empty">${CAROTTE.svg('dodo')}<h3>${src().shops.length ? 'Plus rien ce soir' : 'Les premiers commerces arrivent'}</h3><p class="m">${src().shops.length ? 'Les nouveaux paniers sortent en fin de journée.' : 'Aucune offre pour l\'instant. Tu tiens un commerce ? Sois le premier du quartier.'}</p><div class="row"><a class="b" href="#/partenaire">Inscrire mon commerce</a>${DEMO ? '' : '<button class="b s" data-demo>Voir la démo du site</button>'}</div></div>`;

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
const keepPos = () => { try { localStorage.setItem('voisidrop.site.pos', JSON.stringify({pos:ui.pos, name:ui.posName, km:ui.km})); } catch (e) {} };
function setKm(k) { ui.km = ui.f.km = k; keepPos(); if (maps.offres) maps.offres.fit = false; }
function setPos(pos, name) { ui.pos = pos; ui.posName = name; keepPos(); if (maps.offres) maps.offres.fit = false; if (!DEMO) NET.seek(pos); }

/* ---------- Pages ---------- */
const PAGES = {};
/* Les sortes de commerces, en photo ou en dessin, avec ce qu'il y a ce soir */
const CPIC = {boul:'1623334044303-241021148842', pizza:'1598023696416-0193a0bcd302', trait:'1574894709920-11b28e7367e3', patis:'1711513335836-d6a138f7a340', fruit:'1635774855717-0aec182f92cc'};
const cpic = (c, w) => `<span class="ph">${art(c)}${CPIC[c] ? `<img src="https://images.unsplash.com/photo-${CPIC[c]}?w=${w}&q=70&auto=format&fit=crop" alt="" onerror="this.remove()">` : ''}</span>`;
const street = () => `<div class="street">${Object.keys(CATS).map(c => { const n = around().filter(o => o.cat === c).length;
  return `<a href="#/offres?cat=${c}" aria-label="${CATS[c].l}, ${n ? pl(n, 'offre') : 'rien'} ce soir">${cpic(c, 480)}<span class="row sp"><b>${CATS[c].l}</b><span class="m">${n ? pl(n, 'offre') : 'Rien'}</span></span></a>`; }).join('')}</div>`;
let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- Recherche : où, quoi, à quelle heure ---------- */
const hours = () => { const h = new Date().getHours(); return [...Array(6)].map((_, i) => h + 1 + i).filter(x => x < 24).map(x => [p2(x) + ':00', VDL.h12 ? `Vers ${p2(x)}:00` : `Vers ${x} h`]); };
const atOk = (o, t) => !t || (t === 'now' ? o.from <= hmNow() : o.from <= t.slice(0, 2) + ':59' && o.to > t);
const findBar = () => `<form class="fb" data-f="find" role="search"><div class="fbi"><label for="q">Où ?</label><input id="q" data-sug="where" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="sug-w" placeholder="Ta ville ou ton adresse" value="${esc(ui.posName)}" autocomplete="off"><button type="button" class="geo" data-geo aria-label="Utiliser ma position" title="Utiliser ma position">${IC.aim}</button><div class="sug" id="sug-w" role="listbox" hidden></div></div>
  <div class="fbi"><label for="fq">Quoi ?</label><input id="fq" data-sug="what" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="sug-q" placeholder="Pain, pizza, fruits…" value="${esc(ui.f.q)}" autocomplete="off" enterkeyhint="search"><div class="sug" id="sug-q" role="listbox" hidden></div></div>
  <div class="fbi"><label for="fat">À quelle heure ?</label><select id="fat">${[['', 'Peu importe'], ['now', 'Maintenant'], ...hours()].map(x => `<option value="${x[0]}" ${ui.f.at === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div><button class="b">Chercher</button></form><p class="err" id="qErr" role="alert"></p>`;
/* Suggestions : les adresses viennent du service public français (Géoplateforme), le reste des offres du soir */
let sugT, sugL = [];
const sugShut = () => $$('.sug').forEach(b => { b.hidden = true; const i = b.parentNode.querySelector('[data-sug]'); i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); });
function sugShow(inp, l) {
  const b = inp.parentNode.querySelector('.sug'); sugShut(); sugL = l; if (!l.length || document.activeElement !== inp) return;
  b.innerHTML = l.map((x, i) => `<div role="option" id="so-${i}" data-so="${i}" aria-selected="false">${x.ic || ''}<span ${x.raw ? 'data-nt' : ''}>${esc(x.t)}</span>${x.sub ? `<span class="m" data-nt>${esc(x.sub)}</span>` : ''}</div>`).join(''); b.hidden = false; inp.setAttribute('aria-expanded', 'true');
  const over = b.getBoundingClientRect().bottom + 16 - innerHeight; if (over > 0) scrollBy({top:Math.min(over, inp.getBoundingClientRect().top - 130), behavior:still ? 'auto' : 'smooth'});
}
function suggest(inp) {
  clearTimeout(sugT); const v = inp.value.trim();
  if (inp.dataset.sug === 'what') {
    const cats = Object.values(CATS).map(c => ({t:c.l})), of = [...new Set(around().map(o => o.title))].map(t => ({t, raw:1})), sh = src().shops.filter(s => s.status === 'active' && inKm(s)).map(s => ({t:s.name, sub:s.addr, raw:1}));
    return sugShow(inp, v ? [...cats, ...of, ...sh].filter(x => VDFIND(v, x.t)).slice(0, 7) : cats);
  }
  const me0 = {t:'Autour de moi', geo:1, ic:IC.aim}; if (v.length < 3 || v === ui.posName) return sugShow(inp, [me0]);
  sugT = setTimeout(async () => {
    try { const r = await (await fetch('https://data.geopf.fr/geocodage/search?limit=5&autocomplete=1&index=address&q=' + encodeURIComponent(v))).json(); if (inp.value.trim() !== v) return;
      sugShow(inp, [...(r.features || []).map(f => ({t:f.properties.label, sub:f.properties.type === 'municipality' ? f.properties.postcode : '', raw:1, pos:[f.geometry.coordinates[1], f.geometry.coordinates[0]], ic:IC.pin})), me0]); } catch (e) { sugShow(inp, [me0]); }
  }, 260);
}
function sugPick(inp, x) {
  sugShut(); if (x.geo) return locate();
  inp.value = x.t; if (x.pos) { setPos(x.pos, x.t); if (ui.page === 'offres') { inp.blur(); paint(true); } else $('#fq').focus(); }
  else { ui.f.q = x.t; if (ui.page === 'offres') drawList(); }
}
function locate(quiet) {
  if (!navigator.geolocation) return quiet || toast('Position indisponible sur cet appareil.'); if (!quiet) toast('On cherche où tu es…');
  navigator.geolocation.getCurrentPosition(p => { const n = [p.coords.latitude, p.coords.longitude]; if (quiet && ui.pos && hav(ui.pos, n) < 150) return; setPos(n, 'Ma position'); if (!quiet) toast('Voici les offres autour de toi.'); paint(!quiet); }, () => quiet || toast('Position refusée. Écris ta ville à la place.'), {timeout:9000, maximumAge:120000});
}
/* Rien dans le rayon : on dit où est l'offre la plus proche et on propose d'élargir */
const noNear = () => { const l = tonight().filter(o => dist(shopOf(o.shopId)) != null).sort(byDist); if (!ui.pos || !l.length) return noOffer(); const d = dist(shopOf(l[0].shopId)), k = KM.find(x => x * 1000 >= d) || ALL;
  return `<div class="empty">${CAROTTE.svg('dodo')}<h3>Rien à moins de ${ui.f.km} km ce soir</h3><p class="m">L'offre la plus proche est à ${km(d)}.</p><div class="row"><button class="b" data-km="${k}">${k === ALL ? 'Voir toutes les offres' : `Chercher jusqu'à ${k} km`}</button><a class="b s" href="#/compte/alertes">Créer une alerte</a></div></div>`; };
const askPos = () => ui.pos ? '' : `<div class="askp"><p><b>Où es-tu ?</b> <span>Donne ta position pour ne voir que les offres près de chez toi.</span></p><button class="b sm" data-geo>${IC.aim}Utiliser ma position</button></div>`;

PAGES[''] = {t:'Hopdurab', html:() => { const l = around(), h = [...l.filter(o => o.photo && src().photos[o.photo] || o.img), ...['fruit', 'boul', 'patis'].map(c => ({c}))].slice(0, 3); return `
  <div class="hero"><div class="wrap verger"><div><h1>Les bons produits du quartier, à prix doux</h1><p>Le soir, tes commerçants vendent ce qu'il leur reste. Tu réserves, puis tu passes le chercher.</p></div>
    <div class="trio">${h.map(o => o.c ? `<a href="#/offres?cat=${o.c}" aria-label="${CATS[o.c].l}">${cpic(o.c, 900)}</a>` : `<a href="#/offre/${esc(o.id)}" aria-label="${esc(o.title)}">${photo(o)}</span><span class="price">${eur(o.price)}</span></a>`).join('')}</div></div>
    <div class="wrap">${findBar()}</div></div>
  <section class="wrap">${askPos()}<div class="row sp"><h2>${ui.pos ? 'Ce soir, autour de toi' : 'À sauver ce soir'}</h2>${l.length ? '<a href="#/offres">Voir toutes les offres</a>' : ''}</div>${hidNote()}${l.length ? `<div class="strip">${l.slice(0, 8).map(offerCard).join('')}</div>` : `<div style="margin-top:22px">${tonight().length ? noNear() : noOffer()}</div>`}</section>
  ${orders().length ? `<section class="wrap" style="padding-top:0"><div class="row sp"><h2>À commander pour les jours qui viennent</h2><a href="#/offres?cmd=1">Tout voir</a></div><div class="strip">${orders().slice(0, 8).map(offerCard).join('')}</div></section>` : ''}
  <section class="wrap" style="padding-top:0">${street()}</section>
  <section class="app"><div class="wrap two"><div><h2>L'app, pour quand tu es dehors</h2><p style="margin:12px 0 18px;max-width:52ch">Ton compte est le même partout. Réserve sur l'ordinateur, et le QR code t'attend déjà sur ton téléphone, avec l'itinéraire.</p><a class="b" href="../index.html?app">Ouvrir l'app</a></div><div class="row" style="gap:20px"><div class="qr" data-qr="${APP_URL}"></div><p style="max-width:24ch">Scanne avec ton téléphone, puis ajoute l'app à ton écran d'accueil.</p></div></div></section>
  <section class="black"><div class="wrap row sp" style="gap:24px"><div><h2>Tu tiens un commerce ?</h2><p class="m" style="margin-top:8px;font-size:16px">Pas d'abonnement. Tu ne paies que si tu vends.</p></div><a class="b y" href="#/partenaire">Devenir partenaire</a></div></section>`; }, after:() => { qrs(); }};

const filtered = () => { const f = ui.f; return (f.cmd ? orders() : tonight()).filter(o => inKm(shopOf(o.shopId)) && !hidden1(o) && (!f.cat || o.cat === f.cat) && (!f.tag || (o.tags || []).includes(f.tag)) && (f.max >= 15 || o.price <= f.max) && (f.cmd || atOk(o, f.at)) && (!f.q.trim() || VDFIND(f.q, o.title, o.desc, shopOf(o.shopId).name, catOf(o.cat).l)))
  .sort((a, b) => f.sort === 'price' ? a.price - b.price : f.sort === 'end' ? a.to.localeCompare(b.to) : f.sort === 'off' ? a.price / a.old - b.price / b.old : (shopOf(b.shopId).boost ? 1 : 0) - (shopOf(a.shopId).boost ? 1 : 0) || (dist(shopOf(a.shopId)) ?? 0) - (dist(shopOf(b.shopId)) ?? 0)); };
const listHtml = l => { const f = ui.f, bare = !f.q.trim() && !f.cat && !f.tag && f.max >= 15 && !f.at; return `<div class="row sp"><h1>${f.cmd ? 'À commander' : l.length ? pl(l.length, 'offre') + ' ce soir' : 'Offres du soir'}</h1><label class="inl">Trier par <select id="sort">${[['near', ui.pos ? 'distance' : 'sélection'], ['price', 'prix'], ['off', 'réduction'], ['end', 'fin proche']].map(x => `<option value="${x[0]}" ${f.sort === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label></div>${ui.pos ? `<p class="m">${f.km >= ALL ? 'Partout, du plus proche au plus loin.' : `À moins de ${f.km} km de chez toi.`}</p>` : ''}${l.some(o => shopOf(o.shopId).boost) && f.sort === 'near' ? '<p class="m">Les commerces avec Boost passent en premier.</p>' : ''}${hidNote()}
  ${f.cmd ? '<p class="m">Prix normal, préparé pour toi. Tu commandes jusqu\'à 21 h la veille.</p>' : ''}${l.length ? `<div class="grid">${l.map(offerCard).join('')}</div>` : f.cmd ? '<div class="empty" style="margin-top:20px">' + CAROTTE.svg('dodo') + '<h3>Rien à commander pour le moment</h3></div>' : `<div style="margin-top:20px">${!tonight().length ? noOffer() : bare ? noNear() : `<div class="empty">${CAROTTE.svg('ok')}<h3>${f.q.trim() ? `Rien pour « ${esc(f.q.trim())} » ce soir` : 'Rien avec ces filtres'}</h3><div class="row"><button class="b s" data-nofilter>${f.q.trim() ? 'Voir toutes les offres' : 'Enlever les filtres'}</button><a class="b" href="#/compte/alertes">Créer une alerte</a></div></div>`}</div>`}${f.cmd ? weekList(src().weekly || []) : ''}`; };
function drawList() { const l = filtered(); $('#list').innerHTML = listHtml(l); mapOffers(l); fsn(); }
const mapOffers = l => mapIn('offres', '#omap', (map, lay, m) => {
  const by = {}; l.forEach(o => { (by[o.shopId] = by[o.shopId] || []).push(o); });
  const pts = src().shops.filter(s => s.lat != null && s.status === 'active' && inKm(s)).map(s => { const g = by[s.id] || [], n = g.length;
    const k = L.marker([s.lat, s.lng], {icon:n ? L.divIcon({className:'', iconSize:[0, 0], html:`<div class="pp" data-ps="${esc(s.id)}">${eur(Math.min(...g.map(o => o.price)))}</div>`}) : pin('', true), title:s.name, zIndexOffset:n * 10}).addTo(lay).bindPopup(`<b>${esc(s.name)}</b><br>${n ? pl(n, 'offre') : 'Rien ce soir'}<br><a href="#/commerce/${esc(s.id)}">Voir le commerce</a>`);
    k.on('mouseover', () => hot(s.id)).on('mouseout', () => hot('')).on('click', () => { const c = $(`#list [data-shop="${CSS.escape(s.id)}"]`); if (c && innerWidth > 1080) c.scrollIntoView({block:'center', behavior:still ? 'auto' : 'smooth'}); }); return [s.lat, s.lng]; });
  let ring; if (ui.pos) { L.circleMarker(ui.pos, {radius:8, color:'#fff', weight:3, fillColor:'#1a6fd6', fillOpacity:1}).addTo(lay); if (ui.f.km < ALL) ring = L.circle(ui.pos, {radius:ui.f.km * 1000, color:'#123a2a', weight:1.5, fillColor:'#123a2a', fillOpacity:.05, interactive:false}).addTo(lay); }
  if (!m.fit) { if (ring && !pts.length) map.fitBounds(ring.getBounds()); else if (pts.length) map.fitBounds(ui.pos ? [...pts, ui.pos] : pts, {padding:[46, 46], maxZoom:16}); m.fit = !!(ui.pos || pts.length); }
});
/* La liste et la carte se répondent : le commerce regardé s'allume des deux côtés */
let hotId = '';
function hot(id) { if (id === hotId) return; hotId = id; $$('.pp').forEach(x => { const on = x.dataset.ps === id; x.classList.toggle('hot', on); x.parentNode.style.zIndex = on ? 9999 : ''; }); $$('#list .o').forEach(x => x.classList.toggle('hot', x.dataset.shop === id)); }
['mouseover', 'focusin'].forEach(n => document.addEventListener(n, e => { if (ui.page !== 'offres' || !e.target.closest) return; const c = e.target.closest('#list .o'); if (c) hot(c.dataset.shop); else if (hotId && !e.target.closest('#omap')) hot(''); }));
/* Sur téléphone : une ligne qui résume la recherche, et les réglages dans un volet qui monte du bas */
const nFilt = () => { const f = ui.f; return [f.q.trim(), f.tag, f.max < 15, f.at, ui.pos && f.km < ALL && f.km !== 5].filter(Boolean).length; };
const pill = () => { const f = ui.f, n = nFilt(); return `<button class="fpb" popovertarget="fsh">${I('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20')}<span><b ${f.q.trim() || ui.pos ? 'data-nt' : ''}>${f.q.trim() ? esc(f.q.trim()) : ui.pos ? esc(VDL.t(ui.posName)) : 'Où ? Quoi ?'}</b><span class="m">${ui.pos ? (f.km >= ALL ? 'Partout' : `À moins de ${f.km} km`) : 'Toutes les offres'}</span></span></button><button class="fpf" popovertarget="fsh" aria-label="Filtres">${I('M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z')}${n ? `<i>${n}</i>` : ''}</button>`; };
PAGES.offres = {t:'Offres', html:() => { const f = ui.f, R = (n, v, l) => `<label><input type="radio" name="${n}" value="${v}" ${(f[n] || '') === v ? 'checked' : ''}><span>${l}</span></label>`; return `<div class="wrap ofs"><div class="fpl" id="fpl">${pill()}</div>
    <div id="fsh" popover><div class="fsg"><h2>Ta recherche</h2><button class="x" popovertarget="fsh" popovertargetaction="hide" aria-label="Fermer">${IC.x}</button></div>${findBar()}
    <div class="flr">${ui.pos ? `<label class="inl">Rayon <select id="km">${[...KM, ALL].map(k => `<option value="${k}" ${f.km === k ? 'selected' : ''}>${k === ALL ? 'Partout' : k + ' km'}</option>`).join('')}</select></label>` : ''}<label class="inl">Régime <select id="tag"><option value="">Tous</option>${Object.entries(TAGS).map(([k, l]) => `<option value="${k}" ${f.tag === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="inl"><span>Prix maximum : <b id="maxL">${f.max >= 15 ? 'tous' : eur(f.max)}</b></span><input type="range" id="max" min="1" max="15" value="${f.max}"></label></div><button class="b fsb" popovertarget="fsh" popovertargetaction="hide" id="fsn"></button></div>
    ${askPos()}<div class="flt"><div class="days" role="group" aria-label="Quand">${R('cmd', '', 'Ce soir')}${R('cmd', '1', 'À commander')}</div><div class="days" role="group" aria-label="Commerce">${R('cat', '', 'Tous')}${Object.entries(CATS).map(([k, c]) => R('cat', k, c.l)).join('')}</div></div>
    <div class="split${ui.map1 ? ' map1' : ''}"><div id="list">${listHtml(filtered())}</div><div class="mapslot" id="omap"></div></div><button class="b mpb" data-map1 aria-pressed="${!!ui.map1}">${ui.map1 ? I('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01') + 'Liste' : IC.pin + 'Carte'}</button></div>`; }, after:() => { fsn(); mapOffers(filtered()); }};
const fsn = () => { const n = filtered().length, b = $('#fsn'), p = $('#fpl'); if (b) b.textContent = n > 1 ? `Voir les ${n} offres` : n ? 'Voir l\'offre' : 'Rien avec ces filtres'; if (p) p.innerHTML = pill(); };

/* ---------- Un panier, une page ---------- */
const mins = (a, b) => { const f = t => +t.slice(0, 2) * 60 + +t.slice(3); return f(b) - f(a); }, dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${p2(m % 60)}`;
const left = o => { const n = hmNow(); return o.from > n ? `Le retrait commence dans ${dur(mins(n, o.from))}` : `Encore ${dur(mins(n, o.to))} pour passer`; };
const route1 = s => s.lat != null ? `<a class="b s" target="_blank" rel="noopener" href="${gpsUrl([s])}">Itinéraire</a>` : '';
PAGES.offre = {t:() => (src().offers.find(o => o.id === ui.arg) || {title:'Panier'}).title, html:() => {
  const o = src().offers.find(x => x.id === ui.arg), s = o && shopOf(o.shopId), oth = around().filter(x => x.id !== ui.arg);
  if (!s || !onSale(o)) return `<section class="wrap">${pubState !== 'ok' && !me() ? statusBox() : `<div class="empty">${CAROTTE.svg('dodo')}<h3>Ce panier est parti</h3><p class="m">Il a été vendu, ou son heure de retrait est passée.</p><a class="b" href="#/offres">Voir les offres</a></div>`}</section>${oth.length ? `<section class="wrap" style="padding-top:0"><h2>Encore disponible ce soir</h2><div class="strip">${oth.slice(0, 8).map(offerCard).join('')}</div></section>` : ''}`;
  const d = dist(s), v = rates(s.id), same = (isCmd(o) ? orders() : tonight()).filter(x => x.shopId === s.id && x.id !== o.id), more = [...same, ...oth.filter(x => x.shopId !== s.id)].slice(0, 8), u = me();
  return `<div class="wrap bk"><div class="bkp">${photo(o)}</span></div><div class="bki"><div class="row">${isCmd(o) ? '<span class="off">Sur commande</span>' : `<span class="off">−${pct(o)} %</span>`}${o.qty <= 2 ? `<span class="tag">${o.qty > 1 ? 'Plus que ' + o.qty : 'Dernier'}</span>` : ''}${(o.tags || []).map(t => `<span class="tag">${esc(TAGS[t] || t)}</span>`).join('')}</div>
    <h1>${esc(o.title)}</h1><p><a href="#/commerce/${esc(s.id)}">${esc(s.name)}</a>${d != null ? ` · <span>${km(d)}</span>` : ''}${v.length ? ` · <span>${avg(v).toFixed(1).replace('.', ',')} sur 5</span>` : ''}</p>
    <div class="bkb"><div class="row sp"><span><b class="num big">${eur(o.price)}</b>${isCmd(o) ? '' : ` <s>${eur(o.old)}</s>`}</span><span class="m">${pl(o.qty, 'disponible')}</span></div><p><b>${isCmd(o) ? when(o) : `Aujourd'hui de ${esc(o.from)} à ${esc(o.to)}`}</b><br><span class="m">${isCmd(o) ? 'À commander avant 21 h la veille' : left(o)}</span></p>${u && myShops().some(x => x.id === o.shopId) ? '<p class="m">Tu ne peux pas acheter dans ton propre commerce.</p>' : `${alNote(o)}<button class="b" data-offer="${esc(o.id)}">${isCmd(o) ? 'Commander' : 'Réserver'}</button>`}<button class="b s" data-share>${IC.share}Partager</button></div></div></div>
  <section class="wrap facts">${o.desc ? `<div><h3>Dans le panier</h3><p>${esc(o.desc)}</p></div>` : ''}<div><h3>À consommer</h3><p>${VDFRAIS.html(o, VDL.loc, today())}</p></div><div><h3>Allergènes</h3><p>${(o.allerg || []).map(a => esc(ALLERG[a])).join(', ') || 'Aucun des 14 déclaré par le commerce'}</p></div><div><h3>Où le chercher</h3><p data-nt>${esc(s.addr)}</p>${s.note ? `<p class="m">${esc(s.note)}</p>` : ''}<p style="margin-top:14px">${route1(s)}</p></div><div class="mapslot" id="smap"></div></section>
  ${more.length ? `<section class="wrap" style="padding-top:0"><h2>${same.length ? 'Ajoute aussi' : 'Autour d\'ici ce soir'}</h2><div class="strip">${more.map(offerCard).join('')}</div></section>` : ''}`; },
  after:() => { const o = src().offers.find(x => x.id === ui.arg), s = o && shopOf(o.shopId); if (s) mapShop(s); }};
const mapShop = s => { if (s.lat != null) mapIn('shop', '#smap', (map, lay) => { L.marker([s.lat, s.lng], {icon:pin('')}).addTo(lay); map.setView([s.lat, s.lng], 16); }); };

const hoursRows = s => s.hours ? `<table class="hrs"><tbody>${SEM.map(d => `<tr ${new Date().getDay() === d ? 'aria-current="date"' : ''}><td>${cap(JOURS[d])}</td><td class="r">${s.hours[d] ? `${esc(s.hours[d][0])} à ${esc(s.hours[d][1])}` : 'Fermé'}</td></tr>`).join('')}</tbody></table>` : '<p class="m">Horaires non indiqués.</p>';
/* Photos des paniers du commerce, les plus récentes d'abord ; sinon une photo de son métier */
const gallery = s => { const own = (s.x && s.x.photos || []).filter(p => src().photos[p]).map(p => ({id:p, title:s.name, cat:s.cat, photo:p, own:1})), seen = new Set(); return src().offers.filter(o => o.shopId === s.id).sort((a, b) => b.created - a.created).filter(o => { const k = o.photo && src().photos[o.photo] ? o.photo : o.img; return k && !seen.has(k) && seen.add(k); }).reduce((l, o) => [...l, o], own).slice(0, 5); };
/* Jours où il publie le plus souvent, seulement si on a assez de recul */
const usual = s => { const d = new Map(); [...new Set(src().offers.filter(o => o.shopId === s.id && o.date >= ago(35)).map(o => o.date))].forEach(x => { const k = new Date(x + 'T12:00').getDay(); d.set(k, (d.get(k) || 0) + 1); }); return SEM.filter(k => d.get(k) >= 2); };
PAGES.commerce = {t:() => (shopOf(ui.arg) || {name:'Commerce'}).name, html:() => {
  const s = shopOf(ui.arg); if (!s) return `<section class="wrap">${statusBox() || '<div class="empty"><h3>Ce commerce n\'est pas sur Hopdurab</h3><p class="m">Il a peut-être été retiré, ou le lien est incomplet.</p><a class="b" href="#/offres">Voir les offres</a></div>'}</section>`;
  const l = tonight().filter(o => o.shopId === s.id), v = rates(s.id), u = me(), fav = u && (u.favs || []).includes(s.id), al = u && (u.alerts || []).includes(s.id), g = gallery(s), h = s.hours && s.hours[new Date().getDay()], n = hmNow(), open = h && h[0] <= n && n < h[1] && !isClosed(s), us = usual(s), d = dist(s);
  return `<div class="wrap shop1 ph1"><div>${s.hours ? `<span class="tag ${open ? 'ok' : ''}">${open ? `Ouvert jusqu'à ${esc(h[1])}` : 'Fermé en ce moment'}</span>` : ''}<h1>${esc(s.name)}</h1><p>${catOf(s.cat).l} · <span data-nt>${esc(s.addr)}</span>${d != null ? ` · <span>${km(d)}</span>` : ''}</p>${v.length ? `<p>${stars(avg(v))} <span>${avg(v).toFixed(1).replace('.', ',')} sur 5 (${v.length} avis)</span></p>` : ''}
    ${!u || !myShops().some(x => x.id === s.id) ? `<div class="row sha"><button class="b" data-alert="${esc(s.id)}" aria-pressed="${!!al}">${IC.bell}${al ? 'Alerte activée' : 'Me prévenir'}</button><button class="b s" data-fav="${esc(s.id)}" aria-pressed="${!!fav}">${IC.heart}<span class="lb">${fav ? 'Dans tes favoris' : 'Ajouter aux favoris'}</span></button><button class="b s" data-share>${IC.share}<span class="lb">Partager</span></button></div><p class="m">${al ? 'Tu reçois un message à chaque nouveau panier.' : 'Reçois un message dès qu\'il publie un panier.'}</p>` : `<button class="b s" data-share>${IC.share}Partager</button>`}</div>
    <div class="gal n${g.length || 1}">${g.length ? g.map(o => `<button data-zoom="${esc(o.id)}" aria-label="Agrandir la photo : ${esc(o.title)}">${photo(o)}</span></button>`).join('') : cpic(s.cat, 900)}</div></div>
  <div class="wrap shopg"><div>${isClosed(s) ? '<p class="bar warn" style="padding:12px 16px;margin-bottom:20px">Ce commerce est fermé aujourd\'hui.</p>' : ''}<h2>Ce soir</h2>${l.length ? `<div class="grid">${l.map(offerCard).join('')}</div>` : '<p class="m" style="margin-top:8px">Rien à vendre pour le moment. Les paniers sortent souvent en fin de journée.</p>'}
    ${shopMore(s)}<h2 style="margin-top:44px">Avis</h2>${v.length ? v.sort((a, b) => b.at - a.at).slice(0, 30).map(x => `<div class="rv"><div class="row sp"><b>${esc(x.name || 'Client')}</b><span class="m">${dfr(ymd(new Date(x.at)), {day:'numeric', month:'long'})}</span></div>${stars(x.stars)}${x.text ? `<p>${esc(x.text)}</p>` : ''}${x.reply ? `<div class="rep"><b>Réponse du commerce</b><p>${esc(x.reply)}</p></div>` : ''}</div>`).join('') : '<p class="m" style="margin-top:8px">Pas encore d\'avis. Seuls les clients venus chercher un panier peuvent en laisser un.</p>'}</div>
  <div class="stack" style="gap:24px">${fidCard(s)}<div class="mapslot" id="smap" style="height:240px"></div>${route1(s)}${us.length ? `<div><h3>Publie souvent le</h3><div class="row" style="margin-top:8px">${us.map(k => `<span class="tag">${cap(JOURS[k])}</span>`).join('')}</div></div>` : ''}<div><h3>Horaires</h3>${hoursRows(s)}</div>${s.note ? `<div><h3>À savoir</h3><p>${esc(s.note)}</p></div>` : ''}</div></div>`; },
  after:() => { const s = shopOf(ui.arg); if (s) mapShop(s); }};

const calc = () => { const c = ui.calc = ui.calc || {n:6, p:4, d:5}, com = src().settings.commission, g = c.n * c.p * c.d * 4.33; return {c, g, com, net:g * (1 - com)}; };
/* ---------- Mon compte ---------- */
const myRes = () => { const u = me(); return u ? D.res.filter(r => r.userId === u.id).sort((a, b) => b.created - a.created) : []; };
const shopName = id => (D.shops.find(s => s.id === id) || {name:'Commerce'}).name, paid = r => r.pay && r.pay.status === 'captured';
const STEP = {pending:'À retirer', done:'Récupéré', cancelled:'Annulé', noshow:'Non retiré'};
/* Plusieurs paniers réservés ensemble : un seul ticket, un seul code */
const mates = r => r.grp ? D.res.filter(x => x.userId === r.userId && x.grp === r.grp && x.status === r.status) : [r];
const perGrp = l => l.filter((r, i) => !r.grp || l.findIndex(x => x.grp === r.grp) === i);
const ticket = r => { const g = mates(r), s = shopOf(r.shopId); return `<div class="tk"><div class="qr" data-qr="VOISIDROP:${esc(r.code)}"></div><div class="stack" style="gap:6px"><span class="code">${esc(r.code)}</span>${g.map(x => `<b>${x.qty} × ${esc(x.title)}</b>`).join('')}<span><a href="#/commerce/${esc(r.shopId)}">${esc(shopName(r.shopId))}</a>, ${r.date === today() ? 'aujourd\'hui' : dfr(r.date)} de ${esc(r.from)} à ${esc(r.to)}</span>${cdBox(r)}<span class="m">${r.abo ? 'Panier de la semaine, déjà payé' : `${eur(g.reduce((t, x) => t + x.pay.amount, 0))} bloqués, débités au retrait`}</span><div class="row tka">${s ? `<a class="b s sm" target="_blank" rel="noopener" data-going="${g.map(x => esc(x.id)).join(',')}" href="${gpsUrl([s])}">${IC.nav}J'y vais</a>` : ''}<button class="b s sm" data-ics="${esc(r.id)}">${IC.cal}Calendrier</button></div>${canCancel(r) ? `<span><button class="ln" data-cancel="${esc(r.id)}">Annuler la réservation</button></span>` : ''}${g.map(x => issueBtn(x, g.length > 1) || issueTag(x)).filter(Boolean).map(x => `<span>${x}</span>`).join('')}</div></div>`; };
const gate = (t, s) => `<section class="wrap">${NET.user && !me() && !DEMO ? `<div class="empty"><h3>Chargement de ton compte…</h3><p class="err" role="alert">${esc(netMsg)}</p><button class="b s" data-out>Se déconnecter</button></div>` : `<div class="empty">${CAROTTE.svg('ok')}<h3>${t}</h3><p class="m">${s}</p><div class="row"><button class="b" data-login>Se connecter</button><button class="b s" data-signup="client">Créer un compte</button></div></div>`}</section>`;
const PUSH = {on:['Activées sur cet appareil.', 'Désactiver'], off:['Reçois tes messages même quand le site est fermé.', 'Activer les notifications'], denied:['Bloquées. Autorise Hopdurab dans les réglages de ton navigateur.'], home:['Sur iPhone, elles marchent dans l\'app ajoutée à l\'écran d\'accueil.'], no:['Ce navigateur ne les gère pas.']};
const pushLook = async () => { const s = DEMO ? 'none' : await NET.pushState().catch(() => 'no'); if (s !== ui.push) { ui.push = s; paint(); } };
const ACC = {vue:'Aperçu', eco:'Mon impact', fav:'Favoris', alertes:'Alertes', msg:'Messages'};
const accView = {
  vue() {
    const p = perGrp(myRes().filter(r => r.status === 'pending').sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from))), e = impact(), lt = lastTimes(), u = me(), fv = tonight().filter(o => (u.favs || []).includes(o.shopId)), al = alerted();
    return `<h2 style="margin-bottom:14px">Prochain retrait</h2>${p.length ? ticket(p[0]) + (p.length > 1 ? `<div class="row" style="margin-top:14px;gap:16px">${tourBtn()}<a href="#/reservations">Voir mes ${p.length} réservations</a></div>` : '') : '<div class="empty">' + CAROTTE.svg('dodo') + '<h3>Rien à retirer</h3><a class="b" href="#/offres">Voir les offres du soir</a></div>'}
      ${fidMine()}<div class="kp" style="margin-top:22px"><div><span class="m">Économisé en tout</span><div class="num">${eur(e.eur)}</div></div><div><span class="m">Paniers sauvés</span><div class="num">${e.n}</div></div><div><span class="m">Alertes actives</span><div class="num">${(u.alerts || []).length}</div></div></div>
      ${lt.length ? `<h2>Comme la dernière fois ?</h2><div class="grid" style="margin-bottom:36px">${lt.map(offerCard).join('')}</div>` : ''}${al.length ? `<h2>Tes alertes ont trouvé</h2><div class="grid">${al.slice(0, 4).map(offerCard).join('')}</div>` : ''}${fv.length ? `<h2 style="margin-top:36px">Chez tes favoris ce soir</h2><div class="grid">${fv.slice(0, 4).map(offerCard).join('')}</div>` : ''}`; },
  alertes: () => alertsHtml(),
  fav() { const l = (me().favs || []).map(shopOf).filter(Boolean); return l.length ? `<div class="tw favt"><table><tbody>${l.map(s => { const n = tonight().filter(o => o.shopId === s.id).length; return `<tr><td style="width:64px"><div style="width:44px">${art(s.cat)}</div></td><td><a href="#/commerce/${esc(s.id)}"><b>${esc(s.name)}</b></a><br><span class="m">${esc(s.addr)}</span></td><td>${n ? `<span class="tag ok">${pl(n, 'offre')} ce soir</span>` : '<span class="m">Rien ce soir</span>'}</td><td class="r"><button class="ln" data-fav="${esc(s.id)}">Retirer</button></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">' + CAROTTE.svg('ok') + '<h3>Aucun favori</h3><p class="m">Ajoute un commerce depuis sa page pour le retrouver ici et dans l\'app.</p></div>'; },
  msg() { const l = me().inbox || []; return l.length ? l.map(m => `<div class="rv"><p ${m.read ? '' : 'style="font-weight:700"'}>${esc(m.txt)}</p>${/^Il te reste quelque chose/.test(m.txt) ? '<a class="b sm" href="#/pro" style="margin:4px 0 6px">Publier</a><br>' : ''}<span class="m">${new Date(m.at).toLocaleString(VDL.loc, {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'})}</span></div>`).join('') + (l.some(m => !m.read) ? '<p style="margin-top:16px"><button class="b s sm" data-read>Tout marquer comme lu</button></p>' : '') : '<div class="empty">' + CAROTTE.svg('dodo') + '<h3>Aucun message</h3></div>'; }
};
PAGES.compte = {t:'Mon compte', html:() => { const u = me(); if (!u) return gate('Ton compte', 'Le même que dans l\'app : tes réservations, tes reçus et tes favoris.'); const cl = true; const t = Object.entries(ACC).filter(([k]) => cl || k === 'msg'), un = (u.inbox || []).filter(m => !m.read).length;
  return `<div class="wrap" style="padding-block:28px 60px"><div class="cth">${avatar(u, 1)}<h1>Bonjour ${esc(u.name)}</h1></div><nav class="tabs" aria-label="Mon compte">${t.map(([k, l]) => `<a href="#/compte${k === 'vue' ? '' : '/' + k}" ${ui.acc === k ? 'aria-current="page"' : ''}>${l}${k === 'msg' && un ? ` (${un})` : ''}</a>`).join('')}<a href="#/parametres">Paramètres</a></nav>${accView[ui.acc]()}</div>`; }, after:qrs};

/* ---------- Fenêtres : offre, connexion, reçu, avis ---------- */
/* Ce qu'on peut ajouter du même commerce : il faut un moment commun d'au moins 15 minutes pour tout retirer */
const lap = (a, b) => ({from:a.from > b.from ? a.from : b.from, to:a.to < b.to ? a.to : b.to}), lapOk = (w, d) => mins(w.from > hmNow() || d > today() ? w.from : hmNow(), w.to) >= 15;
function cart() { const {id, n, more} = ui.o, all = src().offers, L = [{o:all.find(x => x.id === id), n}, ...Object.entries(more).map(([k, q]) => ({o:all.find(x => x.id === k), n:q}))].filter(x => x.o); return {L, w:L.reduce((w, x) => lap(w, x.o), {from:'00:00', to:'23:59'})}; }
/* Déjà une réservation ce soir dans ce commerce, à la même heure : le panier la rejoint, avec un seul paiement et un seul code. Même règle que la base. */
const joinable = (res, uid, os) => os.length ? res.filter(r => r.userId === uid && r.shopId === os[0].shopId && r.date === os[0].date && (r.kind || 'soir') === (os[0].kind || 'soir') && !r.abo && r.status === 'pending' && r.pay.status === 'authorized' && (r.date > today() || r.to > hmNow()) && os.every(o => o.from <= r.from && o.to >= r.to)).sort((a, b) => a.created - b.created)[0] : null;
/* Juste avant le total : un deuxième panier du même commerce, en un geste */
const plusPick = oth => oth.filter(y => !bad(y).length).sort((a, b) => pct(b) - pct(a))[0];
const plusOne = (o, x) => x || o.qty > 1 ? `<div class="plus1">${photo(x || o)}</span><div><b>Ajoute un 2e panier ?</b><span class="m">${x ? `<span>${esc(x.title)}</span>` : 'Le même, à partager'}</span></div><button class="b sm" ${x ? `data-more="${esc(x.id)}:1"` : 'data-n="1"'}>+ ${eur((x || o).price)}</button></div>` : '';
function offerDlg(id, n = 1, more = {}) {
  const o = src().offers.find(x => x.id === id); if (!o || !shopOf(o.shopId)) return toast('Cette offre n\'est plus disponible.');
  const s = shopOf(o.shopId), live = onSale(o), u = me(); n = Math.max(1, Math.min(n, o.qty)); const was = ui.o && ui.o.id === id && $('#dlg').open ? $('#dlg').scrollTop : 0;
  Object.keys(more).forEach(k => { const x = src().offers.find(y => y.id === k); if (!x || !onSale(x)) delete more[k]; else more[k] = Math.min(more[k], x.qty); }); ui.o = {id, n, more};
  const {L, w:w0} = cart(), jn = live && u ? joinable(D.res, u.id, L.map(x => x.o)) : null, w = jn || w0, sum = f => L.reduce((t, x) => t + f(x.o) * x.n, 0), oth = live ? (isCmd(o) ? orders() : tonight()).filter(x => x.shopId === s.id && x.id !== id && x.date === o.date && (more[x.id] || lapOk(lap(w0, x), x.date))) : [];
  const one = live && !Object.keys(more).length && n === 1, px = one && plusPick(oth), lst = oth.filter(x => x !== px);
  dlg(`<h2>Ta réservation</h2><div class="rcp">${photo(o)}</span><div><b>${esc(o.title)}</b><br><a href="#/commerce/${esc(s.id)}" data-close>${esc(s.name)}</a><br><span class="m" data-nt>${esc(s.addr)}</span></div></div>
    <table class="kv"><tbody><tr><td class="m">${isCmd(o) ? `Retrait ${esc(dayName(o.date))}` : 'Retrait aujourd\'hui'}</td><td class="r">${esc(w.from)} à ${esc(w.to)}</td></tr><tr><td class="m">À consommer</td><td class="r">${VDFRAIS.html(o, VDL.loc, today())}</td></tr><tr><td class="m">Allergènes</td><td class="r">${(o.allerg || []).map(a => esc(ALLERG[a])).join(', ') || 'Aucun des 14 déclaré par le commerce'}</td></tr>
    ${live ? `<tr><td class="m">Quantité</td><td class="r"><span class="q"><button data-n="-1" aria-label="Un de moins" ${n < 2 ? 'disabled' : ''}>−</button><b>${n}</b><button data-n="1" aria-label="Un de plus" ${n >= o.qty ? 'disabled' : ''}>+</button></span></td></tr>` : ''}</tbody></table>${alNote(o)}
    ${lst.length ? `<h3 style="margin:20px 0 4px">Ajouter du même commerce</h3><div class="adl">${lst.map(x => `<div>${photo(x)}</span><div><b>${esc(x.title)}</b><span class="m"><span>${eur(x.price)}</span> · <span>${esc(x.from)} à ${esc(x.to)}</span></span>${alTag(x)}</div><span class="q">${more[x.id] ? `<button data-more="${esc(x.id)}:-1" aria-label="Un de moins">−</button><b>${more[x.id]}</b>` : ''}<button data-more="${esc(x.id)}:1" aria-label="Un de plus" ${(more[x.id] || 0) >= x.qty ? 'disabled' : ''}>+</button></span></div>`).join('')}</div>` : ''}
    ${one ? plusOne(o, px) : ''}
    ${live ? `<table class="kv"><tbody>${isCmd(o) ? '' : `<tr><td class="m">Prix normal</td><td class="r"><s>${eur(sum(x => x.old))}</s></td></tr><tr><td class="m">Tu économises</td><td class="r">${eur(sum(x => x.old - x.price))}</td></tr>`}<tr><td><b>Total</b></td><td class="r"><b class="num big">${eur(sum(x => x.price))}</b></td></tr></tbody></table>${jn ? '<p class="m" style="margin-bottom:12px">Ce panier rejoint ta réservation : un seul paiement et le même QR code.</p>' : L.length > 1 ? '<p class="m" style="margin-bottom:12px">Un seul paiement et un seul QR code pour tout.</p>' : ''}` : ''}
    ${!live ? '<p class="err">Cette offre n\'est plus disponible.</p>' : u && myShops().some(x => x.id === o.shopId) ? '<p class="m">Tu ne peux pas acheter dans ton propre commerce.</p>' : `<button class="b" style="width:100%" data-book>${!u ? 'Se connecter pour réserver' : isCmd(o) ? 'Confirmer la commande' : 'Confirmer la réservation'}</button><p class="m">Paiement simulé pour le moment : aucun argent réel. ${isCmd(o) ? 'Annulation possible jusqu\'à 21 h la veille.' : 'Annulation possible jusqu\'au début du retrait.'}</p>`}`, 'side'); $('#dlg').scrollTop = was;
}
async function book(btn) {
  if (!me()) return authDlg('login', 'client', ui.o);
  const o = src().offers.find(x => x.id === ui.o.id), id = uid(), code = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''); if (!o) return; const {L, w} = cart();
  if (!await go(btn, {o:'book', id, ...(L.length > 1 ? {grp:id} : {}), code, from:w.from, to:w.to, method:'card', lines:L.map((x, i) => ({id:i ? uid() : id, offer:x.o.id, qty:x.n}))})) { const still = src().offers.find(x => x.id === ui.o.id); return still ? offerDlg(still.id, ui.o.n, ui.o.more) : closeDlg(); }
  const r = D.res.find(x => x.id === id); if (!r) return closeDlg();
  CAROTTE.vibre(); dlg(`<h2 class="okh">${isCmd(o) ? 'C\'est commandé !' : 'C\'est réservé !'}</h2>${CAROTTE.ticket(ticket(r))}<p style="margin:4px 0 0">Le même ticket t'attend dans l'app, sur ton téléphone. Montre le QR code ou donne le code au comptoir.</p><a class="b" href="#/reservations" data-close>Voir mes réservations</a>`, 'side'); qrs();
}
/* Connexion, inscription, mot de passe oublié : une seule fenêtre, et chaque case affiche sa propre erreur */
const fld = (id, l, at, hint) => { const pw = at.includes('type="password"'); return `<div class="fld"><label for="${id}">${l}</label><div class="inw"><input id="${id}" ${at} aria-describedby="${id}-e${hint ? ` ${id}-h` : ''}">${pw ? `<button type="button" class="eye" data-eye="${id}" aria-pressed="false" aria-label="Voir le mot de passe">Voir</button>` : ''}</div>${hint ? `<span class="m" id="${id}-h">${hint}</span>` : ''}<p class="err" id="${id}-e" role="alert"></p></div>`; };
function authDlg(want, role = 'client', next) {
  ui.auth = {want, role, next, step:want, mail:(ui.auth || {}).mail || ''};
  if (DEMO) return dlg(`<h2>Démo du site</h2><p style="margin:10px 0 18px">Choisis un compte d'exemple. Rien n'est envoyé, tout reste dans ce navigateur.</p><div class="row"><button class="b" data-as="d-cli">Camille, cliente</button><button class="b s" data-as="d-pro">Karim, boulanger</button><button class="b s" data-as="d-emp">Sofia, son employée</button></div>`);
  authForm();
}
const GG = '<svg width="20" height="20" style="margin-right:10px" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.7 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.1 7.1l3.6 2.8C6.6 7.4 9.1 5.4 12 5.4z"/></svg>';
const ggBtn = () => NET.gOn ? `<button type="button" class="b s" data-google style="width:100%;margin-top:14px">${GG}Continuer avec Google</button><p class="m" style="font-size:14px;margin-top:8px"><span>Avec Google, tu acceptes que tes données servent à faire fonctionner Hopdurab.</span> <a href="../confidentialite.html" target="_blank">Lire la page confidentialité</a> · <a href="../conditions.html" target="_blank">Conditions d'utilisation</a></p>` : '';
function authForm(note) {
  const a = ui.auth, pro = a.role === 'merchant', mail = fld('a-mail', 'E-mail', `type="email" autocomplete="email" inputmode="email" value="${esc(a.mail)}"`), npw = l => fld('a-pw', l, 'type="password" autocomplete="new-password"', '8 caractères au moins.');
  const V = {
    login: () => ['Se connecter', 'Avec le même compte que dans l\'app.', mail + fld('a-pw', 'Mot de passe', 'type="password" autocomplete="current-password"') + '<button type="button" class="ln" data-forgot style="justify-self:start">Mot de passe oublié ?</button>', 'Se connecter', `<button class="ln" data-signup="${pro ? 'merchant' : 'client'}">Créer un compte</button>`],
    signup: () => [pro ? 'Inscrire ton commerce' : 'Créer ton compte', pro ? 'D\'abord ton compte, puis le formulaire. Déjà client ? Connecte-toi, le même compte suffit.' : 'Il marchera aussi dans l\'app.', fld('a-name', pro ? 'Ton prénom' : 'Prénom', 'autocomplete="given-name" maxlength="40"') + mail + npw('Mot de passe') + `<div class="fld"><label class="ck" style="align-items:flex-start"><input type="checkbox" id="a-ok" aria-describedby="a-ok-e"><span>J'accepte que mes données servent à faire fonctionner Hopdurab.</span></label><p class="err" id="a-ok-e" role="alert"></p><a href="../confidentialite.html" target="_blank" style="font-size:14px">Lire la page confidentialité</a></div>`, 'Créer mon compte', '<button class="ln" data-login>J\'ai déjà un compte</button>'],
    forgot: () => ['Mot de passe oublié', 'On t\'envoie un code pour en choisir un nouveau.', mail, 'Recevoir un code', '<button class="ln" data-login>Retour à la connexion</button>'],
    code: () => ['Regarde tes e-mails', a.kind === 'recovery' ? 'Si un compte existe avec cette adresse, un code vient de partir.' : 'On t\'a envoyé un code pour confirmer ton adresse.', `<p data-nt><b>${esc(a.mail)}</b></p>` + fld('a-code', 'Code', 'inputmode="numeric" autocomplete="one-time-code" maxlength="12"', 'Rien reçu ? Regarde aussi dans les indésirables.'), 'Confirmer', '<button class="ln" data-resend>Renvoyer le code</button><button class="ln" data-mail>Changer d\'e-mail</button>'],
    newpw: () => ['Choisis un nouveau mot de passe', 'Il servira sur le site et dans l\'app.', npw('Nouveau mot de passe'), 'Enregistrer', '']
  }[a.step]();
  dlg(`<h2>${V[0]}</h2><p class="m" style="margin:6px 0 18px">${V[1]}</p><form data-f="auth" class="stack" style="gap:16px" novalidate>${V[2]}<p class="err" id="aErr" role="alert">${esc(note || '')}</p><button class="b" data-go>${V[3]}</button></form>${a.step === 'login' || a.step === 'signup' ? `<div id="ggz">${ggBtn()}</div>` : ''}${V[4] ? `<div class="row sp" style="margin-top:16px">${V[4]}</div>` : ''}`);
  const i = [...document.querySelectorAll('#dlg input:not([type=checkbox])')].find(x => !x.value); if (i) i.focus(); if (a.step === 'code') codeWait();
}
/* Un nouveau code au plus toutes les 60 secondes */
function codeWait() { const b = $('[data-resend]'), n = Math.ceil(((ui.auth || {}).again - Date.now()) / 1000); if (!b) return; b.disabled = n > 0; b.textContent = n > 0 ? `Renvoyer le code dans ${n} s` : 'Renvoyer le code'; if (n > 0) setTimeout(codeWait, 1000); }
const authBad = (id, m) => { const e = $(`#${id}-e`), i = $('#' + id); if (!e) return ($('#aErr') || {}).textContent = m; e.textContent = m; i.setAttribute('aria-invalid', 'true'); };
const authOkay = t => { const e = $(`#${t.id}-e`); if (e) e.textContent = ''; t.removeAttribute('aria-invalid'); const g = $('#aErr'); if (g) g.textContent = ''; };
const toCode = (kind, note, wait = 60000) => { Object.assign(ui.auth, {step:'code', kind, again:Date.now() + wait}); authForm(note); };
function authClick(d, t) {
  const a = ui.auth;
  if (d.eye) { const i = $('#' + d.eye), on = i.type === 'password'; i.type = on ? 'text' : 'password'; t.textContent = on ? 'Cacher' : 'Voir'; t.setAttribute('aria-pressed', on); t.setAttribute('aria-label', on ? 'Cacher le mot de passe' : 'Voir le mot de passe'); i.focus(); return true; }
  if (!a) return false;
  if ('google' in d) { t.disabled = true; NET.google(a.role, a.next ? '#/offre/' + encodeURIComponent(a.next.id) : a.role === 'merchant' ? '#/pro' : location.hash); return true; }
  if ('forgot' in d) { a.mail = $('#a-mail').value.trim(); a.step = 'forgot'; authForm(); return true; }
  if ('mail' in d) { a.step = a.kind === 'recovery' ? 'forgot' : a.want; authForm(); return true; }
  if ('resend' in d) { t.disabled = true; (a.kind === 'recovery' ? NET.recover(a.mail) : NET.resend(a.mail)).then(() => { a.again = Date.now() + 60000; toast('Nouveau code envoyé.'); }, e => { const g = $('#aErr'); if (g) g.textContent = e.message; }).finally(codeWait); return true; }
  return false;
}
async function afterAuth() {
  const a = ui.auth || {}; await NET.sync(true); const u = me(); if (!u) throw new Error(netMsg || 'Ton compte ne se charge pas. Réessaie dans un instant.');
  closeDlg(); toast('Bonjour ' + u.name);
  if (a.next && !myShops().some(x => x.id === (src().offers.find(o => o.id === a.next.id) || {}).shopId)) return offerDlg(a.next.id, a.next.n, a.next.more);
  if (a.role === 'merchant' || u.role === 'merchant' && !myShops().length) location.hash = '#/pro'; paint();
}
async function authSubmit(f) {
  const a = ui.auth, btn = f.querySelector('[data-go]'), v = id => ($('#' + id) || {value:''}).value, bad = [], no = (id, m) => { bad.push(id); authBad(id, m); };
  f.querySelectorAll('input').forEach(authOkay);
  if ($('#a-name') && !v('a-name').trim()) no('a-name', 'Écris ton prénom.');
  if ($('#a-mail')) { a.mail = v('a-mail').trim().toLowerCase(); if (!a.mail) no('a-mail', 'Écris ton e-mail.'); else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.mail)) no('a-mail', 'Cette adresse n\'est pas complète. Exemple : nom@mail.fr'); }
  const pw = v('a-pw'), code = v('a-code').replace(/\s/g, '');
  if ($('#a-pw') && (a.step === 'login' ? !pw : pw.length < 8)) no('a-pw', a.step === 'login' ? 'Écris ton mot de passe.' : 'Il faut au moins 8 caractères.');
  if ($('#a-ok') && !$('#a-ok').checked) no('a-ok', 'Coche cette case pour créer ton compte.');
  if ($('#a-code') && !code) no('a-code', 'Écris le code reçu par e-mail.');
  if (bad.length) return $('#' + bad[0]).focus();
  btn.disabled = true;
  try {
    if (a.step === 'login') await NET.signIn(a.mail, pw);
    else if (a.step === 'signup') { if (!await NET.signUp(a.mail, pw, v('a-name').trim(), a.role)) return toCode('signup'); }
    else if (a.step === 'forgot') { await NET.recover(a.mail); return toCode('recovery'); }
    else if (a.step === 'code') { await NET.verify(a.mail, code, a.kind); if (a.kind === 'recovery') { a.step = 'newpw'; return authForm(); } }
    else { await NET.setPw(pw); await afterAuth(); return toast('Mot de passe modifié.'); }
    await afterAuth();
  } catch (e) {
    if (e.code === 'email_not_confirmed') return toCode('signup', e.message, 0);
    const id = {invalid_credentials:'a-pw', weak_password:'a-pw', same_password:'a-pw', user_already_exists:'a-mail', email_exists:'a-mail', email_address_invalid:'a-mail', otp_expired:'a-code'}[e.code];
    if (id && $('#' + id)) { authBad(id, e.message); $('#' + id).focus(); } else if ($('#aErr')) $('#aErr').textContent = e.message;
  } finally { if (btn.isConnected) btn.disabled = false; }
}
function receipt(id) {
  const r = D.res.find(x => x.id === id), s = D.shops.find(x => x.id === r.shopId) || {name:'Commerce', addr:''};
  dlg(`<h2>Reçu ${esc(r.code)}</h2><p class="m" style="margin:4px 0 14px">${dfr(r.date, {day:'numeric', month:'long', year:'numeric'})}</p><p><b>${esc(s.name)}</b><br>${esc(s.addr)}</p><table style="margin:14px 0"><tbody><tr><td>${r.qty} × ${esc(r.title)}</td><td class="r">${eur(r.price * r.qty)}</td></tr><tr><td><b>Total</b></td><td class="r"><b>${eur(r.pay.amount)}</b></td></tr></tbody></table><p class="m">Paiement simulé pendant la phase de test. Ce reçu n'est pas une facture.</p><p class="np" style="margin-top:16px"><button class="b" data-pdf="${esc(r.id)}">${IC.dl}Télécharger en PDF</button></p>`);
}
function rateDlg(id) { const r = D.res.find(x => x.id === id); dlg(`<h2>Ton avis</h2><p class="m" style="margin:4px 0 14px">${esc(r.title)}, ${esc(shopName(r.shopId))}</p><form data-f="rate" data-id="${esc(id)}" class="stack"><label>Note<select id="r-s">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${'★'.repeat(n)} ${['', 'Mauvais', 'Moyen', 'Correct', 'Bon', 'Très bon'][n]}</option>`).join('')}</select></label><label>Commentaire (facultatif)<textarea id="r-t" maxlength="300"></textarea></label><button class="b y">Publier mon avis</button></form>`); }

/* ---------- Affichage ---------- */
let acts = '', tabs1 = '';
function chrome() {
  const u = me(), pro = u && u.role === 'merchant';
  $('#nav').innerHTML = [['offres', 'Offres'], ...(u ? [['reservations', 'Mes réservations']] : []), ...(pro ? [['pro', 'Mon commerce']] : u && u.role === 'admin' ? [['../admin.html', 'Administration']] : [[u && D.shops.some(s => s.owner === u.id) ? 'pro' : 'partenaire', 'Commerçants']]), ['aide', 'Aide']].map(([k, l]) => `<a href="${k[0] === '.' ? k : '#/' + k}" ${ui.page === k ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  const ac = u ? menuBtn(u) : `<button class="b s sm" data-login>Se connecter</button><button class="b sm hide" data-signup="client">Créer un compte</button>`; if (ac !== acts) { acts = ac; $('#acts').innerHTML = ac; }
  $('#adm').hidden = !(u && u.role === 'admin');
  const nw = u ? (u.inbox || []).filter(m => !m.read).length : 0, inPro = ui.page === 'pro', sec = ui.pro.sec;
  const T = pro && inPro ? [[inPro && cur() ? 'jour' : '#/pro', 'home', 'Commerce', inPro && sec !== 'publier'], ...(cur() ? [['publier', 'plus', 'Publier', inPro && sec === 'publier']] : []), ['#/offres', 'food', 'Offres', ui.page === 'offres'], ['#/compte/msg', 'mail', 'Messages', ui.page === 'compte', nw]]
    : u ? [['#/offres', 'food', 'Offres', ['offres', 'offre', 'commerce'].includes(ui.page)], ['#/reservations', 'tick', 'Réservations', ui.page === 'reservations', perGrp(myRes().filter(r => r.status === 'pending')).length], pro ? ['#/pro', 'home', 'Commerce', false] : u.role === 'admin' ? ['../admin.html', 'lock', 'Admin', false] : ['#/compte/eco', 'leaf', 'Mon impact', ui.page === 'compte' && ui.acc === 'eco'], ['#/compte', 'user', 'Compte', ui.page === 'compte' && (pro || ui.acc !== 'eco') || ui.page === 'parametres', nw]]
    : [['#/', 'home', 'Accueil', !ui.page], ['#/offres', 'food', 'Offres', ['offres', 'offre', 'commerce'].includes(ui.page)], ['#/partenaire', 'work', 'Commerçants', ui.page === 'partenaire'], ['in', 'user', 'Connexion', false]];
  const tb = T.map(([h, i, l, on, n]) => { const x = `${IC[i]}<span>${l}</span>${n ? `<b data-nt>${n}</b>` : ''}`; return /^[#.]/.test(h) ? `<a href="${h}" ${on ? 'aria-current="page"' : ''}>${x}</a>` : `<button ${h === 'in' ? 'data-login' : `data-sec="${h}"`} ${on ? 'aria-current="page"' : ''}>${x}</button>`; }).join(''); if (tb !== tabs1) { tabs1 = tb; $('#tabs').innerHTML = tb; }
  const off = !DEMO && NET.state().offline;
  $('#bar').innerHTML = DEMO ? `<div class="bar warn"><div class="wrap row sp"><span><b>Démo.</b> Commerces, clients et ventes inventés. Rien n'est envoyé.</span>${NET.configured ? '<button class="ln" data-real>Quitter la démo</button>' : ''}</div></div>` : off ? '<div class="bar"><div class="wrap">Pas de connexion. Les derniers chiffres reçus restent affichés.</div></div>' : NET.user && !u && netMsg ? `<div class="bar warn"><div class="wrap row sp"><span>Ton compte ne se charge pas : ${esc(netMsg)}</span><button class="ln" data-out>Se déconnecter</button></div></div>` : '';
  $('#demoLink').hidden = DEMO;
}
/* Redessine sans déranger quelqu'un qui écrit */
let shown = '';
function paint(force) {
  chrome(); $('#cities').hidden = DEMO || !src().shops.length; const p = PAGES[ui.page] || PAGES[''], a = document.activeElement;
  document.title = ui.page ? `${VDL.t(typeof p.t === 'function' ? p.t() : p.t)} - Hopdurab` : 'Hopdurab';
  if (!force && (ui.dirty || a && $('#main').contains(a) && a.matches('input:not([type=radio],[type=checkbox],[type=range]),textarea,select'))) { ui.late = true; return; }
  ui.late = false; if (!force && ui.page === 'offres' && $('#list')) return drawList();
  const h = p.html(); if (!force && h === shown) return; shown = h; $('#main').innerHTML = h; if (p.after) p.after();
}
function route() {
  const [path, q] = location.hash.replace(/^#\/?/, '').split('?'), [page, arg] = path.split('/'), x = new URLSearchParams(q || '');
  const was = ui.page + '/' + ui.arg; ui.page = PAGES[page] ? page : ''; ui.arg = arg ? decodeURIComponent(arg) : ''; ui.dirty = false;
  if (ui.page === 'offres' && x.has('q')) ui.f.q = x.get('q').slice(0, 60);
  /* Anciennes adresses : réservations, profil et réglages ont maintenant leur page */
  if (ui.page === 'compte' && {res:1, prof:1, set:1}[ui.arg]) return location.replace({res:'#/reservations', prof:'#/parametres', set:'#/parametres/affichage'}[ui.arg]);
  if (ui.page === 'reglages' && me()) return location.replace('#/parametres/affichage');
  if (ui.page === 'compte') ui.acc = ACC[ui.arg] ? ui.arg : 'vue';
  if (ui.page === 'offres' && x.has('cmd')) ui.f.cmd = '1';
  if (ui.page === 'offres' && x.has('cat')) ui.f.cat = CATS[x.get('cat')] ? x.get('cat') : '';
  closeDlg(); const same = was === ui.page + '/' + ui.arg, draw = () => { paint(true); if (!same) { scrollTo(0, 0); $('#main').focus({preventScroll:true}); } };
  /* Passage fluide d'une page à l'autre, si le navigateur sait faire et si la personne accepte les animations */
  if (same || !ui.ready || still || document.hidden || !document.startViewTransition) { ui.ready = true; return draw(); }
  const vt = document.startViewTransition(draw); [vt.ready, vt.finished].forEach(p => p.catch(() => {}));
}

/* ---------- Gestes ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a'), d = t && t.dataset; if (e.target === $('#dlg')) return closeDlg(); if (!d) return;
  if ('close' in d) return closeDlg();
  if (d.offer) return offerDlg(d.offer);
  if (d.km) { setKm(+d.km); return paint(true); }
  if (d.zoom) { const o = src().offers.find(x => x.id === d.zoom) || src().photos[d.zoom] && {title:document.title.replace(' - Hopdurab', ''), photo:d.zoom}; return o && dlg(`${photo(o)}</span><p style="margin-top:14px"><b>${esc(o.title)}</b></p>`, 'zoom'); }
  if (d.n) return offerDlg(ui.o.id, ui.o.n + +d.n, ui.o.more);
  if ('book' in d) return book(t);
  if ('login' in d) return authDlg('login', 'client', ui.auth && ui.auth.next);
  if (d.signup) { const u = me(); if (u) { location.hash = '#/pro'; return; } return authDlg('signup', d.signup, ui.auth && ui.auth.next); }
  if (d.as) { D.session = d.as; keepDemo(); const n = ui.auth && ui.auth.next; closeDlg(); if (d.as !== 'd-cli') location.hash = '#/pro'; paint(true); if (n && d.as === 'd-cli') offerDlg(n.id, n.n, n.more); return; }
  if ('demo' in d) { e.preventDefault(); location.href = location.pathname + '?demo' + (ui.page ? location.hash : ''); return; }
  if ('real' in d) { if (NET.demo) return NET.mode('real'); location.href = location.pathname + location.hash; return; }
  if ('out' in d) { if (DEMO) { D.session = null; keepDemo(); } else { await NET.signOut(); D = blank(); dSig = ''; netMsg = ''; pull(); } ui.auth = null; location.hash = '#/'; paint(true); return toast('Tu es déconnecté.'); }
  if (d.fav) { const u = me(); if (!u) return authDlg('login'); const f = u.favs || [], has = f.includes(d.fav); return go(t, {o:'me', p:{favs:has ? f.filter(x => x !== d.fav) : [...f, d.fav]}}, has ? 'Retiré des favoris.' : 'Ajouté aux favoris.'); }
  if ('share' in d) { const url = location.href.split('?')[0].split('#')[0] + location.hash; if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({title:document.title, url}).catch(() => {}); try { await navigator.clipboard.writeText(url); toast('Lien copié.'); } catch (x) { dlg(`<h2>Lien à partager</h2><p style="margin-top:10px;overflow-wrap:anywhere">${esc(url)}</p>`); } return; }
  if ('push' in d) { t.disabled = true; try { await (d.push ? NET.pushOn() : NET.pushOff()); toast(d.push ? 'Notifications activées.' : 'Notifications arrêtées.'); } catch (x) { toast(x.message); } ui.push = ''; return pushLook(); }
  if (d.cancel) { if (t.dataset.sure) return go(t, mates(D.res.find(r => r.id === d.cancel)).map(r => ({o:'cancel', id:r.id})), D.res.find(r => r.id === d.cancel).abo ? 'Cette semaine est reportée : elle reste payée.' : 'Réservation annulée. Rien n\'a été prélevé.').then(ok => { if (ok && $('[data-fi]')) closeDlg(); }); t.dataset.sure = 1; t.textContent = 'Confirmer l\'annulation'; return; }
  if (d.receipt) return receipt(d.receipt); if (d.rate) return rateDlg(d.rate);
  if ('print' in d) return print(); if ('read' in d) return go(t, {o:'read'});
  if ('map1' in d) { ui.map1 = !ui.map1; if (maps.offres) maps.offres.fit = false; paint(true); return scrollTo(0, 0); }
  if ('nofilter' in d) { ui.f = freeF(); return paint(true); }
  if ('geo' in d) return locate();
  if (authClick(d, t)) return;
  if (window.compteClick && compteClick(d, t)) return;
  if (window.suiteClick && suiteClick(d, t)) return;
  if (window.plusClick && plusClick(d, t)) return;
  if (window.atoutClick && atoutClick(d, t)) return;
  if (window.proClick) proClick(d, t, e);
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, k = f.dataset.f, b = f.querySelector('button:not([type=button])');
  if (k === 'find') {
    const q = $('#q').value.trim(); sugShut(); ui.f.q = $('#fq').value.trim(); ui.f.at = $('#fat').value; $('#qErr').textContent = '';
    if (q && (q !== ui.posName || !ui.pos)) { b.disabled = true; try { const r = await geocode(q); setPos(r.pos, r.name); } catch (x) { $('#qErr').textContent = x.message; return; } finally { b.disabled = false; } }
    if (!q && ui.pos) { ui.pos = null; ui.posName = ''; keepPos(); if (maps.offres) maps.offres.fit = false; }
    document.activeElement.blur(); if (ui.page === 'offres') paint(true); else location.hash = '#/offres';
  } else if (k === 'auth') authSubmit(f);
  else if (k === 'prof') { document.activeElement.blur(); go(b, {o:'me', p:{name:$('#p-name').value.trim(), quarter:$('#p-quarter').value.trim()}}, 'Profil enregistré.'); }
  else if (k === 'rate') { const id = f.dataset.id; if (await go(b, {o:'review', id:uid(), p:{resId:id, stars:+$('#r-s').value, tags:[], text:$('#r-t').value.trim()}}, 'Merci, ton avis est publié.')) closeDlg(); }
  else if (window.compteSubmit && compteSubmit(k, f, b)) return;
  else if (window.suiteSubmit && suiteSubmit(k, f, b)) return;
  else if (window.plusSubmit && plusSubmit(k, f, b)) return;
  else if (window.atoutSubmit && atoutSubmit(k, f, b)) return;
  else if (window.proSubmit) proSubmit(k, f, b);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.sug) suggest(t);
  if (t.name === 'cmd') { ui.f.cmd = t.value; return drawList(); }
  if (t.name === 'cat') { ui.f.cat = t.value; return drawList(); }
  if (t.id === 'tag') { ui.f.tag = t.value; return drawList(); }
  if (t.id === 'km') { setKm(+t.value); return drawList(); }
  if (t.id === 'max') { ui.f.max = +t.value; $('#maxL').textContent = ui.f.max >= 15 ? 'tous' : eur(ui.f.max); return drawList(); }
  if (t.id === 'fq') { ui.f.q = t.value; return ui.page === 'offres' && drawList(); }
  if (t.id === 'fat') { ui.f.at = t.value; return ui.page === 'offres' && drawList(); }
  if (t.id === 'sort') { ui.f.sort = t.value; return drawList(); }
  if (t.dataset.calc) { const c = ui.calc; c[t.dataset.calc] = +t.value; c.k = ''; $$('[data-pre]').forEach(x => x.setAttribute('aria-pressed', false)); $(`#c-${t.dataset.calc}L`).textContent = t.dataset.calc === 'p' ? eur(c.p) : c[t.dataset.calc]; $('#cNet').textContent = eur(calc().net); return; }
  if (t.closest('[data-f=auth]')) return authOkay(t);
  if (window.compteInput && compteInput(t)) return;
  if (window.suiteInput && suiteInput(t)) return;
  if (window.plusInput && plusInput(t)) return;
  if (window.atoutInput && atoutInput(t)) return;
  if (window.proInput) proInput(t);
});
document.addEventListener('focusin', e => { if (e.target.dataset.sug) suggest(e.target); else sugShut(); });
document.addEventListener('mousedown', e => { const o = e.target.closest('[data-so]'); if (o) { e.preventDefault(); sugPick(o.closest('.fbi').querySelector('[data-sug]'), sugL[+o.dataset.so]); } else if (!e.target.closest('.fbi')) sugShut(); });
document.addEventListener('keydown', e => {
  const i = e.target; if (!i.dataset || !i.dataset.sug || i.getAttribute('aria-expanded') !== 'true') return;
  const l = [...i.parentNode.querySelectorAll('[data-so]')], a = l.findIndex(x => x.getAttribute('aria-selected') === 'true');
  if (e.key === 'Escape') { e.preventDefault(); return sugShut(); }
  if (e.key === 'Enter' && a >= 0) { e.preventDefault(); return sugPick(i, sugL[a]); }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault(); const n = e.key === 'ArrowDown' ? (a + 1) % l.length : (a < 1 ? l.length : a) - 1; l.forEach((x, k) => x.setAttribute('aria-selected', k === n)); i.setAttribute('aria-activedescendant', l[n].id); l[n].scrollIntoView({block:'nearest'});
});
/* La photo touchée grandit jusqu'à la page du panier */
document.addEventListener('click', e => { const a = e.target.closest('.o>a,.trio a'); if (a && a.querySelector('.ph') && a.hash.startsWith('#/offre/')) { $$('.vt').forEach(x => x.classList.remove('vt')); a.querySelector('.ph').classList.add('vt'); } });
document.addEventListener('focusout', () => setTimeout(() => { if (ui.late) paint(); }, 0));

function boot() {
  if (VDL.code !== 'fr') JOURS.forEach((_, i) => { JOURS[i] = VDL.day(i); });
  VDL.start();
  $('#brand').innerHTML = $('#fbrand').innerHTML = MARK;
  if (DEMO) { let s = null; try { s = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch (e) {} D = s && s.day === today() && s.D && s.D.weekly ? s.D : {...demoData(), session:s && s.D ? s.D.session : null}; keepDemo(); }
  addEventListener('hashchange', route); route();
  /* Position déjà autorisée : on la remet à jour sans rien demander */
  if (navigator.permissions && (!ui.pos || ui.posName === 'Ma position')) navigator.permissions.query({name:'geolocation'}).then(p => { if (p.state === 'granted') locate(true); }).catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.vd === 'inbox') location.hash = '#/compte/msg'; });
  if (DEMO) { addEventListener('storage', e => { if (e.key === DEMO_KEY && e.newValue) { D = JSON.parse(e.newValue).D; paint(); } }); setInterval(() => paint(), 60000); return; }
  NET.start({state:() => D, applied:() => { netMsg = ''; const s = JSON.stringify([D.shops, D.offers, D.res, D.reviews, D.issues, D.scheds, D.users, D.settings, D.weekly, D.abos, D.losses, D.fid, Object.keys(D.photos || {}).length]); if (s !== dSig) { dSig = s; paint(); } }, refused:l => toast(l[0].msg), status:chrome, failed:e => { netMsg = e.code === 'net' ? '' : e.message; if (!me()) paint(); }, out:m => { D = blank(); dSig = ''; pull(); paint(true); if (m) toast(m); }});
  if (!NET.gBack) { const n = NET.gNote; if (n) toast(n); if (!NET.user) NET.gAsk().then(ch => { if (ch && $('#ggz')) $('#ggz').innerHTML = ggBtn(); }); }
  pull(); setInterval(() => { if (!document.hidden) { pull(); paint(); } }, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  /* Connecté ou déconnecté dans l'app, dans un autre onglet */
  addEventListener('storage', e => { if (e.key === 'voisidrop.auth' && e.newValue && !NET.user) location.reload(); });
}

/* ---------- Mise à jour automatique ----------
   À l'ouverture, au retour sur l'onglet et toutes les 5 minutes, on lit version.json. S'il a changé, la page se recharge toute seule,
   mais jamais pendant qu'une fenêtre est ouverte ou que quelqu'un écrit : dans ce cas on attend la fois suivante. */
{
  let busy = false, next = '';
  const calm = () => { const a = document.activeElement; return !$('#dlg').open && !ui.dirty && !(a && a.matches('input,textarea,select')) && !document.getElementById('ouv'); };
  const swap = () => { if (!next || !calm()) return; const q = new URLSearchParams(location.search); q.set('v', next); location.replace(location.pathname + '?' + q.toString().replace('demo=', 'demo') + location.hash); };
  const look = async () => {
    if (busy || !/^https?:$/.test(location.protocol) || document.hidden) return; if (next) return swap(); busy = true;
    try {
      const v = String((await (await fetch('../version.json?t=' + Date.now(), {cache:'no-store'})).json()).version || '');
      if (/^[\d.]+$/.test(v) && v !== window.VD_VERSION && sessionStorage.getItem('voisidrop.site.maj') !== v) { sessionStorage.setItem('voisidrop.site.maj', v); next = v; swap(); }
    } catch (e) {}
    busy = false;
  };
  look(); setInterval(look, 3e5); document.addEventListener('visibilitychange', look); document.addEventListener('focusout', () => setTimeout(swap, 400)); $('#dlg').addEventListener('close', () => setTimeout(swap, 400));
}

/* Petit écran : l'onglet ouvert reste visible dans la barre qui défile */
new MutationObserver(() => document.querySelectorAll('.tabs, .desk>aside').forEach(b => {
  const a = b.querySelector('[aria-pressed=true]'); if (!a || b.scrollWidth <= b.clientWidth) return;
  const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); b.scrollLeft += (x.left + x.right - y.left - y.right) / 2;
})).observe(document.getElementById('main'), {childList:true, subtree:true});
