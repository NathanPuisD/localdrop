/* Hopdurab, ce que le site partage avec l'app : allergies, problèmes, tournée, calendrier, niveau et badges, objectif, parrainage,
   réglages, gestion du compte. Côté commerçant : problèmes signalés, remise en vente et guide de démarrage. */
Object.assign(IC, {cal:I('M4 6h16v14H4zM4 11h16M8 3v5M16 3v5'), nav:I('M20 4L4 11l7 2 2 7z'), warn:I('M12 4l9 16H3zM12 10v4M12 17v.5'), ok:I('M5 12.5l4.5 4.5L19 7')});
const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const jput = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
function saveFile(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
/* Feuille de partage sur téléphone, copie ou téléchargement sinon */
async function shareIt(o, text) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches && (!o.files || navigator.canShare && navigator.canShare({files:o.files}))) { try { await navigator.share(o); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  if (o.files) return saveFile(o.files[0], o.files[0].name);
  try { await navigator.clipboard.writeText(text); toast('Message copié : colle-le dans une conversation.'); } catch (e) { dlg(`<h2>Message à partager</h2><p style="margin-top:10px;overflow-wrap:anywhere" data-nt>${esc(text)}</p>`); }
}

/* ---------- Mes allergies ----------
   Une donnée de santé : elle reste dans ce navigateur et n'est jamais envoyée. L'app range les siennes sur le même appareil. */
const ALK = 'voisidrop.site.al'; let alMemo = {u:''};
function myAl() {
  const u = me(); if (!u) return []; if (alMemo.u === u.id) return alMemo.l;
  const own = jget(ALK, {})[u.id], app = ['voisidrop.online', 'localdrop.v1'].map(k => (jget(k, {}).al || {})[u.id]).find(Array.isArray);
  alMemo = {u:u.id, l:(own || app || []).filter(k => ALLERG[k])}; return alMemo.l;
}
const bad = o => (o.allerg || []).filter(k => myAl().includes(k)), alNames = l => l.map(k => VDL.t(ALLERG[k])).join(', ');
const alTag = o => { const b = bad(o); return b.length ? `<span class="alt">${IC.warn}<span><span>Contient :</span> <span data-nt>${esc(alNames(b))}</span></span></span>` : ''; };
const alNote = o => { const b = bad(o); return b.length ? `<div class="wrn">${IC.warn}<div><b>Attention à tes allergies</b><p><span>Contient :</span> <span data-nt>${esc(alNames(b))}</span></p></div></div>` : myAl().length && !o.allerg ? `<div class="wrn">${IC.warn}<div><b>Allergènes non indiqués</b><p>Demande au commerçant avant de réserver.</p></div></div>` : ''; };

/* ---------- Ticket en direct ---------- */
const secs = t => +t.slice(0, 2) * 3600 + +t.slice(3, 5) * 60, nowS = () => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); };
function countOf(r) {
  const n = nowS(), a = secs(r.from), z = secs(r.to), c = new Date(r.created), s0 = ymd(c) === today() ? c.getHours() * 3600 + c.getMinutes() * 60 : 0, k = n < a ? 'wait' : n < z ? 'open' : 'end', s = k === 'wait' ? a - n : k === 'open' ? z - n : 0;
  return {k, l:{wait:'Retrait dans', open:'Retrait ouvert, encore', end:'Créneau terminé'}[k], t:k === 'end' ? '' : s >= 3600 ? dur(Math.ceil(s / 60)) : `${p2(Math.floor(s / 60))}:${p2(s % 60)}`, p:k === 'wait' ? Math.max(.03, 1 - s / Math.max(60, a - s0)) : k === 'open' ? s / Math.max(60, z - a) : 0};
}
const cdBox = r => r.date === today() && r.from ? `<div class="cd" data-cd="${esc(r.id)}"><span></span> <b data-nt role="timer"></b><i><u></u></i></div>` : '';
function tick() {
  let flip = false;
  $$('[data-cd]').forEach(e => {
    const r = D.res.find(x => x.id === e.dataset.cd); if (!r) return; const c = countOf(r);
    if (e.dataset.k !== c.k) { if (e.dataset.k) flip = true; e.dataset.k = c.k; e.children[0].textContent = c.l; }
    e.children[1].textContent = c.t; e.querySelector('u').style.width = c.p * 100 + '%';
  });
  if (flip) paint();
}
setInterval(() => document.hidden || tick(), 1000);
/* Un ticket vient d'apparaître : on le remplit tout de suite */
new MutationObserver(l => { if (l.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('[data-cd]') || n.querySelector('[data-cd]'))))) tick(); }).observe(document.body, {childList:true, subtree:true});

/* ---------- Calendrier ---------- */
function icsOf(r) {
  const s = shopOf(r.shopId) || {name:'Commerce', addr:''}, x = v => String(v).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'), at = h => r.date.replace(/-/g, '') + 'T' + h.replace(':', '') + '00', T = VDL.t;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hopdurab//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${r.id}@voisidrop`, 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), 'DTSTART:' + at(r.from), 'DTEND:' + at(r.to),
    'SUMMARY:' + x(`${T('Retrait Hopdurab')} : ${s.name}`), 'LOCATION:' + x(s.addr), 'DESCRIPTION:' + x(`${mates(r).map(y => `${y.qty} × ${T(y.title)}`).join(', ')}. ${T('Code de retrait')} : ${r.code}${s.note ? '\n' + s.note : ''}`),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT15M', 'DESCRIPTION:' + x(T('Retrait Hopdurab')), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

/* ---------- Un problème avec un panier ---------- */
const WHY = {closed:'Commerce fermé', wrong:'Panier non conforme', bad:'Produit abîmé ou périmé', allerg:'Allergène non signalé', other:'Autre problème'};
const issueOf = r => (D.issues || []).find(i => i.resId === r.id);
const canIssue = r => !issueOf(r) && !!r.pay && (r.status === 'pending' ? r.date < today() || r.date === today() && hmNow() >= r.from : ['done', 'noshow'].includes(r.status) && r.pay.status === 'captured' && Date.now() - (r.doneAt || r.pay.capturedAt || r.created) < 1728e5);
const issueBtn = (r, name) => canIssue(r) ? `<button class="ln" data-issue="${esc(r.id)}">Un problème ?</button>${name ? ` <span class="m">${esc(r.title)}</span>` : ''}` : '';
const issueTag = r => { const i = issueOf(r); return i ? `<span class="tag ${{open:'', refunded:'ok', refused:'ko'}[i.status]}">${{open:'Problème en cours d\'examen', refunded:'Problème réglé : remboursé', refused:'Demande refusée'}[i.status]}</span>` : ''; };
function issueDlg(id) {
  const r = D.res.find(x => x.id === id); if (!r || !canIssue(r)) return toast('Cette réservation ne peut plus être signalée.'); ui.iss = {id, photo:null};
  dlg(`<h2>Signaler un problème</h2><p class="m" style="margin:6px 0 18px"><span>${r.qty} × ${esc(r.title)}</span>, <span data-nt>${esc(shopName(r.shopId))}</span></p><form data-f="issue" class="stack" style="gap:18px" novalidate>
    <div class="days" role="radiogroup" aria-label="Type de problème">${Object.entries(WHY).map(([k, l]) => `<label><input type="radio" name="why" value="${k}"><span>${l}</span></label>`).join('')}</div>
    <label>Explique en quelques mots<textarea id="is-t" maxlength="300" placeholder="Ce qui s'est passé"></textarea></label><label>Photo (facultatif)<input type="file" id="is-p" accept="image/*"></label><img id="is-i" class="isi" alt="Photo du problème" hidden>
    <p class="m">Le commerce ou Hopdurab examine ta demande. Si elle est acceptée, tu récupères ${eur(r.pay.amount)}.</p><p class="err" id="isE" role="alert"></p><button class="b">Envoyer la demande</button></form>`);
}
async function issueSend(f, b) {
  const w = (f.querySelector('[name=why]:checked') || {}).value, t = $('#is-t').value.trim(), e = $('#isE'), i = ui.iss, m = !w ? 'Choisis le type de problème.' : w === 'other' && !t ? 'Explique le problème en quelques mots.' : '';
  e.textContent = m; if (m) return;
  const id = uid(); if (await go(b, {o:'issue', id, photo:i.photo || undefined, p:{resId:i.id, reason:w, text:t, photo:i.photo ? 'p' + id : null}}, 'Demande envoyée.')) { closeDlg(); paint(true); }
}
/* Côté commerçant */
const openIss = s => (D.issues || []).filter(i => i.status === 'open' && i.shopId === s.id);
const issuesBox = s => { const l = openIss(s); return l.length ? `<h2>Problèmes signalés</h2><div class="isl">${l.map(i => { const r = D.res.find(x => x.id === i.resId); return r ? `<div class="is1">${i.photo && D.photos[i.photo] ? `<img class="isi" src="${esc(D.photos[i.photo])}" alt="Photo du problème">` : ''}<div><h3>${WHY[i.reason]}</h3><p class="m"><span data-nt>${esc(cli(i.userId))}, ${esc(r.code)}</span> · <span>${r.qty} × ${esc(r.title)}</span></p>${i.text ? `<p data-nt>${esc(i.text)}</p>` : ''}<div class="row"><button class="b sm" data-issok="${esc(i.id)}">Rembourser ${eur(r.pay.amount)}</button><span class="m">Si tu n'es pas d'accord, ne fais rien : Hopdurab tranchera.</span></div></div></div>` : ''; }).join('')}</div>` : ''; };

/* ---------- Comme la dernière fois ---------- */
const same0 = s => String(s).trim().toLowerCase();
function lastTimes() {
  const t = tonight(), l = myRes(), seen = new Set(), out = [];
  l.filter(r => r.status === 'done').forEach(r => { const k = r.shopId + '|' + same0(r.title); if (seen.has(k)) return; seen.add(k); const o = t.find(x => x.shopId === r.shopId && same0(x.title) === same0(r.title)); if (o && !l.some(p => p.status === 'pending' && p.offerId === o.id)) out.push(o); });
  return out.slice(0, 4);
}
/* Commerçant : les paniers de son dernier soir de vente, sans ceux déjà en ligne */
function lastBatch(s) {
  const key = o => o.title + '|' + o.price, on = o => o.date === today() && o.to > hmNow(), mine = D.offers.filter(o => o.shopId === s.id && !isCmd(o)), live = new Set(mine.filter(on).map(key)), old = mine.filter(o => !on(o)).sort((a, b) => b.date.localeCompare(a.date)), seen = new Set();
  return old.filter(o => { const k = key(o); if (o.date !== old[0].date || seen.has(k) || live.has(k)) return false; seen.add(k); return true; });
}
/* « Comme hier » : tout le dernier soir en un geste, quantités réglables. Une date écrite sur le produit est à redire. */
const redoN = o => (ui.redo || {})[o.id] ?? (o.qty0 || o.qty || 1), askDate = o => VDFRAIS.dated((o.fresh || {}).k) || !(o.fresh || {}).k && ['bouch', 'epic'].includes(o.cat);
const redoLate = s => { const w = newRow(s); return secs(w.to) - Math.max(secs(w.from), nowS()) < 900; };
const redoBox = s => { const l = isClosed(s) || redoLate(s) ? [] : lastBatch(s); return l.length ? `<div class="redo rd2"><div><h3>${l[0].date === ago(1) ? 'Comme hier ?' : 'Comme la dernière fois ?'}</h3>${l.map(o => `<div class="rdl"><span><b data-nt>${esc(o.title)}</b> <span class="m">${eur(o.price)}</span></span><span class="q"><button data-rdq="${esc(o.id)}:-1" aria-label="Un de moins">−</button><b>${redoN(o)}</b><button data-rdq="${esc(o.id)}:1" aria-label="Un de plus">+</button></span></div>`).join('')}</div><button class="b" data-redo>Tout remettre en vente ce soir</button></div>` : ''; };
function redo(btn, s) {
  const w = newRow(s), l = lastBatch(s).filter(o => redoN(o) > 0); if (!l.length) return toast('Mets au moins un panier.'); if (redoLate(s)) return toast('Trop tard pour republier aujourd\'hui, réessaie demain.');
  const ask = l.filter(askDate); if (ask.length && !ui.redoOk) return redoDlg(ask);
  const ops = l.map(o => { const id = uid(), ph = o.photo && D.photos[o.photo]; return {o:'offer_new', id, photo:ph || undefined, p:{id, shopId:s.id, cat:o.cat, title:o.title, desc:o.desc || '', old:o.old, price:o.price, qty:redoN(o), from:w.from, to:w.to, tags:o.tags || [], allerg:o.allerg || [], fresh:(ui.redoOk || {})[o.id] || o.fresh || {}, photo:ph ? 'p' + id : null}}; });
  ui.redoOk = null; ui.redo = {}; return go(btn, ops, ops.length > 1 ? `${ops.length} paniers remis en vente.` : '1 panier remis en vente.');
}
const redoDlg = l => dlg(`<h2>Quelle date ce soir ?</h2><p class="m" style="margin:6px 0 16px">La date change à chaque fois : regarde ce qui est écrit sur le produit.</p><form data-f="redo" class="stack">${l.map(o => `<label data-rd="${esc(o.id)}"><span data-nt>${esc(o.title)}</span><input type="date" min="${today()}" required></label>`).join('')}<p class="err" id="rdE" role="alert"></p><button class="b">Remettre en vente</button></form>`);

/* ---------- Guide de démarrage ---------- */
const gset = k => { const u = me(); if (u && u.role === 'merchant' && !(u.g || {})[k]) act({o:'me', p:{g:{...(u.g || {}), [k]:true}}}).catch(() => {}); };
function guide(s) {
  const g = me().g || {}, L = [['fiche', 'Complète ta fiche et tes horaires', g.fiche], ['pub', 'Publie ton premier panier', D.offers.some(o => o.shopId === s.id)], ['scan', 'Valide un retrait avec le code du client', g.scan], ['poster', 'Mets l\'affiche dans ta vitrine', g.poster]], n = L.filter(x => x[2]).length;
  return g.off || n === 4 ? '' : `<div class="gde"><div class="row sp"><h2>Bien démarrer</h2><button class="ln" data-gd="off">Masquer</button></div><div class="gdb" role="progressbar" aria-valuemin="0" aria-valuemax="4" aria-valuenow="${n}" aria-label="Bien démarrer"><i style="width:${n * 25}%"></i></div><ol>${L.map(([k, l, ok], i) => `<li class="${ok ? 'ok' : ''}"><span class="n">${ok ? IC.ok : i + 1}</span><span>${l}</span>${ok ? '' : `<button class="b s sm" data-gd="${k}">Commencer</button>`}</li>`).join('')}</ol></div>`;
}

/* ---------- Tournée : tous les retraits du jour, dans le meilleur ordre ---------- */
const MODES = {foot:{l:'À pied', a:'walking', g:'walking', d:'w', v:1.3}, bike:{l:'Vélo', a:'cycling', g:'bicycling', d:'b', v:4}, car:{l:'Voiture', a:'driving', g:'driving', d:'d', v:6}};
const APPLE = /iphone|ipad|ipod|macintosh/i.test(navigator.userAgent), gpsApp = () => ['apple', 'google'].includes(VDL.set.gps) ? VDL.set.gps : APPLE ? 'apple' : 'google', wayOf = () => MODES[VDL.set.move] ? VDL.set.move : 'foot';
const placeQ = s => encodeURIComponent(s.lat != null ? (+s.lat).toFixed(6) + ',' + (+s.lng).toFixed(6) : s.addr);
function gpsUrl(l, mode = wayOf(), app = gpsApp()) {
  const M = MODES[mode], z = l.at(-1), w = l.slice(0, -1);
  if (app === 'apple') return w.length ? `https://maps.apple.com/directions?${w.map(s => 'waypoint=' + placeQ(s)).join('&')}&destination=${placeQ(z)}&mode=${M.a}` : `https://maps.apple.com/?daddr=${placeQ(z)}&dirflg=${M.d}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${placeQ(z)}${w.length ? '&waypoints=' + w.map(placeQ).join('%7C') : ''}&travelmode=${M.g}`;
}
function myStops() {
  const out = [];
  myRes().filter(r => r.status === 'pending' && r.date === today() && r.to > hmNow()).forEach(r => { const s = shopOf(r.shopId); if (!s) return; const e = out.find(x => x.shop.id === s.id && x.from < r.to && r.from < x.to); if (e) { e.from = e.from > r.from ? e.from : r.from; e.to = e.to < r.to ? e.to : r.to; e.res.push(r); } else out.push({shop:s, from:r.from, to:r.to, res:[r]}); });
  return out.sort((a, b) => a.to.localeCompare(b.to));
}
/* D'abord arriver avant la fin de chaque créneau, puis finir le plus tôt, puis faire le moins de route */
function bestOrder(M, stops, start) {
  const A = stops.map(s => secs(s.from)), Z = stops.map(s => secs(s.to)), t0 = nowS(), STOP = 180;
  const run = ord => { let t = t0, trav = 0, late = 0; const at = ord.map((i, k) => { const d = k ? M[ord[k - 1] + start][i + start] : start ? M[0][i + 1] : 0; trav += d; const arr = t + d, l = arr > Z[i]; if (l) late++; const g = Math.max(arr, A[i]); t = g + STOP; return {i, arr, at:g, late:l}; }); return {ord, late, end:t - STOP, trav, at}; };
  const less = (a, b) => !b || a.late < b.late || a.late === b.late && (a.end < b.end - 30 || Math.abs(a.end - b.end) <= 30 && a.trav < b.trav);
  if (stops.length > 7) return run([...stops.keys()]); let best = null;
  (function deep(ord, rest) { if (!rest.length) { const r = run(ord); if (less(r, best)) best = r; return; } rest.forEach(i => deep([...ord, i], rest.filter(x => x !== i))); })([], [...stops.keys()]);
  return best;
}
const askJson = async u => { const r = await fetch(u, {signal:AbortSignal.timeout(7000)}); if (!r.ok) throw new Error('route'); return r.json(); };
const OSRM = 'https://routing.openstreetmap.de/routed-', startPos = () => ['Ma position', 'Maison', 'Travail'].includes(ui.posName) ? ui.pos : null;
async function tourCalc() {
  const st = myStops().filter(x => x.shop.lat != null), from = startPos(), mode = wayOf(), sig = JSON.stringify([mode, from, st.map(x => [x.shop.id, x.from, x.to])]);
  if (!st.length) return; if (ui.rt && ui.rt.sig === sig) return tourMap();
  const R = ui.rt = {sig, stops:st, from}, pts = [...from ? [from] : [], ...st.map(x => [x.shop.lat, x.shop.lng])], n0 = from ? 1 : 0, ll = l => l.map(p => (+p[1]).toFixed(5) + ',' + (+p[0]).toFixed(5)).join(';'); let M, far;
  try { const j = pts.length > 1 ? await askJson(`${OSRM}${mode}/table/v1/driving/${ll(pts)}?annotations=duration,distance`) : {durations:[[0]], distances:[[0]]}; M = j.durations; far = j.distances; if (!M || M.some(r => r.some(x => x === null))) throw 0; }
  catch (e) { R.approx = true; far = pts.map(a => pts.map(b => hav(a, b) * 1.3)); M = far.map(r => r.map(x => x / MODES[mode].v)); }
  if (ui.rt !== R) return;
  R.best = bestOrder(M, st, n0); const ord = [...from ? [0] : [], ...R.best.ord.map(i => i + n0)]; R.dist = ord.slice(1).reduce((t, x, k) => t + far[ord[k]][x], 0); R.path = R.geo = ord.map(i => pts[i]);
  if (ui.page === 'tournee') paint(true);
  if (R.approx || R.path.length < 2) return;
  try { const j = await askJson(`${OSRM}${mode}/route/v1/driving/${ll(R.path)}?overview=full&geometries=geojson`); R.geo = j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]); if (ui.rt === R && ui.page === 'tournee') tourMap(); } catch (e) {}
}
const tourMap = () => { const R = ui.rt; if (R && R.best) mapIn('tour', '#tmap', (map, lay, m) => {
  if (R.geo.length > 1) { L.polyline(R.geo, {color:'#fff', weight:9, opacity:.9}).addTo(lay); L.polyline(R.geo, {color:'#123a2a', weight:5, lineCap:'round', dashArray:R.approx ? '2 9' : null}).addTo(lay); }
  R.best.at.forEach((a, k) => { const s = R.stops[a.i].shop; L.marker([s.lat, s.lng], {icon:pin(k + 1), title:s.name}).addTo(lay); });
  if (R.from) L.circleMarker(R.from, {radius:8, color:'#fff', weight:3, fillColor:'#1a6fd6', fillOpacity:1}).addTo(lay);
  if (m.sig !== R.sig) { m.sig = R.sig; map.fitBounds(L.latLngBounds([...R.geo, ...R.path]).pad(.15), {maxZoom:17, animate:false}); }
}); };
const hmS = s => { s = Math.min(86340, s); return `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s % 3600 / 60))}`; };
PAGES.tournee = {t:'Ma tournée', html:() => {
  if (!me()) return gate('Ma tournée', 'Connecte-toi pour voir tes retraits du jour.');
  const st = myStops(); if (!st.length) return '<section class="wrap"><div class="empty">' + CAROTTE.svg('dodo') + '<h3>Rien à retirer</h3><a class="b" href="#/offres">Voir les offres du soir</a></div></section>';
  const R = ui.rt, b = R && R.best, m = wayOf(), l = b ? b.at.map(a => R.stops[a.i]) : [], early = b ? b.at[0].at - b.at[0].arr : 0, ids = x => x.flatMap(y => y.res.map(r => esc(r.id))).join(',');
  return `<div class="wrap tour"><div><h1>${st.length > 1 ? 'Ma tournée' : 'J\'y vais'}</h1><p class="m" style="margin:14px 0 22px">${st.length > 1 ? 'Tous tes retraits du jour, dans l\'ordre le plus rapide.' : 'Le chemin jusqu\'à ton retrait.'}</p><div class="days" role="radiogroup" aria-label="Moyen de transport">${Object.entries(MODES).map(([k, x]) => `<label><input type="radio" name="s-move" value="${k}" ${m === k ? 'checked' : ''}><span>${x.l}</span></label>`).join('')}</div>
    ${startPos() ? '' : `<div class="askp" style="margin:18px 0 0"><p><b>Où es-tu ?</b> <span>Donne ta position pour compter le trajet depuis chez toi.</span></p><button class="b sm" data-geo>${IC.aim}Utiliser ma position</button></div>`}
    ${!b ? '<p style="margin-top:26px" role="status">Je cherche l\'ordre le plus rapide…</p>' : `<div class="kp" style="margin:22px 0 10px"><div><span class="m">Distance</span><div class="num">${km(R.dist)}</div></div><div><span class="m">Trajet</span><div class="num">${dur(Math.max(1, Math.round(b.trav / 60)))}</div></div><div><span class="m">Dernier retrait</span><div class="num">${hmS(b.end)}</div></div></div>
      ${early > 120 && R.from ? `<p><b>Pars vers ${hmS(nowS() + early)} pour arriver dès l'ouverture du premier retrait.</b></p>` : ''}
      <ol class="stp">${b.at.map((a, k) => { const s = R.stops[a.i]; return `<li><span class="n">${k + 1}</span><div><h3 data-nt>${esc(s.shop.name)}</h3><p class="m"><span>Retrait de ${esc(s.from)} à ${esc(s.to)}</span> · <span>Arrivée vers ${hmS(a.at)}</span></p>${a.late ? '<span class="tag ko">Trop juste pour ce créneau</span>' : ''}<p class="m">${s.res.map(r => `<b data-nt>${esc(r.code)}</b> <span>${r.qty} × ${esc(r.title)}</span>`).join('<br>')}</p></div><a class="b s sm" target="_blank" rel="noopener" data-going="${ids([s])}" href="${gpsUrl([s.shop], m)}">GPS</a></li>`; }).join('')}</ol>
      <div class="row"><a class="b" target="_blank" rel="noopener" data-going="${ids(l)}" href="${gpsUrl(l.map(x => x.shop), m)}">${IC.nav}Lancer le GPS</a></div><p class="m" style="margin-top:14px">${R.approx ? 'Temps estimé à vol d\'oiseau : pas de connexion au calcul de trajet.' : 'Trajet calculé avec OpenStreetMap.'}</p>`}</div><div class="mapslot" id="tmap"></div></div>`; }, after:tourCalc};
const tourBtn = () => { const n = myStops().length; return n ? `<a class="b sm" href="#/tournee">${IC.nav}${n > 1 ? `Itinéraire pour mes ${n} retraits` : 'Voir le trajet'}</a>` : ''; };

/* ---------- Niveau, badges, objectif et impact : mêmes règles que l'app ---------- */
const LEVELS = [[0, 'Nouveau sauveur'], [1, 'Sauveur débutant'], [5, 'Sauveur confirmé'], [10, 'Héros anti-gaspi'], [25, 'Légende du quartier']];
const BADGE = {
  first:'<path d="M14 20h20l-2 18H16z" fill="#fff"/><path d="M19 20v-3a5 5 0 0 1 10 0v3" fill="none" stroke="#123a2a" stroke-width="2.4" stroke-linecap="round"/><path d="M20 29l3 3 6-6" fill="none" stroke="#123a2a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  explorer:'<circle cx="24" cy="24" r="12" fill="#fff"/><path d="M24 14l4 10-4 10-4-10z" fill="#123a2a"/><path d="M24 14l4 10h-8z" fill="#e5533c"/><circle cx="24" cy="24" r="2" fill="#fff"/>',
  loyal:'<path d="M24 36c-9-6-12-11-10-15 2-4 7-4 10 0 3-4 8-4 10 0 2 4-1 9-10 15z" fill="#fff"/><path d="M10 15l3 2M38 15l-3 2M24 8v4" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
  night:'<path d="M29 12a12 12 0 1 0 8 19 10 10 0 0 1-8-19z" fill="#fff"/><circle cx="16" cy="15" r="1.6" fill="#fff"/><circle cx="35" cy="12" r="1.2" fill="#fff"/><circle cx="12" cy="27" r="1.2" fill="#fff"/>',
  saver:'<ellipse cx="24" cy="31" rx="10" ry="3.4" fill="#fff" opacity=".7"/><ellipse cx="24" cy="26" rx="10" ry="3.4" fill="#fff" opacity=".85"/><ellipse cx="24" cy="21" rx="10" ry="3.4" fill="#fff"/><path d="M22 17.5h5" stroke="#123a2a" stroke-width="1.6" stroke-linecap="round"/>',
  kg:'<path d="M15 20h18l3 16H12z" fill="#fff"/><circle cx="24" cy="16" r="3" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M18 27h12M18 31h8" stroke="#123a2a" stroke-width="2.2" stroke-linecap="round"/>',
  regular:'<path d="M13 22l11-9 11 9v13H13z" fill="#fff"/><rect x="21" y="27" width="6" height="8" fill="#123a2a"/><path d="M24 22.5c-2.4-1.6-3-3-2.4-4 .5-.9 1.7-.9 2.4 0 .7-.9 1.9-.9 2.4 0 .6 1-.1 2.4-2.4 4z" fill="#e5533c"/>',
  critic:'<path d="M12 14h24a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H22l-6 5v-5h-4a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2z" fill="#fff"/><path d="M24 17l1.8 3.7 4 .5-3 2.8.8 4-3.6-2-3.6 2 .8-4-3-2.8 4-.5z" fill="#ffb9c8"/>',
  amb:'<path d="M12 21v7h5l12 7V14l-12 7z" fill="#fff"/><path d="M17 28l2 8h4l-2-6" fill="#123a2a"/><path d="M33 19q4 5 0 11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'
};
const addUp = (l, f) => l.reduce((t, r) => t + f(r), 0), spare = r => (r.old - r.price) * r.qty;
const impact = () => { const l = myRes().filter(r => r.status !== 'cancelled'), kg = addUp(l, r => r.qty) * .3; return {l, n:l.length, kg, co2:kg * 2.5, eur:addUp(l, spare), month:l.filter(r => r.date.slice(0, 7) === today().slice(0, 7)).length}; };
const refs = u => DEMO ? D.users.filter(x => x.refBy === u.id).length : u.refs || 0;
function badges(k) {
  const per = {}, u = me(); k.l.forEach(r => { per[r.shopId] = (per[r.shopId] || 0) + 1; });
  return [['Premier panier', 'Réserver une fois', k.n >= 1, '#e8a800', 'first'], ['Explorateur', '3 commerces différents', Object.keys(per).length >= 3, '#5fa83a', 'explorer'], ['Fidèle', '3 paniers au même endroit', Math.max(0, ...Object.values(per)) >= 3, '#e06b93', 'loyal'], ['Oiseau de nuit', 'Réserver après 21 h', k.l.some(r => new Date(r.created).getHours() >= 21), '#5b6fd6', 'night'],
    ['Économe', '20 € économisés', k.eur >= 20, '#e0892b', 'saver'], ['5 kg sauvés', 'Sauver 5 kg', k.kg >= 5, '#2fa66a', 'kg'], ['Habitué', 'Suivre 3 commerces', (u.favs || []).length >= 3, '#e5533c', 'regular'], ['Critique', 'Laisser 3 avis', D.reviews.filter(v => v.userId === u.id).length >= 3, '#9a6bd6', 'critic'], ['Ambassadeur', 'Parrainer un ami', refs(u) >= 1, '#2b9fb8', 'amb']];
}
accView.eco = () => {
  const u = me(), k = impact(), i = LEVELS.findLastIndex(x => k.n >= x[0]), nx = LEVELS[i + 1], pr = nx ? (k.n - LEVELS[i][0]) / (nx[0] - LEVELS[i][0]) : 1, C = 2 * Math.PI * 42, goal = u.goal || 4, B = badges(k), dec1 = v => v.toFixed(1).replace('.', ',');
  const ms = [...Array(6)].map((_, j) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + j); return ymd(d).slice(0, 7); }), v = ms.map(m => addUp(k.l.filter(r => r.date.startsWith(m)), spare)), mx = Math.max(...v, 1), miss = nx ? nx[0] - k.n : 0, gl = goal - k.month;
  return `${JARDIN.card()}<p style="margin:0 0 22px"><button class="b s" data-impact>${IC.share}Partager mon potager</button></p><div class="lv2"><div class="lvl"><div class="ring" role="img" aria-label="Niveau ${i + 1}, ${Math.round(pr * 100)} % vers le suivant"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42"/><circle class="f" cx="50" cy="50" r="42" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pr)).toFixed(1)}"/></svg><div><small>Niveau</small><b>${i + 1}</b></div></div><div><h2>${LEVELS[i][1]}</h2><p>${!nx ? 'Niveau maximum atteint, bravo !' : miss > 1 ? `Encore ${miss} paniers pour le niveau suivant.` : 'Encore 1 panier pour le niveau suivant.'}</p></div></div>
    <div class="goal"><h3>Objectif du mois</h3><div class="num">${k.month} / ${goal}</div><div class="gdb" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(goal, k.month)}" aria-label="Objectif du mois"><i style="width:${Math.min(1, k.month / goal) * 100}%"></i></div><div class="row sp"><span>${gl <= 0 ? 'Objectif atteint, bravo !' : gl > 1 ? `Encore ${gl} paniers à sauver` : 'Encore 1 panier à sauver'}</span><span class="q"><button data-goal="-1" aria-label="Baisser l'objectif" ${goal <= 1 ? 'disabled' : ''}>−</button><b>${goal}</b><button data-goal="1" aria-label="Augmenter l'objectif" ${goal >= 30 ? 'disabled' : ''}>+</button></span></div></div></div>
    <div class="kp"><div><span class="m">Économisé en tout</span><div class="num">${eur(k.eur)}</div></div><div><span class="m">Paniers sauvés</span><div class="num">${k.n}</div></div><div><span class="m">Nourriture sauvée</span><div class="num">≈ ${dec1(k.kg)} kg</div></div><div><span class="m">CO₂ évité</span><div class="num">≈ ${dec1(k.co2)} kg</div></div></div>
    <div class="row sp"><h2>Badges</h2><span class="m">${B.filter(x => x[2]).length} sur ${B.length}</span></div><div class="bdgs">${B.map(([t, d, on, c, a]) => `<div class="${on ? '' : 'lock'}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${on ? c : '#8fa396'}"/>${BADGE[a]}</svg><b>${t}</b><span class="m">${d}</span></div>`).join('')}</div>
    <h2 style="margin:40px 0 14px">Économies par mois</h2><div class="hb">${ms.map((m, j) => `<span>${cap(dfr(m + '-15', {month:'long'}))}</span><i style="width:${v[j] / mx * 100}%"></i><b>${eur(v[j])}</b>`).join('')}</div><p class="m" style="margin-top:18px">Le poids et le CO₂ sont des estimations : 0,3 kg par panier et 2,5 kg de CO₂ par kilo de nourriture.</p>`;
};
/* Un commerce par panier, du plus ancien au plus récent */
const gardenOf = k => [...k.l].sort((a, b) => a.created - b.created).map(catR);
/* Le jardin (jardin.js) : ce que le site lui prête */
JARDIN.init({
  get lang() { return VDL.code; }, id:() => (me() || {}).id || '', list:() => gardenOf(impact()), prefs:() => ((me() || {}).g || {}).j,
  shops:() => { const m = new Map(); impact().l.forEach(r => { const x = m.get(r.shopId) || {cat:catR(r), name:(shopOf(r.shopId) || {}).name || '', n:0}; x.n++; m.set(r.shopId, x); }); return [...m.values()].sort((a, b) => b.n - a.n); },
  save:j => gPut(null, {j}), net:async () => DEMO ? JARDIN.demo() : NET.call('vd_garden'),
  pal:async (act, v) => DEMO ? JARDIN.demoPal(act, v) : NET.call('vd_pal', {act, v}), url:APP_URL, client:() => !!me(), share:x => shareIt({title:'Hopdurab', text:x}, x),
  alerts:() => !(gOf().no || []).includes('j'), setAlerts:on => { const l = (gOf().no || []).filter(x => x !== 'j'); gPut(null, {no:on ? l : [...l, 'j']}); },
  qr:async (e, x) => { try { await lib(CDN + 'qrcode-generator@1.4.4/qrcode.js'); const q = window.qrcode(0, 'M'); q.addData(x); q.make(); e.innerHTML = q.createSvgTag({cellSize:4, margin:0, scalable:true}); } catch (z) { e.textContent = VDL.t('QR code indisponible sans connexion.'); } }
});
/* L'image « Mon impact », dessinée ici */
async function impactImg() {
  const k = impact(); if (!k.n) return toast('Sauve d\'abord ton premier panier.');
  const T = VDL.t, c = document.createElement('canvas'), g = c.getContext('2d'), F = '"Baloo 2",Urbanist,system-ui,sans-serif', im = new Image(), pot = gardenOf(k); c.width = 1080; c.height = 1350;
  try { await document.fonts.load('800 80px "Baloo 2"'); } catch (e) {}
  await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(CAROTTE.potager(pot, LEVELS.findLastIndex(x => k.n >= x[0]), 1000, 380).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="2160" height="821"')); });
  const put = (t, y, z, max, w = 800) => { do { g.font = `${w} ${z}px ${F}`; z -= 2; } while (g.measureText(t).width > max && z > 16); g.fillText(t, 540, y); };
  g.fillStyle = '#dff0d0'; g.fillRect(0, 0, 1080, 1350); g.textAlign = 'center'; g.fillStyle = '#123a2a';
  put(T('J\'ai sauvé'), 150, 84, 960); put(String(pot.length), 450, 330, 900); put(T(pot.length > 1 ? 'paniers de la poubelle' : 'panier de la poubelle'), 550, 70, 960); g.drawImage(im, 0, 600, 1080, 410);
  g.fillStyle = '#a4c979'; g.fillRect(0, 1008, 1080, 342); g.fillStyle = '#123a2a'; g.beginPath(); g.roundRect(90, 1040, 900, 130, 65); g.fill(); g.fillStyle = '#e8f0d9'; put(`≈ ${k.kg.toLocaleString(VDL.loc, {maximumFractionDigits:1})} kg  ·  ${eur(k.eur)} ${T('économisés')}`, 1122, 50, 820, 700);
  g.fillStyle = '#123a2a'; put('Hopdurab', 1255, 76, 900); put(T('Les invendus de ton quartier'), 1310, 36, 900, 600);
  const b = await new Promise(ok => c.toBlob(ok, 'image/png')); ui.img = new File([b], 'mon-impact-hopdurab.png', {type:'image/png'});
  dlg(`<h2>Mon impact</h2><img src="${URL.createObjectURL(b)}" alt="Mon impact" class="imp"><button class="b" data-imgok style="width:100%">${IC.dl}Partager ou enregistrer l'image</button>`);
}

/* ---------- Réglages : gardés dans ce navigateur, ceux de l'app servent de départ ---------- */
const seg = (k, l, opts) => { const c = String(VDL.set[k] || opts[0][0]); return `<div><h3>${l}</h3><div class="days" role="radiogroup" aria-label="${l}">${opts.map(([v, t]) => `<label><input type="radio" name="s-${k}" value="${v}" ${c === v ? 'checked' : ''}><span ${/\d:\d/.test(t) ? 'data-nt' : ''}>${t}</span></label>`).join('')}</div></div>`; };
const setHtml = () => `<div class="sets">${seg('theme', 'Apparence', THEMES)}${seg('motion', 'Animations', MOVES)}${seg('zoom', 'Taille du texte', [['1', 'Normal'], ['1.12', 'Grand'], ['1.25', 'Très grand']])}${seg('clock', 'Heures', [['auto', 'Auto'], ['24', '18:30'], ['12', '6:30 pm']])}${seg('unit', 'Distances', [['auto', 'Auto'], ['km', 'Kilomètres'], ['mi', 'Miles']])}${seg('gps', 'GPS', [['auto', 'Auto'], ['apple', 'Plans'], ['google', 'Google Maps']])}${seg('move', 'Moyen de transport', Object.entries(MODES).map(([k, m]) => [k, m.l]))}<div><h3>Langue</h3><select id="lang2" data-nt aria-label="Langue" style="max-width:260px">${$('#lang').innerHTML}</select></div></div><p class="m" style="margin-top:26px">Ces réglages valent pour ce navigateur.</p>`;
PAGES.reglages = {t:'Réglages', html:() => `<div class="wrap" style="padding-block:34px 60px"><h1 style="margin-bottom:30px">Réglages</h1>${setHtml()}</div>`, after:() => { $('#lang2').value = VDL.code; }};
const zoomSet = () => { const z = +VDL.set.zoom; document.documentElement.style.setProperty('--z', z >= 1 && z <= 1.4 ? z : 1); };

/* ---------- Mon compte : mot de passe, données, suppression ---------- */
const pwDlg = () => DEMO ? toast('Dans la démo, il n\'y a pas de mot de passe.') : dlg(`<h2>${NET.nopw ? 'Choisir un mot de passe' : 'Changer mon mot de passe'}</h2><form data-f="pw" class="stack" style="gap:16px;margin-top:18px" novalidate>${NET.nopw ? '' : fld('a-old', 'Mot de passe actuel', 'type="password" autocomplete="current-password"')}${fld('a-pw', 'Nouveau mot de passe', 'type="password" autocomplete="new-password"', '8 caractères au moins.')}<button class="b">Enregistrer</button></form>${NET.nopw ? '' : '<p class="m" style="margin-top:16px">Tu ne le connais plus ? Déconnecte-toi, puis touche « Mot de passe oublié ? ».</p>'}`);
async function pwSave(b) {
  const free = NET.nopw, o = free ? '' : $('#a-old').value, n = $('#a-pw').value; [...(free ? [] : ['a-old']), 'a-pw'].forEach(i => { $(`#${i}-e`).textContent = ''; });
  if (!free && !o) return authBad('a-old', 'Écris ton mot de passe.'); if (n.length < 8) return authBad('a-pw', 'Il faut au moins 8 caractères.');
  b.disabled = true;
  if (!free) try { await NET.signIn(me().email, o); } catch (e) { b.disabled = false; return authBad('a-old', e.code === 'invalid_credentials' ? 'Ce n\'est pas ton mot de passe actuel.' : e.message); }
  try { await NET.setPw(n); closeDlg(); toast('Mot de passe modifié.'); } catch (e) { authBad('a-pw', e.message); } finally { if (b.isConnected) b.disabled = false; }
}
function myData() {
  const u = me(), {pw, salt, ...compte} = u;
  saveFile(new Blob([JSON.stringify({compte, allergies:myAl(), reservations:D.res.filter(r => r.userId === u.id), avis:D.reviews.filter(v => v.userId === u.id), problemes:(D.issues || []).filter(i => i.userId === u.id), commerces:myShops(), adresses:places()}, null, 2)], {type:'application/json'}), 'hopdurab-mes-donnees.json'); toast('Tes données sont téléchargées.');
}
const delDlg = () => dlg(`<h2>Supprimer mon compte</h2><p style="margin:12px 0">${me().role === 'merchant' ? 'Ton compte sera supprimé et ton commerce ne sera plus visible.' : 'Ton compte sera supprimé.'}</p><p style="margin:12px 0">Les réservations en cours seront annulées et rien ne sera prélevé.</p><p><b>C'est définitif : on ne pourra pas le récupérer.</b></p><form data-f="del" class="stack" style="margin-top:18px"><label class="ck"><input type="checkbox" id="de-ok" required><span>Je comprends que c'est définitif</span></label><div class="row"><button class="b dg">Supprimer définitivement</button><button type="button" class="b s" data-close>Garder mon compte</button></div></form>`);
async function delGo(b) {
  if (!$('#de-ok').checked) return; b.disabled = true; const id = me().id;
  try { if (DEMO) await act({o:'delete'}); else await NET.deleteMe(); } catch (e) { b.disabled = false; return toast(e.message); }
  const a = jget(ALK, {}); delete a[id]; jput(ALK, a); const li = jget(LIEU, {}); delete li[id]; jput(LIEU, li); alMemo = {u:''}; draftOff();
  if (!DEMO) { D = blank(); dSig = ''; netMsg = ''; pull(); } ui.auth = null; closeDlg(); location.hash = '#/'; paint(true); toast('Ton compte a été supprimé.');
}

/* ---------- Gestes ---------- */
window.suiteClick = (d, t) => {
  const s = me() && cur(), yes = () => true;
  if (d.more) { const [id, n] = d.more.split(':'), m = {...ui.o.more}, o = src().offers.find(x => x.id === id), v = Math.min((m[id] || 0) + +n, o ? o.qty : 0); if (v > 0) m[id] = v; else delete m[id]; return yes(offerDlg(ui.o.id, ui.o.n, m)); }
  if (d.ics) { const r = D.res.find(x => x.id === d.ics); if (r) saveFile(new Blob([icsOf(r)], {type:'text/calendar'}), 'retrait-hopdurab.ics'); return true; }
  if (d.going) { const l = d.going.split(',').map(i => D.res.find(r => r.id === i)).filter(r => r && r.status === 'pending' && !r.coming); if (l.length) act(...l.map(r => ({o:'coming', id:r.id, on:true}))).catch(() => {}); return true; }
  if (d.issue) return yes(issueDlg(d.issue));
  if (d.goal) return yes(go(t, {o:'me', p:{goal:Math.max(1, Math.min(30, (me().goal || 4) + +d.goal))}}));
  if ('impact' in d) return yes(impactImg().catch(() => toast('L\'image n\'a pas pu être créée.')));
  if ('imgok' in d) return yes(shareIt({files:[ui.img]}));
  if ('refgo' in d) { const x = `${VDL.t('Rejoins-moi sur Hopdurab : les invendus du quartier à prix cassés.')} ${VDL.t('Mon code')} : ${me().code}. ${APP_URL}`; return yes(shareIt({title:'Hopdurab', text:x}, x)); }
  if ('pw' in d) return yes(pwDlg());
  if ('mydata' in d) return yes(myData());
  if ('del' in d) return yes(delDlg());
  if (!s) return false;
  if (d.issok) { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Confirmer le remboursement'; return true; } return yes(go(t, {o:'issue_ok', id:d.issok}, 'Client remboursé (simulation).')); }
  if (d.rdq) { const [id, n] = d.rdq.split(':'), o = D.offers.find(x => x.id === id); if (o) { ui.redo = {...ui.redo, [id]:Math.max(0, Math.min(99, redoN(o) + +n))}; paint(true); } return true; }
  if ('redo' in d) { ui.redoOk = null; return yes(redo(t, s)); }
  if (d.gd) {
    if (d.gd === 'off') return yes(gset('off'));
    if (d.gd === 'scan') { $('#code').scrollIntoView({behavior:still ? 'auto' : 'smooth', block:'center'}); $('#code').focus({preventScroll:true}); return true; }
    if (d.gd === 'poster') { gset('poster'); dlg(poster(s)); return yes(qrs()); }
    ui.pro.sec = d.gd === 'pub' ? 'publier' : 'fiche'; ui.fi = null; ui.dirty = false; paint(true); scrollTo(0, 0); return true;
  }
  return false;
};
window.suiteSubmit = (k, f, b) => {
  if (k === 'redo') { const m = {}; let e = ''; f.querySelectorAll('[data-rd]').forEach(l => { const o = D.offers.find(x => x.id === l.dataset.rd), old = o.fresh || {}, r = {k:old.k || 'dlc', d:l.querySelector('input').value, n:'', cold:!!old.cold}; e = e || VDFRAIS.bad(r, o.cat, today()); m[o.id] = VDFRAIS.out(r, o.cat); }); $('#rdE').textContent = e; if (!e) { ui.redoOk = m; closeDlg(); redo(b, cur()); } return true; }
  if (k === 'issue') issueSend(f, b); else if (k === 'pw') pwSave(b); else if (k === 'del') delGo(b);
  else if (k === 'ref') { const c = $('#rf').value.trim().toUpperCase(), e = $('#rfE'); e.textContent = c ? '' : 'Entre un code de parrainage.'; if (c) { b.disabled = true; act({o:'ref', code:c}).then(() => { paint(true); toast('Parrainage validé, merci !'); }, x => { e.textContent = x.message; b.disabled = false; }); } }
  else return false;
  return true;
};
window.suiteInput = t => {
  if (t.dataset.mal) { const u = me(), l = $$('[data-mal]:checked').map(x => x.dataset.mal); alMemo = {u:u.id, l}; if (!jput(ALK, {...jget(ALK, {}), [u.id]:l})) toast('Ce navigateur ne garde rien : tes allergies seront oubliées à la fermeture.'); return true; }
  if (t.id === 'is-p') { const f = t.files[0]; if (f) shrink(f).then(u => { ui.iss.photo = u; const i = $('#is-i'); if (i) { i.src = u; i.hidden = false; } }, e => { const x = $('#isE'); if (x) x.textContent = e.message; }); return true; }
  if (t.id === 'lang2') { const l = $('#lang'); l.value = t.value; l.onchange(); return true; }
  if (!/^s-/.test(t.name || '')) return false; const k = t.name.slice(2); VDL.keep(k, t.value);
  if (k === 'zoom') zoomSet(); else if (k === 'move' && ui.page === 'tournee') paint(true); else if (k === 'clock' || k === 'unit') location.reload();
  return true;
};
zoomSet();
