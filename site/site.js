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
const IC = {mail:I('M4 6h16v12H4zM4 7l8 6 8-6'), help:I('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.500 9.500a2.600 2.600 0 1 1 3.600 2.400c-.8.4-1.100.9-1.100 1.800M12 17h.01'), shop:I('M5 11v9h14v-9M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0'), aim:I('M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v3M12 19v3M2 12h3M19 12h3'), bell:I('M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4'), x:I('M6 6l12 12M18 6L6 18'), heart:I('M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'), share:I('M12 3v12M7 8l5-5 5 5M5 14v6h14v-6'), pin:I('M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'), dl:I('M12 4v11M7 11l5 5 5-5M5 20h14'), plus:I('M12 5v14M5 12h14')};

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
    const want = [...new Set([...[...P.offers, ...P.weekly || []].map(o => o.photo), ...P.shops.flatMap(s => [...s.x && s.x.photos || [], ...(s.often || []).map(o => o.photo)])].filter(x => x && !P.photos[x]))].slice(0, 60);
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
const UNS = (id, w) => `https://images.unsplash.com/photo-${id}?w=${w}&q=70&auto=format&fit=crop`;
/* La vitrine d'un commerce : sa propre photo, sinon celle de la démo */
const vitrine = (s, w) => { const p = s && (s.x && s.x.photos || []).map(x => src().photos[x]).find(Boolean); return p || (s && s.cov ? UNS(s.cov, w) : ''); };
/* La photo du panier ; à défaut, la vitrine du commerce, et c'est écrit dessus. Le dessin ne sert que s'il n'y a ni l'une ni l'autre. */
const photo = o => { const own = o.photo && src().photos[o.photo] || (o.img ? UNS(o.img, 640) : ''), v = own ? '' : vitrine(src().shops.find(s => s.id === o.shopId), 640), u = own || v; return `<span class="ph">${art(o.cat, o.title)}${u ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.nextElementSibling&&this.nextElementSibling.className==='phs'&&this.nextElementSibling.remove();this.remove()">${v ? '<em class="phs">Photo du commerce</em>' : ''}` : ''}`; };
const pct = o => Math.round((1 - o.price / o.old) * 100), when = o => isCmd(o) ? `${cap(dayName(o.date))}, de ${esc(o.from)} à ${esc(o.to)}` : o.from <= hmNow() ? `À retirer avant ${esc(o.to)}` : `À retirer de ${esc(o.from)} à ${esc(o.to)}`;
const whenS = o => isCmd(o) ? cap(dayName(o.date)) : o.from <= hmNow() ? `Avant ${esc(o.to)}` : `Dès ${esc(o.from)}`;
const chip = o => SUIVI.priv(o) ? `<i class="svl" data-nt>${SUIVI.I.lock}${esc(SUIVI.tag(o))}</i>` : o.qty <= 2 ? `<i>${o.qty > 1 ? 'Plus que ' + o.qty : 'Dernier'}</i>` : '';
/* Une photo, le prix en clair, le nom, le commerce et l'heure. Toute la carte ouvre le panier. */
const offerCard = o => { const s = shopOf(o.shopId), d = dist(s); return `<article class="o" data-shop="${esc(s.id)}"><a href="#/offre/${esc(o.id)}">${photo(o)}${chip(o)}</span><span class="prc"><b>${eur(o.price)}</b>${isCmd(o) ? '' : `<s>${eur(o.old)}</s>`}</span><b class="t">${esc(o.title)}</b><span class="m">${esc(s.name)}${d != null ? ' · ' + km(d) : ''}${s.boost ? ' · Sponsorisé' : ''}</span><span class="m">${whenS(o)}</span></a>${alTag(o)}</article>`; };
const stars = n => `<span class="st" role="img" aria-label="${n} sur 5">${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))}</span>`;
const rates = id => src().reviews.filter(v => v.shopId === id && !v.hidden), avg = l => l.reduce((t, v) => t + v.stars, 0) / l.length;
const statusBox = () => pubState === 'wait' && !me() ? '<div class="empty"><p>Chargement des offres…</p></div>'
  : pubState === 'net' && !me() ? '<div class="empty"><h3>Pas de connexion</h3><p class="m">Les offres s\'afficheront dès que la connexion revient.</p></div>'
  : pubState === 'setup' && !me() ? '<div class="empty"><h3>Connecte-toi pour voir les offres</h3><p class="m">Les offres ne sont pas encore ouvertes aux visiteurs.</p><button class="b" data-login>Se connecter</button></div>' : '';
const noOffer = () => statusBox() || `<div class="empty">${CAROTTE.svg('dodo')}<h3>${src().shops.length ? 'Plus rien aujourd\'hui' : 'Les premiers commerces arrivent'}</h3><p class="m">${src().shops.length ? 'Repasse un peu plus tard.' : 'Aucune offre pour l\'instant. Tu tiens un commerce ? Sois le premier du quartier.'}</p><div class="row"><a class="b" href="#/partenaire">Inscrire mon commerce</a>${DEMO ? '' : '<button class="b s" data-demo>Voir la démo du site</button>'}</div></div>`;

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
/* Les sortes de commerces, en photo ou en dessin, avec ce qu'il y a aujourd\'hui */
const CPIC = {boul:'1623334044303-241021148842', pizza:'1598023696416-0193a0bcd302', trait:'1574894709920-11b28e7367e3', patis:'1711513335836-d6a138f7a340', fruit:'1635774855717-0aec182f92cc'};
const cpic = (c, w) => `<span class="ph">${art(c)}${CPIC[c] ? `<img src="https://images.unsplash.com/photo-${CPIC[c]}?w=${w}&q=70&auto=format&fit=crop" alt="" onerror="this.remove()">` : ''}</span>`;
const street = () => `<div class="street">${Object.keys(CATS).map(c => { const n = around().filter(o => o.cat === c).length;
  return `<a href="#/offres?cat=${c}" aria-label="${CATS[c].l}, ${n ? pl(n, 'offre') : 'rien'} aujourd\'hui">${cpic(c, 480)}<span class="row sp"><b>${CATS[c].l}</b><span class="m">${n ? pl(n, 'offre') : 'Rien'}</span></span></a>`; }).join('')}</div>`;
let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- Recherche : où, quoi, à quelle heure ---------- */
const hours = () => { const h = new Date().getHours(); return [...Array(6)].map((_, i) => h + 1 + i).filter(x => x < 24).map(x => [p2(x) + ':00', VDL.h12 ? `Vers ${p2(x)}:00` : `Vers ${x} h`]); };
const atOk = (o, t) => !t || (t === 'now' ? o.from <= hmNow() : o.from <= t.slice(0, 2) + ':59' && o.to > t);
const findBar = () => `<form class="fb" data-f="find" role="search"><div class="fbi"><label for="q">Où ?</label><input id="q" data-sug="where" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="sug-w" placeholder="Ta ville ou ton adresse" value="${esc(ui.posName)}" autocomplete="off"><button type="button" class="geo" data-geo aria-label="Utiliser ma position" title="Utiliser ma position">${IC.aim}</button><div class="sug" id="sug-w" role="listbox" hidden></div></div>
  <div class="fbi"><label for="fq">Quoi ?</label><input id="fq" data-sug="what" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="sug-q" placeholder="Pain, pizza, fruits…" value="${esc(ui.f.q)}" autocomplete="off" enterkeyhint="search"><div class="sug" id="sug-q" role="listbox" hidden></div></div>
  <div class="fbi"><label for="fat">À quelle heure ?</label><select id="fat">${[['', 'Peu importe'], ['now', 'Maintenant'], ...hours()].map(x => `<option value="${x[0]}" ${ui.f.at === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div><button class="b">Chercher</button></form><p class="err" id="qErr" role="alert"></p>`;
/* Suggestions : les adresses viennent du service public français (Géoplateforme), le reste des offres du jour */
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
  return `<div class="empty">${CAROTTE.svg('dodo')}<h3>Rien à moins de ${ui.f.km} km aujourd\'hui</h3><p class="m">L'offre la plus proche est à ${km(d)}.</p><div class="row"><button class="b" data-km="${k}">${k === ALL ? 'Voir toutes les offres' : `Chercher jusqu'à ${k} km`}</button><a class="b s" href="#/compte/alertes">Créer une alerte</a></div></div>`; };
const askPos = () => ui.pos ? '' : `<div class="askp"><p><b>Où es-tu ?</b> <span>Donne ta position pour ne voir que les offres près de chez toi.</span></p><button class="b sm" data-geo>${IC.aim}Utiliser ma position</button></div>`;

/* Visiteur, ou client qui n'a pas encore de commerce */
const canOpen = () => { const u = me(); return !u || !trader(u) && !myShops().length; };
PAGES[''] = {t:'Hopdurab', html:() => { const l = around(), h = [...l.filter(o => o.photo && src().photos[o.photo] || o.img), ...['fruit', 'boul', 'patis'].map(c => ({c}))].slice(0, 3); return `
  <div class="hero"><div class="wrap verger"><div><h1>Les bons produits du quartier, à prix doux</h1><p>Produits de la veille, dates proches, surplus : tes commerçants les vendent moins cher.</p></div>
    <div class="trio">${h.map(o => o.c ? `<a href="#/offres?cat=${o.c}" aria-label="${CATS[o.c].l}">${cpic(o.c, 900)}</a>` : `<a href="#/offre/${esc(o.id)}" aria-label="${esc(o.title)}">${photo(o)}</span><span class="price">${eur(o.price)}</span></a>`).join('')}</div></div>
    <div class="wrap">${findBar()}</div></div>
  <section class="wrap"><div class="row sp"><h2>${ui.pos ? 'Aujourd\'hui, autour de toi' : 'À sauver aujourd\'hui'}</h2>${l.length ? '<a href="#/offres">Voir toutes les offres</a>' : ''}</div>${hidNote()}${l.length ? `<div class="grid">${l.slice(0, 8).map(offerCard).join('')}</div>` : `<div style="margin-top:22px">${tonight().length ? noNear() : noOffer()}</div>`}</section>
  ${canOpen() ? `<section class="black"><div class="wrap row sp" style="gap:24px"><div><h2>Tu tiens un commerce ?</h2><p class="m" style="margin-top:8px;font-size:16px">Pas d'abonnement. Tu ne paies que si tu vends.</p></div><a class="b" href="#/partenaire">Ouvrir mon commerce</a></div></section>` : ''}`; }};
/* Une adresse qui n'existe pas */
PAGES['404'] = {t:'Page introuvable', html:() => `<section class="wrap"><div class="empty">${CAROTTE.svg('dodo')}<h1 style="font-size:34px">Cette page n'existe pas</h1><p class="m">Le lien est incomplet, ou la page a changé d'adresse.</p><a class="b" href="#/offres">Voir les offres</a></div></section>`};

const filtered = () => { const f = ui.f; return (f.cmd ? orders() : tonight()).filter(o => inKm(shopOf(o.shopId)) && !hidden1(o) && (!f.cat || o.cat === f.cat) && (!f.tag || (o.tags || []).includes(f.tag)) && (f.max >= 15 || o.price <= f.max) && (f.cmd || atOk(o, f.at)) && (!f.q.trim() || VDFIND(f.q, o.title, o.desc, shopOf(o.shopId).name, catOf(o.cat).l)))
  .sort((a, b) => f.sort === 'price' ? a.price - b.price : f.sort === 'end' ? a.to.localeCompare(b.to) : f.sort === 'off' ? a.price / a.old - b.price / b.old : (shopOf(b.shopId).boost ? 1 : 0) - (shopOf(a.shopId).boost ? 1 : 0) || (dist(shopOf(a.shopId)) ?? 0) - (dist(shopOf(b.shopId)) ?? 0)); };
const listHtml = l => { const f = ui.f, bare = !f.q.trim() && !f.cat && !f.tag && f.max >= 15 && !f.at; return `<div class="row sp"><h1>${f.cmd ? 'À commander' : l.length ? pl(l.length, 'offre') + ' aujourd\'hui' : 'Offres du jour'}</h1><label class="inl">Trier par <select id="sort">${[['near', ui.pos ? 'distance' : 'sélection'], ['price', 'prix'], ['off', 'réduction'], ['end', 'fin proche']].map(x => `<option value="${x[0]}" ${f.sort === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label></div>${ui.pos ? `<p class="m">${f.km >= ALL ? 'Partout, du plus proche au plus loin.' : `À moins de ${f.km} km de chez toi.`}</p>` : ''}${l.some(o => shopOf(o.shopId).boost) && f.sort === 'near' ? '<p class="m">Les commerces avec Boost passent en premier.</p>' : ''}${hidNote()}
  ${f.cmd ? '<p class="m">Prix normal, préparé pour toi. Tu commandes jusqu\'à 21 h la veille.</p>' : ''}${l.length ? `<div class="grid">${l.map(offerCard).join('')}</div>` : f.cmd ? '<div class="empty" style="margin-top:20px">' + CAROTTE.svg('dodo') + '<h3>Rien à commander pour le moment</h3></div>' : `<div style="margin-top:20px">${!tonight().length ? noOffer() : bare ? noNear() : `<div class="empty">${CAROTTE.svg('ok')}<h3>${f.q.trim() ? `Rien pour « ${esc(f.q.trim())} » aujourd\'hui` : 'Rien avec ces filtres'}</h3><div class="row"><button class="b s" data-nofilter>${f.q.trim() ? 'Voir toutes les offres' : 'Enlever les filtres'}</button><a class="b" href="#/compte/alertes">Créer une alerte</a></div></div>`}</div>`}${f.cmd ? weekList(src().weekly || []) : ''}`; };
const mapB = l => { const b = $('.mpb'); if (b) b.hidden = !l.length && !ui.map1; };
function drawList() { const l = filtered(); mapB(l); $('#list').innerHTML = listHtml(l); mapOffers(l); fsn(); }
const mapOffers = l => mapIn('offres', '#omap', (map, lay, m) => {
  const by = {}; l.forEach(o => { (by[o.shopId] = by[o.shopId] || []).push(o); });
  const pts = src().shops.filter(s => s.lat != null && s.status === 'active' && inKm(s)).map(s => { const g = by[s.id] || [], n = g.length;
    const k = L.marker([s.lat, s.lng], {icon:n ? L.divIcon({className:'', iconSize:[0, 0], html:`<div class="pp" data-ps="${esc(s.id)}">${eur(Math.min(...g.map(o => o.price)))}</div>`}) : pin('', true), title:s.name, zIndexOffset:n * 10}).addTo(lay).bindPopup(`<b>${esc(s.name)}</b><br>${n ? pl(n, 'offre') : 'Rien aujourd\'hui'}<br><a href="#/commerce/${esc(s.id)}">Voir le commerce</a>`);
    k.on('mouseover', () => hot(s.id)).on('mouseout', () => hot('')).on('click', () => { const c = $(`#list [data-shop="${CSS.escape(s.id)}"]`); if (c && innerWidth > 1080) c.scrollIntoView({block:'center', behavior:still ? 'auto' : 'smooth'}); }); return [s.lat, s.lng]; });
  let ring; if (ui.pos) { L.circleMarker(ui.pos, {radius:8, color:'#fff', weight:3, fillColor:'#1a6fd6', fillOpacity:1}).addTo(lay); if (ui.f.km < ALL) ring = L.circle(ui.pos, {radius:ui.f.km * 1000, color:'#163c31', weight:1.5, fillColor:'#163c31', fillOpacity:.05, interactive:false}).addTo(lay); }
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
    <div class="flt"><div class="days" role="group" aria-label="Quand">${R('cmd', '', 'Aujourd\'hui')}${R('cmd', '1', 'À commander')}</div><div class="days" role="group" aria-label="Commerce">${R('cat', '', 'Tous')}${Object.entries(CATS).map(([k, c]) => R('cat', k, c.l)).join('')}</div></div>
    <div class="split${ui.map1 ? ' map1' : ''}"><div id="list">${listHtml(filtered())}</div><div class="mapslot" id="omap"></div></div><button class="b mpb" data-map1 aria-pressed="${!!ui.map1}">${ui.map1 ? I('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01') + 'Liste' : IC.pin + 'Carte'}</button></div>`; }, after:() => { fsn(); mapB(filtered()); mapOffers(filtered()); }};
const fsn = () => { const n = filtered().length, b = $('#fsn'), p = $('#fpl'); if (b) b.textContent = n > 1 ? `Voir les ${n} offres` : n ? 'Voir l\'offre' : 'Rien avec ces filtres'; if (p) p.innerHTML = pill(); };

/* ---------- Un panier, une page ---------- */
const mins = (a, b) => { const f = t => +t.slice(0, 2) * 60 + +t.slice(3); return f(b) - f(a); }, dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${p2(m % 60)}`;
const left = o => { const n = hmNow(); return o.from > n ? `Le retrait commence dans ${dur(mins(n, o.from))}` : `Encore ${dur(mins(n, o.to))} pour passer`; };
const route1 = s => s.lat != null ? `<a class="b s" target="_blank" rel="noopener" href="${gpsUrl([s])}">Itinéraire</a>` : '';
PAGES.offre = {t:() => (src().offers.find(o => o.id === ui.arg) || {title:'Panier'}).title, html:() => {
  const o = src().offers.find(x => x.id === ui.arg), s = o && shopOf(o.shopId), oth = around().filter(x => x.id !== ui.arg);
  if (!s || !onSale(o)) return `<section class="wrap">${pubState !== 'ok' && !me() ? statusBox() : `<div class="empty">${CAROTTE.svg('dodo')}<h3>Ce panier est parti</h3><p class="m">Il a été vendu, ou son heure de retrait est passée.</p><a class="b" href="#/offres">Voir les offres</a></div>`}</section>${oth.length ? `<section class="wrap" style="padding-top:0"><h2>Encore disponible aujourd\'hui</h2><div class="strip">${oth.slice(0, 8).map(offerCard).join('')}</div></section>` : ''}`;
  const d = dist(s), v = rates(s.id), same = (isCmd(o) ? orders() : tonight()).filter(x => x.shopId === s.id && x.id !== o.id), more = [...same, ...oth.filter(x => x.shopId !== s.id)].slice(0, 8), u = me();
  return `<div class="wrap bk"><div class="bkp">${photo(o)}</span></div><div class="bki">${SUIVI.bar(o)}<div class="row">${isCmd(o) ? '<span class="off">Sur commande</span>' : `<span class="off">−${pct(o)} %</span>`}${o.qty <= 2 ? `<span class="tag">${o.qty > 1 ? 'Plus que ' + o.qty : 'Dernier'}</span>` : ''}${(o.tags || []).map(t => `<span class="tag">${esc(TAGS[t] || t)}</span>`).join('')}</div>
    <h1>${esc(o.title)}</h1><p><a href="#/commerce/${esc(s.id)}">${esc(s.name)}</a>${d != null ? ` · <span>${km(d)}</span>` : ''}${v.length ? ` · <span>${avg(v).toFixed(1).replace('.', ',')} sur 5</span>` : ''}</p>
    <div class="bkb"><div class="row sp"><span><b class="num big">${eur(o.price)}</b>${isCmd(o) ? '' : ` <s>${eur(o.old)}</s>`}</span><span class="m">${pl(o.qty, 'disponible')}</span></div><p><b>${isCmd(o) ? when(o) : `Aujourd'hui de ${esc(o.from)} à ${esc(o.to)}`}</b><br><span class="m">${isCmd(o) ? 'À commander avant 21 h la veille' : left(o)}</span></p>${u && myShops().some(x => x.id === o.shopId) ? '<p class="m">Tu ne peux pas acheter dans ton propre commerce.</p>' : SUIVI.lock(o) ? alNote(o) + SUIVI.cta(o) : `${alNote(o)}<button class="b y" data-offer="${esc(o.id)}" ${SUIVI.priv(o) ? 'data-nt' : ''}>${SUIVI.priv(o) ? esc(SUIVI.T('Réserver avant les autres')) : isCmd(o) ? 'Commander' : 'Réserver'}</button>`}<button class="b s" data-share>${IC.share}Partager</button></div></div></div>
  <section class="wrap facts">${o.desc ? `<div><h3>Dans le panier</h3><p>${esc(o.desc)}</p></div>` : ''}${o.cat === 'fleur' ? '' : `<div><h3>À consommer</h3><p>${VDFRAIS.html(o, VDL.loc, today())}</p></div><div><h3>Allergènes</h3><p>${(o.allerg || []).map(a => esc(ALLERG[a])).join(', ') || 'Aucun des 14 déclaré par le commerce'}</p></div>`}<div><h3>Où le chercher</h3><p data-nt>${esc(s.addr)}</p>${s.note ? `<p class="m">${esc(s.note)}</p>` : ''}<p style="margin-top:14px">${route1(s)}</p></div><div class="mapslot" id="smap"></div></section>
  ${more.length ? `<section class="wrap" style="padding-top:0"><h2>${same.length ? 'Ajoute aussi' : 'Autour d\'ici aujourd\'hui'}</h2><div class="strip">${more.map(offerCard).join('')}</div></section>` : ''}`; },
  after:() => { const o = src().offers.find(x => x.id === ui.arg), s = o && shopOf(o.shopId); if (s) mapShop(s); }};
const mapShop = s => { if (s.lat != null) mapIn('shop', '#smap', (map, lay) => { L.marker([s.lat, s.lng], {icon:pin('')}).addTo(lay); map.setView([s.lat, s.lng], 16); }); };

const hoursRows = s => s.hours ? `<table class="hrs"><tbody>${SEM.map(d => `<tr ${new Date().getDay() === d ? 'aria-current="date"' : ''}><td>${cap(JOURS[d])}</td><td class="r">${s.hours[d] ? `${esc(s.hours[d][0])} à ${esc(s.hours[d][1])}` : 'Fermé'}</td></tr>`).join('')}</tbody></table>` : '<p class="m">Horaires non indiqués.</p>';
/* Photos des paniers du commerce, les plus récentes d'abord ; sinon une photo de son métier */
const gallery = s => { const own = (s.x && s.x.photos || []).filter(p => src().photos[p]).map(p => ({id:p, title:s.name, cat:s.cat, photo:p, own:1})), seen = new Set(); return src().offers.filter(o => o.shopId === s.id).sort((a, b) => b.created - a.created).filter(o => { const k = o.photo && src().photos[o.photo] ? o.photo : o.img; return k && !seen.has(k) && seen.add(k); }).reduce((l, o) => [...l, o], own).slice(0, 5); };
/* Jours où il publie le plus souvent, seulement si on a assez de recul */
const usual = s => { const d = new Map(); [...new Set(src().offers.filter(o => o.shopId === s.id && o.date >= ago(35)).map(o => o.date))].forEach(x => { const k = new Date(x + 'T12:00').getDay(); d.set(k, (d.get(k) || 0) + 1); }); return SEM.filter(k => d.get(k) >= 2); };
const calc = () => { const c = ui.calc = ui.calc || {n:6, p:4, d:5}, com = src().settings.commission, g = c.n * c.p * c.d * 4.33; return {c, g, com, net:g * (1 - com)}; };
/* ---------- Mon compte ---------- */
const myRes = () => { const u = me(); return u ? D.res.filter(r => r.userId === u.id).sort((a, b) => b.created - a.created) : []; };
const shopName = id => (D.shops.find(s => s.id === id) || {name:'Commerce'}).name, paid = r => r.pay && r.pay.status === 'captured';
const STEP = {pending:'À retirer', done:'Récupéré', cancelled:'Annulé', noshow:'Non retiré'};
/* Plusieurs paniers réservés ensemble : un seul ticket, un seul code */
const mates = r => r.grp ? D.res.filter(x => x.userId === r.userId && x.grp === r.grp && x.status === r.status) : [r];
const perGrp = l => l.filter((r, i) => !r.grp || l.findIndex(x => x.grp === r.grp) === i);
const ticket = r => { const g = mates(r), s = shopOf(r.shopId); return `<div class="tk"><div class="qr" data-qr="VOISIDROP:${esc(r.code)}"></div><div class="stack" style="gap:6px"><span class="code">${esc(r.code)}</span>${g.map(x => `<b>${x.qty} × ${esc(x.title)}</b>`).join('')}<span><a href="#/commerce/${esc(r.shopId)}">${esc(shopName(r.shopId))}</a>, ${r.date === today() ? 'aujourd\'hui' : dfr(r.date)} de ${esc(r.from)} à ${esc(r.to)}</span>${cdBox(r)}<span class="m">${r.abo ? 'Panier de la semaine, déjà payé' : `${eur(g.reduce((t, x) => t + x.pay.amount, 0))} bloqués, débités au retrait`}</span><div class="row tka">${s ? `<a class="b s sm" target="_blank" rel="noopener" data-going="${g.map(x => esc(x.id)).join(',')}" href="${gpsUrl([s])}">${IC.nav}J'y vais</a>` : ''}<button class="b s sm" data-ics="${esc(r.id)}">${IC.cal}Calendrier</button></div>${canCancel(r) ? `<span><button class="ln" data-cancel="${esc(r.id)}">Annuler la réservation</button></span>` : ''}${g.map(x => issueBtn(x, g.length > 1) || issueTag(x)).filter(Boolean).map(x => `<span>${x}</span>`).join('')}</div></div>`; };
const gate = (t, s) => `<section class="wrap">${NET.user && !me() && !DEMO ? `<div class="empty"><h3>Chargement de ton compte…</h3><p class="err" role="alert">${esc(netMsg)}</p><button class="b s" data-out>Se déconnecter</button></div>` : `<div class="empty">${CAROTTE.svg('ok')}<h3>${t}</h3><p class="m">${s}</p><div class="row"><button class="b" data-login>Se connecter</button><button class="b s" data-signup="client">S'inscrire</button></div></div>`}</section>`;
const PUSH = {on:['Activées sur cet appareil.', 'Désactiver'], off:['Reçois tes messages même quand le site est fermé.', 'Activer les notifications'], denied:['Bloquées. Autorise Hopdurab dans les réglages de ton navigateur.'], home:['Sur iPhone, elles marchent dans l\'app ajoutée à l\'écran d\'accueil.'], no:['Ce navigateur ne les gère pas.']};
const pushLook = async () => { const s = DEMO ? 'none' : await NET.pushState().catch(() => 'no'); if (s !== ui.push) { ui.push = s; paint(); } };
const ACC = {vue:'Mon profil', eco:'Jardin', alertes:'Alertes', msg:'Messages'};
const accView = {
  alertes: () => alertsHtml(),
  msg() { const l = me().inbox || []; return l.length ? l.map(m => `<div class="rv"><p ${m.read ? '' : 'style="font-weight:700"'}>${esc(m.txt)}</p>${/^Il te reste quelque chose/.test(m.txt) ? '<a class="b sm" href="#/pro" style="margin:4px 0 6px">Publier</a><br>' : ''}<span class="m">${new Date(m.at).toLocaleString(VDL.loc, {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'})}</span></div>`).join('') + (l.some(m => !m.read) ? '<p style="margin-top:16px"><button class="b s sm" data-read>Tout marquer comme lu</button></p>' : '') : '<div class="empty">' + CAROTTE.svg('dodo') + '<h3>Aucun message</h3></div>'; }
};
/* Profil : les pages du compte et les paramètres partagent le même menu, à gauche sur ordinateur, en haut au téléphone */
const accMenu = on => { const u = me(), un = (u.inbox || []).filter(m => !m.read).length, a = (h, i, l, k, n) => `<a href="${h}" ${on === k ? 'aria-current="page"' : ''}>${IC[i]}<span>${l}</span>${n ? `<b class="nb" data-nt>${n}</b>` : ''}</a>`, gd = trader(u) || u.role === 'admin';
  return `<aside><div class="cth">${avatar(u, 1)}<h1>Bonjour ${esc(u.name)}</h1></div><nav id="snav" aria-label="Mon compte">${a('#/compte', 'home', 'Mon profil', 'vue')}${gd ? a('#/compte/eco', 'leaf', 'Jardin', 'eco') : ''}${a('#/compte/alertes', 'bell', 'Alertes', 'alertes')}${a('#/compte/msg', 'mail', 'Messages', 'msg', un)}${a('#/aide', 'help', 'Aide', 'aide', AIDE.unread())}<small>Paramètres</small>${mySets().map(([k, s]) => a('#/parametres/' + k, s.i, s.l, 'set:' + k)).join('')}</nav></aside>`; };
/* La page Profil : la carte, le prochain retrait, puis tout le reste rangé en groupes (profil.js) */
const carteOf = u => { const k = impact(); return {name:u.name, quarter:u.quarter, g:u.g, since:u.created, n:k.n, eur:eur(k.eur), shops:new Set(k.l.map(x => x.shopId)).size, loc:VDL.loc, base:'../'}; };
function profilHtml() {
  const u = me(), p = perGrp(myRes().filter(r => r.status === 'pending').sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from))), r = p[0], al = alerted(), A = (href, i, l, n) => ({at:`href="${href}"`, i, l, n});
  const un = (u.inbox || []).filter(m => !m.read).length, gd = trader(u) || u.role === 'admin';
  const ret = r ? {at:'href="#/reservations"', pic:picR(r, 700), title:mates(r).map(x => x.title).join(', '), shop:shopName(r.shopId), when:r.date === today() ? `<span>À retirer avant</span> <span data-nt>${esc(r.to)}</span>` : `<span>Prochain retrait</span> <span data-nt>${esc(dfr(r.date))}, ${esc(r.from)}</span>`} : {offers:'href="#/offres"'};
  return `<div class="wrap pf w"><div class="pfx p1">${PROFIL.card(carteOf(u))}${PROFIL.next(ret)}</div><div class="pfx p2">`
    + PROFIL.group('Mon compte', 'g', [A('#/parametres/profil', 'user', 'Mes informations'), A('#/compte/msg', 'mail', 'Messages', un), gd && A('#/compte/eco', 'leaf', 'Mon jardin'), A('#/parametres/compte', 'lock', 'Compte et données'), {tag:'button', at:'type="button" data-out', i:'out', l:'Se déconnecter'}])
    + PROFIL.group('Mes réglages', 'p', [A('#/parametres/notifications', 'bell', 'Notifications'), A('#/parametres/gouts', 'tune', 'Préférences'), A('#/parametres/accueil', 'home', 'Page d\'accueil'), homeK() === 'offres' && A('#/suivis', 'shop', 'Commerces suivis'), A('#/compte/alertes', 'tag', 'Mes alertes', alertN())])
    + PROFIL.group('Hopdurab', 'r', [A('#/aide', 'help', 'Aide', AIDE.unread()), A('#/parametres/parrainage', 'gift', 'Parrainer un ami'), !trader(u) && u.role !== 'admin' && A('#/pro', 'shop', 'Ouvrir un commerce')])
    + `</div><div class="pfz">${FID.mine()}${al.length ? `<h2>Tes alertes ont trouvé</h2><div class="grid">${al.slice(0, 4).map(offerCard).join('')}</div>` : ''}</div></div>`;
}
PAGES.compte = {t:'Mon compte', html:() => { const u = me(); if (!u) return gate('Ton compte', 'Le même que dans l\'app : tes réservations, tes reçus et tes messages.');
  if (ui.acc === 'eco' && !trader(u) && u.role !== 'admin') return `<div class="wrap" style="padding-block:28px 60px"><h1 style="margin-bottom:22px">Jardin</h1>${accView.eco()}</div>`;
  if (ui.acc === 'vue') return profilHtml();
  return `<div class="wrap pm">${accMenu(ui.acc)}<div class="pmc"><h1>${ACC[ui.acc]}</h1>${accView[ui.acc]()}</div></div>`; }, after:() => { qrs(); snavLook(); }};
const snavLook = () => { const n = $('#snav [aria-current]'), b = $('#snav'); if (n && b.scrollWidth > b.clientWidth) b.scrollLeft = n.offsetLeft - b.offsetLeft - 40; };

/* ---------- Fenêtres : offre, connexion, reçu, avis ---------- */
/* Ce qu'on peut ajouter du même commerce : il faut un moment commun d'au moins 15 minutes pour tout retirer */
const lap = (a, b) => ({from:a.from > b.from ? a.from : b.from, to:a.to < b.to ? a.to : b.to}), lapOk = (w, d) => mins(w.from > hmNow() || d > today() ? w.from : hmNow(), w.to) >= 15;
function cart() { const {id, n, more} = ui.o, all = src().offers, L = [{o:all.find(x => x.id === id), n}, ...Object.entries(more).map(([k, q]) => ({o:all.find(x => x.id === k), n:q}))].filter(x => x.o); return {L, w:L.reduce((w, x) => lap(w, x.o), {from:'00:00', to:'23:59'})}; }
/* Déjà une réservation aujourd\'hui dans ce commerce, à la même heure : le panier la rejoint, avec un seul paiement et un seul code. Même règle que la base. */
const joinable = (res, uid, os) => os.length ? res.filter(r => r.userId === uid && r.shopId === os[0].shopId && r.date === os[0].date && (r.kind || 'soir') === (os[0].kind || 'soir') && !r.abo && r.status === 'pending' && r.pay.status === 'authorized' && (r.date > today() || r.to > hmNow()) && os.every(o => o.from <= r.from && o.to >= r.to)).sort((a, b) => a.created - b.created)[0] : null;
/* Juste avant le total : un deuxième panier du même commerce, en un geste */
const plusPick = oth => oth.filter(y => !bad(y).length).sort((a, b) => pct(b) - pct(a))[0];
const plusOne = (o, x) => x || o.qty > 1 ? `<div class="plus1">${photo(x || o)}</span><div><b>Ajoute un 2e panier ?</b><span class="m">${x ? `<span>${esc(x.title)}</span>` : 'Le même, à partager'}</span></div><button class="b sm" ${x ? `data-more="${esc(x.id)}:1"` : 'data-n="1"'}>+ ${eur((x || o).price)}</button></div>` : '';
function offerDlg(id, n = 1, more = {}) {
  const o = src().offers.find(x => x.id === id); if (!o || !shopOf(o.shopId)) return toast('Cette offre n\'est plus disponible.');
  if (SUIVI.lock(o) && onSale(o)) return dlg(`<div class="rcp">${photo(o)}</span><div><b>${esc(o.title)}</b><br><span data-nt>${esc(shopOf(o.shopId).name)}</span><br><b class="num">${eur(o.price)}</b></div></div>${SUIVI.bar(o)}${SUIVI.cta(o)}`, 'side');
  const s = shopOf(o.shopId), live = onSale(o), u = me(); n = Math.max(1, Math.min(n, o.qty)); const was = ui.o && ui.o.id === id && $('#dlg').open ? $('#dlg').scrollTop : 0;
  Object.keys(more).forEach(k => { const x = src().offers.find(y => y.id === k); if (!x || !onSale(x)) delete more[k]; else more[k] = Math.min(more[k], x.qty); }); ui.o = {id, n, more};
  const {L, w:w0} = cart(), jn = live && u ? joinable(D.res, u.id, L.map(x => x.o)) : null, w = jn || w0, sum = f => L.reduce((t, x) => t + f(x.o) * x.n, 0), oth = live ? (isCmd(o) ? orders() : tonight()).filter(x => x.shopId === s.id && x.id !== id && x.date === o.date && (more[x.id] || lapOk(lap(w0, x), x.date))) : [];
  const one = live && !Object.keys(more).length && n === 1, px = one && plusPick(oth), lst = oth.filter(x => x !== px);
  dlg(`<h2>Ta réservation</h2><div class="rcp">${photo(o)}</span><div><b>${esc(o.title)}</b><br><a href="#/commerce/${esc(s.id)}" data-close>${esc(s.name)}</a><br><span class="m" data-nt>${esc(s.addr)}</span></div></div>
    <table class="kv"><tbody><tr><td class="m">${isCmd(o) ? `Retrait ${esc(dayName(o.date))}` : 'Retrait aujourd\'hui'}</td><td class="r">${esc(w.from)} à ${esc(w.to)}</td></tr>${o.cat === 'fleur' ? '' : `<tr><td class="m">À consommer</td><td class="r">${VDFRAIS.html(o, VDL.loc, today())}</td></tr><tr><td class="m">Allergènes</td><td class="r">${(o.allerg || []).map(a => esc(ALLERG[a])).join(', ') || 'Aucun des 14 déclaré par le commerce'}</td></tr>`}
    ${live ? `<tr><td class="m">Quantité</td><td class="r"><span class="q"><button data-n="-1" aria-label="Un de moins" ${n < 2 ? 'disabled' : ''}>−</button><b>${n}</b><button data-n="1" aria-label="Un de plus" ${n >= o.qty ? 'disabled' : ''}>+</button></span></td></tr>` : ''}</tbody></table>${alNote(o)}
    ${lst.length ? `<h3 style="margin:20px 0 4px">Ajouter du même commerce</h3><div class="adl">${lst.map(x => `<div>${photo(x)}</span><div><b>${esc(x.title)}</b><span class="m"><span>${eur(x.price)}</span> · <span>${esc(x.from)} à ${esc(x.to)}</span></span>${alTag(x)}</div><span class="q">${more[x.id] ? `<button data-more="${esc(x.id)}:-1" aria-label="Un de moins">−</button><b>${more[x.id]}</b>` : ''}<button data-more="${esc(x.id)}:1" aria-label="Un de plus" ${(more[x.id] || 0) >= x.qty ? 'disabled' : ''}>+</button></span></div>`).join('')}</div>` : ''}
    ${one ? plusOne(o, px) : ''}
    ${live ? `<table class="kv"><tbody>${isCmd(o) ? '' : `<tr><td class="m">Prix normal</td><td class="r"><s>${eur(sum(x => x.old))}</s></td></tr><tr><td class="m">Tu économises</td><td class="r">${eur(sum(x => x.old - x.price))}</td></tr>`}<tr><td><b>Total</b></td><td class="r"><b class="num big">${eur(sum(x => x.price))}</b></td></tr></tbody></table>${jn ? '<p class="m" style="margin-bottom:12px">Ce panier rejoint ta réservation : un seul paiement et le même QR code.</p>' : L.length > 1 ? '<p class="m" style="margin-bottom:12px">Un seul paiement et un seul QR code pour tout.</p>' : ''}` : ''}
    ${!live ? '<p class="err">Cette offre n\'est plus disponible.</p>' : u && myShops().some(x => x.id === o.shopId) ? '<p class="m">Tu ne peux pas acheter dans ton propre commerce.</p>' : `<button class="b y" style="width:100%" data-book>${!u ? 'Se connecter pour réserver' : isCmd(o) ? 'Confirmer la commande' : 'Confirmer la réservation'}</button><p class="m">Paiement simulé pour le moment : aucun argent réel. ${isCmd(o) ? 'Annulation possible jusqu\'à 21 h la veille.' : 'Annulation possible jusqu\'au début du retrait.'}</p>`}`, 'side'); $('#dlg').scrollTop = was;
}
async function book(btn) {
  if (!me()) return authDlg('home', 'client', ui.o);
  const o = src().offers.find(x => x.id === ui.o.id), id = uid(), code = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''); if (!o) return; const {L, w} = cart();
  if (!await go(btn, {o:'book', id, ...(L.length > 1 ? {grp:id} : {}), code, from:w.from, to:w.to, method:'card', lines:L.map((x, i) => ({id:i ? uid() : id, offer:x.o.id, qty:x.n}))})) { const still = src().offers.find(x => x.id === ui.o.id); return still ? offerDlg(still.id, ui.o.n, ui.o.more) : closeDlg(); }
  const r = D.res.find(x => x.id === id); if (!r) return closeDlg();
  const gr = mates(r), sh = shopOf(r.shopId), cat = catOf(o.cat);
  dlg(`<h2 class="okh">${isCmd(o) ? 'C\'est commandé !' : 'C\'est réservé !'}</h2>${CAROTTE.ticket({head:gr.map(x => `<b>${x.qty > 1 ? x.qty + ' × ' : ''}${esc(x.title)}</b>`).join('') + `<span>${esc(shopName(r.shopId))}</span><span>${esc(sh && sh.addr || '')}</span>`, when:`${r.date === today() ? '' : `<small>${cap(dayName(r.date))}</small>`}${esc(r.from)} – ${esc(r.to)}`, art:art(o.cat), tint:cat.c, body:`<div class="qr" data-qr="VOISIDROP:${esc(r.code)}"></div><span class="code">${esc(r.code)}</span><p>${eur(gr.reduce((t, x) => t + x.pay.amount, 0))} bloqués, débités au retrait</p>`})}<div class="row tka">${sh ? `<a class="b s sm" target="_blank" rel="noopener" data-going="${gr.map(x => esc(x.id)).join(',')}" href="${gpsUrl([sh])}">${IC.nav}J'y vais</a>` : ''}<button class="b s sm" data-ics="${esc(r.id)}">${IC.cal}Calendrier</button></div><p style="margin:4px 0 0">Le même ticket t'attend dans l'app, sur ton téléphone. Montre le QR code ou donne le code au comptoir.</p><a class="b" href="#/reservations" data-close>Voir mes réservations</a>`, 'side'); CAROTTE.livre($('#dlg .tkt'), [$('#dlg .okh'), ...$$('#dlg .tkt ~ *')]); qrs();
}
/* Connexion, inscription, mot de passe oublié : une seule fenêtre, et chaque case affiche sa propre erreur */
const fld = (id, l, at, hint) => { const pw = at.includes('type="password"'); return `<div class="fld"><label for="${id}">${l}</label><div class="inw"><input id="${id}" ${at} aria-describedby="${id}-e${hint ? ` ${id}-h` : ''}">${pw ? `<button type="button" class="eye" data-eye="${id}" aria-pressed="false" aria-label="Voir le mot de passe">Voir</button>` : ''}</div>${hint ? `<span class="m" id="${id}-h">${hint}</span>` : ''}<p class="err" id="${id}-e" role="alert"></p></div>`; };
function authDlg(want, role = 'client', next) {
  ui.auth = {want, role, next, step:want, mail:(ui.auth || {}).mail || ''};
  if (DEMO) return dlg(`<h2>Démo du site</h2><p style="margin:10px 0 18px">Choisis un compte d'exemple. Rien n'est envoyé, tout reste dans ce navigateur.</p><div class="row"><button class="b" data-as="d-cli">Camille, cliente</button><button class="b s" data-as="d-pro">Karim, boulanger</button><button class="b s" data-as="d-emp">Sofia, son employée</button></div>`);
  const u = NET.user; if (u && !me()) return;
  entree(want === 'login' ? {step:'in', mode:'login'} : role === 'merchant' ? {step:'up', mode:'pro'} : want === 'signup' ? {step:'up', mode:'new'} : {step:'home'});
}
/* En ligne : l'entrée commune avec l'app (entree.js), en plein écran */
const entreeBox = () => { let d = $('#entree'); if (!d) { d = document.createElement('dialog'); d.id = 'entree'; d.setAttribute('aria-label', 'Connexion'); d.addEventListener('close', () => ENTREE.hide()); d.addEventListener('cancel', () => NET.gDrop()); document.body.append(d); } return d; };
const enCfg = {lang:() => VDL.code, tr:m => VDL.t(m), base:'../', logo:MARK.replace('class="mark"', 'class="mark lg0"'), rate:() => Math.round(src().settings.commission * 1000) / 10, close:() => entreeBox().close(), done:() => afterAuth(),
  back:role => { const a = ui.auth || {}; return a.next ? '#/offre/' + encodeURIComponent(a.next.id) : role === 'merchant' ? '#/pro' : location.hash; }};
function entree(o) { const d = entreeBox(); closeDlg(); if (!d.open) d.showModal(); ENTREE.show(d, enCfg, {focus:true, ...o}); }
const authBad = (id, m) => { const e = $(`#${id}-e`), i = $('#' + id); if (!e) return ($('#aErr') || {}).textContent = m; e.textContent = m; i.setAttribute('aria-invalid', 'true'); };
const authOkay = t => { const e = $(`#${t.id}-e`); if (e) e.textContent = ''; t.removeAttribute('aria-invalid'); const g = $('#aErr'); if (g) g.textContent = ''; };
function authClick(d, t) {
  if (d.eye) { const i = $('#' + d.eye), on = i.type === 'password'; i.type = on ? 'text' : 'password'; t.textContent = on ? 'Cacher' : 'Voir'; t.setAttribute('aria-pressed', on); t.setAttribute('aria-label', on ? 'Cacher le mot de passe' : 'Voir le mot de passe'); i.focus(); return true; }
  return false;
}
async function afterAuth() {
  const a = ui.auth || {}; await NET.sync(true); const u = me(); if (!u) throw new Error(netMsg || 'Ton compte ne se charge pas. Réessaie dans un instant.');
  closeDlg(); if (entreeBox().open) entreeBox().close(); toast('Bonjour ' + u.name);
  if (a.next && !myShops().some(x => x.id === (src().offers.find(o => o.id === a.next.id) || {}).shopId)) return offerDlg(a.next.id, a.next.n, a.next.more);
  if (a.role === 'merchant' || u.role === 'merchant' && !myShops().length) location.hash = '#/pro'; paint();
}
function receipt(id) {
  const r = D.res.find(x => x.id === id), s = D.shops.find(x => x.id === r.shopId) || {name:'Commerce', addr:''};
  dlg(`<h2>Reçu ${esc(r.code)}</h2><p class="m" style="margin:4px 0 14px">${dfr(r.date, {day:'numeric', month:'long', year:'numeric'})}</p><p><b>${esc(s.name)}</b><br>${esc(s.addr)}</p><table style="margin:14px 0"><tbody><tr><td>${r.qty} × ${esc(r.title)}</td><td class="r">${eur(r.price * r.qty)}</td></tr><tr><td><b>Total</b></td><td class="r"><b>${eur(r.pay.amount)}</b></td></tr></tbody></table><p class="m">Paiement simulé pendant la phase de test. Ce reçu n'est pas une facture.</p><p class="np" style="margin-top:16px"><button class="b" data-pdf="${esc(r.id)}">${IC.dl}Télécharger en PDF</button></p>`);
}
function rateDlg(id) { const r = D.res.find(x => x.id === id); dlg(`<h2>Ton avis</h2><p class="m" style="margin:4px 0 14px">${esc(r.title)}, ${esc(shopName(r.shopId))}</p><form data-f="rate" data-id="${esc(id)}" class="stack"><fieldset class="s5"><legend>Note</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="r-s" id="rs${n}" value="${n}" ${n === 5 ? 'checked' : ''}><label for="rs${n}" aria-label="${['', 'Mauvais', 'Moyen', 'Correct', 'Bon', 'Très bon'][n]}">★</label>`).join('')}</fieldset><label>Commentaire (facultatif)<textarea id="r-t" maxlength="300"></textarea></label><button class="b y">Publier mon avis</button></form>`); }

/* ---------- Affichage ---------- */
let acts = '', tabs1 = '';
/* Ordinateur : le menu est à gauche sur toutes les pages. Il se resserre dans l'espace commerçant, l'admin et sur les écrans étroits. */
const NARROW = matchMedia('(max-width:1239px)'); NARROW.addEventListener('change', () => chrome());
/* L'accueil choisi : les offres, ou le fil de ses commerces. Un seul des deux est dans le menu. */
const homeK = () => gOf().home === 'fil' ? 'suivis' : 'offres', homeH = () => '#/' + homeK(), HPG = ['offres', 'offre', 'suivis', 'commerce'];
function chrome() {
  const u = me(), pro = trader(u);
  $('#nav').innerHTML = [...(u ? [[homeK(), 'Accueil'], ['reservations', 'Réservations']] : [['offres', 'Offres']]), ...(!u ? [['partenaire', 'Ouvrir un commerce']] : canOpen() ? [] : [['pro', 'Mon commerce']]), ...(u && u.role === 'admin' ? [['admin', 'Administration']] : []), ['aide', 'Aide']].map(([k, l]) => `<a ${k === 'partenaire' ? 'class="opn"' : ''} href="${k[0] === '.' ? k : '#/' + k}" ${ui.page === k || u && k === homeK() && HPG.includes(ui.page) ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  const ac = u ? menuBtn(u) : `<button class="b s sm lgi" data-login>Se connecter</button><button class="b sm sgi" data-signup="client">S'inscrire</button>`; if (ac !== acts) { acts = ac; $('#acts').innerHTML = ac; }
  $('#adm').hidden = !(u && u.role === 'admin');
  const nw = u ? (u.inbox || []).filter(m => !m.read).length : 0;
  const T = u ? [[homeH(), 'home', 'Accueil', HPG.includes(ui.page)], ['#/reservations', 'tick', 'Réservations', ui.page === 'reservations', perGrp(myRes().filter(r => r.status === 'pending')).length], ...(pro ? [['#/pro', 'shop', 'Commerce', ui.page === 'pro', cur() ? badge('jour', cur()) : 0]] : []), ...(u.role === 'admin' ? [['#/admin', 'lock', 'Admin', ui.page === 'admin']] : []), ...(pro || u.role === 'admin' ? [] : [['#/compte/eco', 'leaf', 'Jardin', ui.page === 'compte' && ui.acc === 'eco']]), ['#/compte', 'user', 'Profil', ui.page === 'compte' && (pro || ui.acc !== 'eco') || ui.page === 'parametres', nw], ['#/aide', 'help', 'Aide', ui.page === 'aide', AIDE.unread(), 'thl']]
    : [['#/', 'home', 'Accueil', !ui.page], ['#/offres', 'pin2', 'Offres', ['offres', 'offre', 'commerce'].includes(ui.page)], ['#/partenaire', 'work', 'Commerçants', ui.page === 'partenaire'], ['#/aide', 'help', 'Aide', ui.page === 'aide', 0, 'thl'], ['in', 'user', 'Connexion', false]];
  const tb = T.map(([h, i, l, on, n, c]) => { const x = `${IC[i]}<span>${l}</span>${n ? `<b data-nt>${n}</b>` : ''}`; return /^[#.]/.test(h) ? `<a href="${h}" ${c ? `class="${c}"` : ''} ${on ? 'aria-current="page"' : ''}>${x}</a>` : `<button ${h === 'in' ? 'class="tin" data-login="home"' : `data-sec="${h}"`} ${on ? 'aria-current="page"' : ''}>${x}</button>`; }).join(''); if (tb !== tabs1) { tabs1 = tb; $('#tabs').innerHTML = tb; }
  /* Connecté : le grand bas de page laisse place à une ligne, et sur grand écran le menu passe à gauche */
  document.body.classList.toggle('in', !!u); document.body.classList.toggle('rail', !EMB); document.body.classList.toggle('slim', ['pro', 'admin'].includes(ui.page) || NARROW.matches);
  $('#mini').innerHTML = u ? `<a href="#/aide">Aide</a>${canOpen() ? '<a href="#/partenaire">Ouvrir un commerce</a>' : ''}<a href="../mentions.html">Mentions légales</a><a href="../conditions.html">Conditions d'utilisation</a><a href="../confidentialite.html">Confidentialité</a>` : '';
  const off = !DEMO && NET.state().offline;
  const inv = u && ui.page !== 'pro' && (u.invites || [])[0];
  $('#bar').innerHTML = inv ? `<div class="bar warn"><div class="wrap row sp"><span>${esc(inv.by || 'Un commerçant')} t'invite dans l'équipe de ${esc(inv.shop)}.</span><a class="b sm" href="#/pro">Répondre</a></div></div>` : DEMO ? `<div class="bar warn"><div class="wrap row sp"><span><b>Démo.</b> Commerces, clients et ventes inventés. Rien n'est envoyé.</span>${NET.configured ? '<button class="ln" data-real>Quitter la démo</button>' : ''}</div></div>` : off ? '<div class="bar"><div class="wrap">Pas de connexion. Les derniers chiffres reçus restent affichés.</div></div>' : NET.user && !u && netMsg ? `<div class="bar warn"><div class="wrap row sp"><span>Ton compte ne se charge pas : ${esc(netMsg)}</span><button class="ln" data-out>Se déconnecter</button></div></div>` : '';
  $('#demoLink').hidden = DEMO;
}
/* Redessine sans déranger quelqu'un qui écrit */
let shown = '';
/* Chaque étape garde son endroit : le bouton retour ramène là où on était dans la liste */
history.scrollRestoration = 'manual'; const ys = {}; let hAt = (history.state || {}).i || 0, hN = hAt, moving = false;
const hMark = () => { const st = history.state || {}; if (st.i) { hAt = st.i; return true; } hAt = ++hN; history.replaceState({...st, i:hAt}, ''); return false; };
addEventListener('scroll', () => { if (!moving) ys[hAt] = scrollY; }, {passive:true});
function paint(force) {
  chrome(); $('#cities').hidden = DEMO || !src().shops.length; const p = PAGES[ui.page] || PAGES[''], a = document.activeElement;
  document.title = ui.page ? `${VDL.t(typeof p.t === 'function' ? p.t() : p.t)} - Hopdurab` : 'Hopdurab';
  if (!force && (ui.dirty || a && $('#main').contains(a) && a.matches('input:not([type=radio],[type=checkbox],[type=range]),textarea,select'))) { ui.late = true; return; }
  if (ui.page === 'admin' && $('#main .adm')) return;
  ui.late = false; if (!force && ui.page === 'offres' && $('#list')) return drawList();
  ACCUEIL.check(); const h = p.html(); dress(); if (!force && h === shown) return; shown = h; $('#main').innerHTML = h; if (p.after) p.after();
}
const dress = () => { document.body.dataset.k = ui.page === 'pro' ? ui.kind || '' : ''; };
function route() {
  const [path, q] = location.hash.replace(/^#\/?/, '').split('?'), [page, arg] = path.split('/'), x = new URLSearchParams(q || '');
  /* Ouvert dans l'app : tout ce qui n'est pas l'espace commerçant s'ouvre dans l'onglet de l'app */
  if (EMB && {'':1, offres:1, suivis:1, commerce:1, reservations:1, compte:1, parametres:1, admin:1}[page]) { GLISSE.tell({do:'tab', tab:page === 'reservations' ? 'res' : page === 'admin' ? 'admin' : page === 'compte' && arg === 'eco' ? 'jardin' : page === 'compte' || page === 'parametres' ? 'me' : page === 'commerce' || page === 'suivis' ? 'suivi' : 'client', shop:page === 'commerce' ? arg : ''}); return location.replace('#/pro'); }
  const was = ui.page + '/' + ui.arg; ui.page = !page || PAGES[page] ? page : '404'; ui.arg = arg ? decodeURIComponent(arg) : ''; ui.dirty = false; if (was !== ui.page + '/' + ui.arg) { ui.moves = (ui.moves || 0) + 1; SUIVI.arrive(); }
  if (ui.page === 'offres' && x.has('q')) ui.f.q = x.get('q').slice(0, 60);
  /* Anciennes adresses : réservations, profil et réglages ont maintenant leur page */
  if (ui.page === 'compte' && ui.arg === 'fav') return location.replace('#/suivis');
  if (ui.page === 'compte' && {res:1, prof:1, set:1}[ui.arg]) return location.replace({res:'#/reservations', prof:'#/parametres', set:'#/parametres/affichage'}[ui.arg]);
  if (ui.page === 'reglages') return location.replace('#/parametres');
  if (!ui.page && me() && !EMB) return location.replace(homeH());
  if (ui.page === 'pro' && {jour:1, compta:1, commandes:1, avis:1, fiche:1, equipe:1, publier:1, atout:1}[ui.arg]) ui.pro.sec = ui.arg;
  if (ui.page === 'pro') virLoad();
  if (ui.page === 'compte') ui.acc = ACC[ui.arg] ? ui.arg : 'vue';
  if (ui.page === 'offres' && x.has('cmd')) ui.f.cmd = '1';
  if (ui.page === 'offres' && x.has('cat')) ui.f.cat = CATS[x.get('cat')] ? x.get('cat') : '';
  moving = true; const back = hMark(), to = back ? ys[hAt] || 0 : 0;
  closeDlg(); const same = was === ui.page + '/' + ui.arg, draw = () => { paint(true); if (!same) { scrollTo(0, to); $('#main').focus({preventScroll:true}); } moving = false; };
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
  if ('login' in d) return authDlg(d.login || 'login', 'client', ui.auth && ui.auth.next);
  if (d.signup) { const u = me(); if (u) { location.hash = '#/pro'; return; } return authDlg('signup', d.signup, ui.auth && ui.auth.next); }
  if (d.as) { D.session = d.as; keepDemo(); const n = ui.auth && ui.auth.next; closeDlg(); if (d.as !== 'd-cli') location.hash = '#/pro'; paint(true); if (n && d.as === 'd-cli') offerDlg(n.id, n.n, n.more); return; }
  if ('demo' in d) { e.preventDefault(); location.href = location.pathname + '?demo' + (ui.page ? location.hash : ''); return; }
  if ('real' in d) { if (NET.demo) return NET.mode('real'); location.href = location.pathname + location.hash; return; }
  if ('out' in d) { if (DEMO) { D.session = null; keepDemo(); } else { await NET.signOut(); D = blank(); dSig = ''; netMsg = ''; pull(); } ui.auth = null; location.hash = '#/'; paint(true); return toast('Tu es déconnecté.'); }
  if ('share' in d) { const url = location.href.split('?')[0].split('#')[0] + location.hash; if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({title:document.title, url}).catch(() => {}); try { await navigator.clipboard.writeText(url); toast('Lien copié.'); } catch (x) { dlg(`<h2>Lien à partager</h2><p style="margin-top:10px;overflow-wrap:anywhere">${esc(url)}</p>`); } return; }
  if ('push' in d) { t.disabled = true; try { await (d.push ? NET.pushOn() : NET.pushOff()); toast(d.push ? 'Notifications activées.' : 'Notifications arrêtées.'); } catch (x) { toast(x.message); } ui.push = ''; return pushLook(); }
  if (d.cancel) { if (t.dataset.sure) return go(t, mates(D.res.find(r => r.id === d.cancel)).map(r => ({o:'cancel', id:r.id})), D.res.find(r => r.id === d.cancel).abo ? 'Cette semaine est reportée : elle reste payée.' : 'Réservation annulée. Rien n\'a été prélevé.').then(ok => { if (ok && $('[data-fi]')) closeDlg(); }); t.dataset.sure = 1; t.textContent = 'Confirmer l\'annulation'; return; }
  if (d.receipt) return receipt(d.receipt); if (d.rate) return rateDlg(d.rate);
  if ('papier' in d) { t.disabled = true; papier(cur(), d.papier).catch(e => toast(e.message)).finally(() => { t.disabled = false; }); return; }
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
  } else if (k === 'prof') { document.activeElement.blur(); const v = PROFIL.read($('.pfe')); go(b, {o:'me', p:{name:v.name, quarter:v.quarter, g:{...gOf(), av:v.av, carte:v.carte}}}, 'Profil enregistré.').then(ok => { if (ok) { ui.dirty = false; paint(true); } }); }
  else if (k === 'rate') { const id = f.dataset.id; if (await go(b, {o:'review', id:uid(), p:{resId:id, stars:+f.querySelector('[name=r-s]:checked').value, tags:[], text:$('#r-t').value.trim()}}, 'Merci, ton avis est publié.')) closeDlg(); }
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
  if (DEMO) { let s = null; try { s = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch (e) {} D = s && s.day === today() && s.D && s.D.weekly ? s.D : {...demoData(), session:s && s.D ? s.D.session : null}; if (!D.session && inApp() && location.hash.startsWith('#/pro')) D.session = 'd-pro'; keepDemo(); }
  addEventListener('hashchange', route); route();
  /* Position déjà autorisée : on la remet à jour sans rien demander */
  if (navigator.permissions && (!ui.pos || ui.posName === 'Ma position')) navigator.permissions.query({name:'geolocation'}).then(p => { if (p.state === 'granted') locate(true); }).catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.vd === 'inbox') location.hash = '#/compte/msg'; if (e.data && e.data.vd === 'pro') location.hash = '#/pro'; });
  if (DEMO) { addEventListener('storage', e => { if (e.key === DEMO_KEY && e.newValue) { D = JSON.parse(e.newValue).D; if (ui.page === 'aide') AIDE.live(); paint(); } }); setInterval(() => paint(), 60000); return; }
  NET.start({state:() => D, applied:() => { netMsg = ''; const s = JSON.stringify([D.shops, D.offers, D.res, D.reviews, D.issues, D.scheds, D.users, D.settings, D.weekly, D.abos, D.losses, D.fid, D.tickets, Object.keys(D.photos || {}).length]); if (s !== dSig) { dSig = s; if (ui.page === 'aide') AIDE.live(); paint(); } }, refused:l => toast(l[0].msg), status:chrome, failed:e => { netMsg = e.code === 'net' ? '' : e.message; if (!me()) paint(); }, out:m => { D = blank(); dSig = ''; pull(); paint(true); if (m) toast(m); }});
  if (!NET.gBack) { const n = NET.gNote; if (n) toast(n); if (!NET.user) NET.gAsk().then(ch => { if (ch && ENTREE.step) ENTREE.draw(); }); if (NET.link === 'recovery') entree({step:'newpw', mode:'login', mail:(NET.user || {}).email}); }
  else NET.gBack.then(g => { if (!g) return; ui.auth = {role:g.role}; if (g.back) location.hash = g.back; entree({step:'rules', mode:'google', role:g.role, name:g.name}); });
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
