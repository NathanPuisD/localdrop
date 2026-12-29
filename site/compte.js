/* Hopdurab, l'espace client du site : page Mes réservations, menu du compte et Paramètres.
   Ce qui est propre à l'appareil (allergies, adresses, affichage) reste dans ce navigateur. Le reste passe par l'action « me » de la base. */
Object.assign(IC, {user:I('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1-4 4-6 8-6s7 2 8 6'), food:I('M7 3v7a2.5 2.5 0 0 0 5 0V3M9.500 3v18M17 3c-2 2-2 8 0 10v8'), eye:I('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'), lock:I('M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3'), gift:I('M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9c-5 0-5-5-2-5 2 0 2 5 2 5zM12 9c5 0 5-5 2-5-2 0-2 5-2 5z'),
  gear:I('M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'), out:I('M14 4H5v16h9M10 12h11M17 8l4 4-4 4'), home:I('M4 11l8-7 8 7v9H4zM10 20v-6h4v6'), work:I('M4 8h16v11H4zM9 8V5h6v3M4 13h16'), leaf:I('M5 19C4 9 10 4 20 4c0 10-5 16-13 14M5 20c2-5 5-8 9-10'), mail:I('M4 6h16v12H4zM4 7l8 6 8-6'), left:I('M15 5l-7 7 7 7'), right:I('M9 5l7 7-7 7'), dev:I('M4 5h16v11H4zM2 20h20'), tick:I('M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 8v1M14 11.500v1M14 15v1')});

/* ---------- Avatar et préférences rangées dans le compte ---------- */
const AVC = ['#e56736', '#deeac5', '#ffd98a', '#b9dcf2', '#d9c8f5', '#f7c3a0'], AVK = ['', ...Object.keys(CATS)];
const gOf = () => (me() || {}).g || {}, gPut = (btn, p, ok) => go(btn, {o:'me', p:{g:{...gOf(), ...p}}}, ok);
const avRead = u => { const [c, k] = String((u.g || {}).av || '0|').split('|'); return {c:AVC[+c] ? +c : 0, k:AVK.includes(k) ? k : ''}; };
const avatar = (u, big) => { const a = avRead(u); return `<span class="av${big ? ' big' : ''}" style="--c:${AVC[a.c]}" aria-hidden="true" data-nt>${a.k ? art(a.k) : esc((String(u.name || '').trim()[0] || '?').toUpperCase())}</span>`; };

/* ---------- Menu qui s'ouvre sur le prénom ---------- */
const menuHtml = () => {
  const u = me(); if (!u) return ''; const cl = true, n = (u.inbox || []).filter(m => !m.read).length, go1 = (h, i, l, x) => `<a href="${h}" data-menugo>${IC[i]}<span>${l}</span>${x ? `<b>${x}</b>` : ''}</a>`;
  return `<div class="mnh">${avatar(u, 1)}<div><b data-nt>${esc(u.name)}</b><span class="m" data-nt>${esc(u.email)}</span></div></div>
    ${cl ? go1('#/compte', 'user', 'Mon compte') + go1('#/reservations', 'tick', 'Mes réservations') + go1('#/compte/eco', 'leaf', 'Mon impact') + go1('#/compte/fav', 'heart', 'Favoris') + go1('#/compte/alertes', 'bell', 'Alertes') : ''}${go1('#/compte/msg', 'mail', 'Messages', n || '')}
    ${trader(u) || u.role === 'admin' ? '<hr>' + go1('#/pro', 'home', trader(u) ? 'Mon commerce' : 'Ouvrir un commerce') + (u.role === 'admin' ? go1('#/admin', 'lock', 'Administration') : '') : ''}<hr>${go1('#/aide', 'mail', 'Aide')}${go1('#/parametres', 'gear', 'Paramètres')}<button data-menugo data-out>${IC.out}<span>Se déconnecter</span></button>`;
};
const menuBtn = u => `<button class="who" id="who" popovertarget="menu" aria-label="Mon compte">${avatar(u)}<span data-nt>${esc(u.name)}</span>${(u.inbox || []).some(m => !m.read) ? '<i></i>' : ''}</button>`;
{ const m = document.getElementById('menu'); m.addEventListener('click', e => { if (e.target.closest('[data-menugo]')) m.hidePopover(); }); m.addEventListener('beforetoggle', e => { if (e.newState !== 'open') return; m.innerHTML = menuHtml(); const b = $('#who').getBoundingClientRect(), rtl = document.documentElement.dir === 'rtl'; m.style.top = b.bottom + 8 + 'px'; m.style.right = rtl ? 'auto' : Math.max(10, innerWidth - b.right) + 'px'; m.style.left = rtl ? Math.max(10, b.left) + 'px' : 'auto'; }); }

/* ==================== Mes réservations ==================== */
ui.rv = {tab:'', q:'', cat:'', per:'', pr:'', sort:'new', day:'', m:today().slice(0, 7), bil:'all'};
const sum1 = (l, f) => l.reduce((t, r) => t + f(r), 0), clock = t => new Date(t).toLocaleString(VDL.loc, {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'});
const reviewOf = r => D.reviews.find(v => v.resId === r.id), canRate = r => r.status === 'done' && !r.rated && !reviewOf(r) && Date.now() - (r.doneAt || r.created) < 1728e5;
const catR = r => (src().offers.find(o => o.id === r.offerId) || shopOf(r.shopId) || {}).cat || 'trait';
const picR = (r, w = 240) => { const o = src().offers.find(x => x.id === r.offerId); return o && (o.img || o.photo && src().photos[o.photo]) ? photo(o) + '</span>' : cpic(catR(r), w); };
const names = g => g.map(x => `${x.qty} × ${esc(x.title)}`).join(', ');
const paidR = r => ['captured', 'authorized'].includes(r.pay.status) ? r.pay.amount : 0;
const amtR = g => g.every(r => r.pay.status === 'refunded') ? 'Remboursé' : eur(sum1(g, paidR));
const stTag = r => `<span class="tag ${{done:'ok', noshow:'ko', pending:'pk'}[r.status] || ''}">${STEP[r.status]}</span>`;
const resGroups = () => perGrp(myRes()), nextUp = () => resGroups().filter(r => r.status === 'pending').sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from));

/* Suivi : réservé, à retirer, récupéré, noté. Chaque étape dit où on en est. */
function steps(r) {
  const at = r.doneAt ? clock(r.doneAt) : '', slot = `${dfr(r.date)}, de ${r.from} à ${r.to}`, one = ['Réservé', clock(r.created), 'ok'], v = reviewOf(r);
  if (r.status === 'cancelled') return [one, ['Annulé', r.cancelledBy === 'shop' ? 'Par le commerce, rien n\'a été prélevé' : 'Rien n\'a été prélevé', 'ko']];
  if (r.status === 'noshow') return [one, ['À retirer', slot, 'ok'], ['Non retiré', r.pay.status === 'refunded' ? 'Remboursé' : '', 'ko']];
  const done = r.status === 'done';
  return [one, ['À retirer', slot, done ? 'ok' : 'now'], ['Récupéré', at, done ? 'ok' : ''], ['Noté', v ? `${v.stars} sur 5` : canRate(r) ? 'À toi de jouer' : '', v || r.rated ? 'ok' : canRate(r) ? 'now' : '']];
}
const trackR = (r, wide) => `<ol class="${wide ? 'stx' : 'trk'}" aria-label="Suivi">${steps(r).map(([l, s, k]) => `<li class="${k}" ${k === 'now' ? 'aria-current="step"' : ''}><b>${l}</b>${s && !wide ? `<span class="m">${esc(s)}</span>` : ''}</li>`).join('')}</ol>`;

/* « Réserver à nouveau » si le commerce vend ce soir, sinon une alerte */
function again(r) {
  const s = shopOf(r.shopId); if (!s || s.status !== 'active') return '';
  const l = tonight().filter(o => o.shopId === s.id), o = l.find(x => same0(x.title) === same0(r.title));
  if (o || l[0]) return `<button class="b s sm" data-offer="${esc((o || l[0]).id)}">${o ? 'Réserver à nouveau' : 'Voir l\'offre de ce soir'}</button>`;
  const on = awords().includes(s.id); return `<button class="b s sm" data-ralert="${esc(s.id)}" aria-pressed="${on}">${on ? IC.ok + 'Alerte active' : IC.bell + 'M\'alerter'}</button>`;
}
const canCancel = r => r.status === 'pending' && (r.kind === 'cmd' ? before21(r.date) : r.date === today() && hmNow() < r.from);

function nextHtml(r, more) {
  const g = mates(r), s = shopOf(r.shopId);
  return `<div class="nx"><article class="nxt"><div class="nxp">${picR(r, 700)}</div>
    <div class="nxi"><span class="m">Prochain retrait, ${r.date === today() ? 'aujourd\'hui' : r.date === ago(-1) ? 'demain' : dfr(r.date)} de ${esc(r.from)} à ${esc(r.to)}</span><h2>${names(g)}</h2><p><a href="#/commerce/${esc(r.shopId)}" data-nt><b>${esc(shopName(r.shopId))}</b></a><br>${s ? `<span class="m" data-nt>${esc(s.addr)}</span>` : ''}</p>${cdBox(r)}${trackR(r, 1)}
      <div class="row">${s ? `<a class="b sm" target="_blank" rel="noopener" data-going="${g.map(x => esc(x.id)).join(',')}" href="${gpsUrl([s])}">${IC.nav}J'y vais</a>` : ''}<button class="b s sm" data-ics="${esc(r.id)}">${IC.cal}Calendrier</button><button class="ln" data-fiche="${esc(r.id)}">Voir le détail</button></div></div>
    <div class="nxs"><div class="qr" data-qr="VOISIDROP:${esc(r.code)}"></div><span class="code" data-nt>${esc(r.code)}</span><span class="m">Montre ce code au comptoir</span></div></article>
    ${s && s.lat != null ? '<div class="mapslot" id="nmap"></div>' : ''}</div>${more ? `<p style="margin-top:16px">${tourBtn()}</p>` : ''}`;
}
const resRow = r => { const g = mates(r), act1 = canRate(r) ? `<button class="b sm" data-rate="${esc(r.id)}">Noter</button>` : ''; return `<article class="rs"><button class="rsb" data-fiche="${esc(r.id)}">${picR(r)}<span class="rst"><b>${names(g)}</b><span class="m" data-nt>${esc(shopName(r.shopId))}</span><span class="m">${dfr(r.date, {weekday:'short', day:'numeric', month:'long'})}, ${esc(r.from)}</span></span></button><div class="rse"><b class="num">${amtR(g)}</b>${stTag(r)}${g.map(issueTag).find(Boolean) || ''}</div><div class="rsa">${r.status === 'pending' ? `<button class="b s sm" data-fiche="${esc(r.id)}">Voir le ticket</button>` : act1 + again(r)}</div></article>`; };

const RTAB = {next:['À venir', r => r.status === 'pending'], old:['Historique', r => ['done', 'noshow'].includes(r.status)], off:['Annulées', r => r.status === 'cancelled']};
const PERS = {'':'Toutes les dates', 30:'30 derniers jours', 90:'3 derniers mois', y:'Cette année'}, PRX = {'':'Tous les prix', a:['Moins de 4 €', 0, 4], b:['De 4 à 8 €', 4, 8.001], c:['Plus de 8 €', 8.001, 1e9]};
function resFound() {
  const f = ui.rv, all = resGroups(); if (f.day) return all.filter(r => r.date === f.day);
  const p = PRX[f.pr], from = f.per === 'y' ? today().slice(0, 4) : f.per ? ago(+f.per) : '';
  const l = all.filter(r => RTAB[f.tab][1](r)); if (f.tab === 'next') return nextUp().slice(1);
  return l.filter(r => { const g = mates(r), a = sum1(g, x => x.price * x.qty); return (!f.cat || catR(r) === f.cat) && r.date >= from && (!f.pr || a >= p[1] && a < p[2]) && (!f.q.trim() || VDFIND(f.q, g.map(x => x.title).join(' '), shopName(r.shopId), r.code)); })
    .sort((a, b) => f.sort === 'price' ? sum1(mates(b), x => x.price * x.qty) - sum1(mates(a), x => x.price * x.qty) : (f.sort === 'old' ? 1 : -1) * (a.date + a.from).localeCompare(b.date + b.from));
}
function resList() {
  const f = ui.rv, l = resFound(), bare = !f.q.trim() && !f.cat && !f.per && !f.pr;
  if (f.day) return `<div class="row sp rsd"><h2>${cap(dfr(f.day, {weekday:'long', day:'numeric', month:'long'}))}</h2><button class="b s sm" data-rday="">${IC.x}Enlever la date</button></div>${l.map(resRow).join('')}`;
  if (!l.length) return f.tab === 'next' ? (nextUp().length ? '<p class="m">C\'est ton seul retrait prévu.</p>' : '') : `<div class="empty">${CAROTTE.svg(bare ? 'dodo' : 'ok')}<h3>${bare ? (f.tab === 'old' ? 'Pas encore d\'historique' : 'Aucune annulation') : 'Rien avec ces filtres'}</h3>${bare ? `<p class="m">${f.tab === 'old' ? 'Tes paniers récupérés apparaîtront ici.' : 'Tant mieux !'}</p>` : '<button class="b s" data-rclear>Enlever les filtres</button>'}</div>`;
  if (f.sort === 'price') return l.slice(0, f.n || 30).map(resRow).join('') + moreBtn(l);
  let m = ''; return l.slice(0, f.n || 30).map(r => { const k = r.date.slice(0, 7), h = k !== m && f.tab !== 'next' ? `<h3 class="rsm">${cap(dfr(k + '-15', {month:'long', year:'numeric'}))}</h3>` : ''; m = k; return h + resRow(r); }).join('') + moreBtn(l);
}
const moreBtn = l => l.length > (ui.rv.n || 30) ? `<p><button class="b s" data-rmore>Afficher la suite</button></p>` : '';
const pickR = (id, l, o, v) => `<select id="${id}" aria-label="${l}">${Object.entries(o).map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${Array.isArray(x) ? x[0] : x}</option>`).join('')}</select>`;
const resBar = () => { const f = ui.rv; return f.tab === 'next' || f.day ? '' : `<div class="rsf"><input type="search" id="rq" placeholder="Panier, commerce ou code" aria-label="Chercher dans mes réservations" value="${esc(f.q)}">${pickR('rcat', 'Type de commerce', {'':'Tous les commerces', ...Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, c.l]))}, f.cat)}${pickR('rper', 'Période', PERS, f.per)}${pickR('rpr', 'Prix', PRX, f.pr)}${pickR('rsort', 'Trier', {new:'Plus récentes', old:'Plus anciennes', price:'Plus chères'}, f.sort)}</div>`; };

function calHtml() {
  const f = ui.rv, [y, m] = f.m.split('-').map(Number), n = new Date(y, m, 0).getDate(), gap = (new Date(y, m - 1, 1).getDay() + 6) % 7, by = {}, t = today();
  resGroups().filter(r => r.date.startsWith(f.m)).forEach(r => { (by[r.date] = by[r.date] || []).push(r); });
  const cell = i => { const k = `${f.m}-${p2(i)}`, l = by[k], c = l && (l.some(r => r.status === 'pending') ? 'p' : l.some(r => r.status === 'done') ? 'd' : 'c'); return l ? `<button class="${c}" data-rday="${k}" aria-pressed="${f.day === k}" ${k === t ? 'aria-current="date"' : ''} aria-label="${dfr(k, {day:'numeric', month:'long'})}, ${pl(l.length, 'réservation')}">${i}${l.length > 1 ? `<i>${l.length}</i>` : ''}</button>` : `<span ${k === t ? 'aria-current="date"' : ''}>${i}</span>`; };
  return `<section class="cal"><div class="row sp"><h3>${cap(dfr(f.m + '-15', {month:'long', year:'numeric'}))}</h3><span class="row" style="gap:4px"><button class="rnd" data-rm="-1" aria-label="Mois précédent">${IC.left}</button><button class="rnd" data-rm="1" aria-label="Mois suivant" ${f.m >= t.slice(0, 7) ? 'disabled' : ''}>${IC.right}</button></span></div>
    <div class="cgr" data-nt><small aria-hidden="true">${SEM.map((_, i) => cap(dfr(`2026-12-${21 + i}`, {weekday:'narrow'}))).join('</small><small aria-hidden="true">')}</small>${'<span></span>'.repeat(gap)}${[...Array(n)].map((_, i) => cell(i + 1)).join('')}</div>
    <p class="clg"><span class="p">À retirer</span><span class="d">Récupéré</span><span class="c">Annulé ou non retiré</span></p></section>`;
}
function bilHtml() {
  const f = ui.rv, from = {m:today().slice(0, 7), y:today().slice(0, 4), all:''}[f.bil], l = myRes().filter(r => paid(r) && r.date >= from), pay = sum1(l, r => r.pay.amount), win = sum1(l, spare), by = {};
  l.forEach(r => { by[r.shopId] = (by[r.shopId] || 0) + 1; }); const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  return `<section class="bil"><div class="row sp"><h3>Mon bilan</h3>${pickR('rbil', 'Période du bilan', {m:'Ce mois', y:'Cette année', all:'Depuis le début'}, f.bil)}</div>${!l.length ? '<p class="m">Rien à compter sur cette période.</p>' : `<div class="num">${eur(win)}</div><p>économisés sur ${pl(l.length, 'réservation')}</p><div class="bbr" role="img" aria-label="${eur(pay)} dépensés, ${eur(win)} économisés"><i style="flex:${pay}"></i><u style="flex:${win}"></u></div><p class="row sp m"><span>Dépensé ${eur(pay)}</span><span>Prix normal ${eur(pay + win)}</span></p>${top ? `<p class="btp"><span class="m">Commerce préféré</span><a href="#/commerce/${esc(top[0])}" data-nt><b>${esc(shopName(top[0]))}</b></a><span class="m">${pl(top[1], 'panier')}</span></p>` : ''}`}</section>`;
}
PAGES.reservations = {t:'Mes réservations', html:() => {
  if (!me()) return gate('Mes réservations', 'Tes retraits à venir, ton historique et tes reçus. Avec le même compte que dans l\'app.');
  const p = nextUp(), f = ui.rv, all = resGroups(); if (!RTAB[f.tab]) f.tab = p.length > 1 || !all.some(RTAB.old[1]) ? 'next' : 'old';
  if (!all.length) return `<div class="wrap rsv"><h1>Mes réservations</h1><div class="empty" style="margin-top:26px">${CAROTTE.svg('ok')}<h3>Ta première réservation t'attend</h3><p class="m">Choisis un panier ce soir : le ticket, l'itinéraire et l'historique s'afficheront ici.</p><a class="b" href="#/offres">Voir les offres du soir</a></div></div>`;
  return `<div class="wrap rsv"><h1>Mes réservations</h1>
    ${p.length ? nextHtml(p[0], p.length > 1) : `<div class="redo"><div><h3>Rien à retirer pour le moment</h3><p>Les paniers du soir sont en ligne en fin de journée.</p></div><a class="b sm" href="#/offres">Voir les offres du soir</a></div>`}
    <div class="rsg"><div><div class="tabs">${Object.entries(RTAB).map(([k, [l, t]]) => `<button data-rtab="${k}" aria-pressed="${!f.day && f.tab === k}">${l} (${all.filter(t).length})</button>`).join('')}</div>${resBar()}<div id="rl">${resList()}</div></div><aside>${aboMine()}${calHtml()}${bilHtml()}</aside></div></div>`;
}, after:() => { qrs(); nextMap(); }};
const nextMap = () => { const r = nextUp()[0], s = r && shopOf(r.shopId); if (s && s.lat != null) mapIn('next', '#nmap', (map, lay, m) => {
  L.marker([s.lat, s.lng], {icon:pin(''), title:s.name}).addTo(lay); if (ui.pos) L.circleMarker(ui.pos, {radius:8, color:'#fff', weight:3, fillColor:'#1a6fd6', fillOpacity:1}).addTo(lay);
  const k = s.id + ui.pos; if (m.k === k) return; m.k = k; const d = dist(s); if (d != null && d < 2e4) map.fitBounds(L.latLngBounds([ui.pos, [s.lat, s.lng]]).pad(.25), {maxZoom:16, animate:false}); else map.setView([s.lat, s.lng], 15, {animate:false});
}); };
const drawRes = () => { ui.rv.n = 30; $('#rl').innerHTML = resList(); };

/* La fiche glisse depuis le côté */
function fiche(id) {
  const r = D.res.find(x => x.id === id); if (!r) return; const g = mates(r), s = shopOf(r.shopId), o = src().offers.find(x => x.id === r.offerId), was = $('#dlg[open] [data-fi]') ? $('#dlg').scrollTop : 0, line = (a, b) => `<tr><td class="m">${a}</td><td class="r">${b}</td></tr>`;
  dlg(`<div data-fi="${esc(id)}"><h2>${r.status === 'pending' ? 'Ton ticket' : 'Ta réservation'}</h2></div>
    ${r.status === 'pending' ? `<div class="fqr"><div class="qr" data-qr="VOISIDROP:${esc(r.code)}"></div><span class="code" data-nt>${esc(r.code)}</span>${cdBox(r)}</div>` : ''}
    <div class="rcp">${picR(r)}<div><b>${names(g)}</b><br><a href="#/commerce/${esc(r.shopId)}" data-close data-nt>${esc(shopName(r.shopId))}</a><br>${s ? `<span class="m" data-nt>${esc(s.addr)}</span>` : ''}</div></div>
    ${trackR(r)}
    <table class="kv"><tbody>${line('Prix normal', `<s>${eur(sum1(g, x => x.old * x.qty))}</s>`)}${line(r.status === 'pending' ? 'Bloqué, débité au retrait' : 'Payé', amtR(g))}${r.status === 'cancelled' ? '' : line('Économisé', eur(sum1(g, spare)))}${r.status === 'pending' ? '' : line('Code', `<span data-nt>${esc(r.code)}</span>`)}${o && o.cat !== 'fleur' ? line('Allergènes', (o.allerg || []).map(a => esc(ALLERG[a])).join(', ') || 'Aucun des 14 déclaré par le commerce') : ''}</tbody></table>
    ${s && s.note && r.status === 'pending' ? `<p><b>Consigne du commerce</b><br><span data-nt>${esc(s.note)}</span></p>` : ''}
    ${g.map(x => { const v = reviewOf(x), a = [canRate(x) ? `<button class="b sm" data-rate="${esc(x.id)}">Noter</button>` : '', paid(x) ? `<button class="b s sm" data-receipt="${esc(x.id)}">Reçu</button>` : '', issueBtn(x), issueTag(x)].join(''); return a || v ? `<div class="fit">${g.length > 1 ? `<b>${esc(x.title)}</b>` : ''}${v ? `<p>${stars(v.stars)} ${v.text ? `<span data-nt>${esc(v.text)}</span>` : ''}</p>${v.reply ? `<p class="rep"><b>Réponse du commerce</b><br><span data-nt>${esc(v.reply)}</span></p>` : ''}` : ''}<div class="row">${a}</div></div>` : ''; }).join('')}
    <div class="row">${s ? `<a class="b s sm" target="_blank" rel="noopener" ${r.status === 'pending' ? `data-going="${g.map(x => esc(x.id)).join(',')}"` : ''} href="${gpsUrl([s])}">${IC.nav}Itinéraire</a>` : ''}${r.status === 'pending' ? `<button class="b s sm" data-ics="${esc(r.id)}">${IC.cal}Calendrier</button>` : again(r)}</div>
    ${canCancel(r) ? `<p><button class="ln" data-cancel="${esc(r.id)}">Annuler la réservation</button></p>` : ''}`, 'side');
  $('#dlg').scrollTop = was; qrs(); tick();
}

/* ==================== Régime : cacher ce qui ne va pas ==================== */
const dietOk = o => ((me() || {}).diets || []).every(k => (o.tags || []).includes(k) || k === 'vege' && (o.tags || []).includes('vegan'));
const unfit = o => bad(o).length > 0 || !dietOk(o), hidden1 = o => VDL.set.hide === '1' && !ui.seeAll && !!me() && unfit(o);
const hidNote = () => { if (VDL.set.hide !== '1' || !me()) return ''; const n = tonight().filter(o => inKm(shopOf(o.shopId)) && unfit(o)).length; return n ? `<p class="hdn">${IC.eye}<span>${ui.seeAll ? 'Tous les paniers sont affichés.' : n > 1 ? `${n} paniers cachés à cause de ton alimentation.` : '1 panier caché à cause de ton alimentation.'}</span><button class="ln" data-seeall>${ui.seeAll ? 'Cacher à nouveau' : 'Afficher quand même'}</button></p>` : ''; };

/* ==================== Adresses Maison et Travail : dans ce navigateur ==================== */
const LIEU = 'voisidrop.site.lieux', LN = {home:'Maison', work:'Travail'}, places = () => (me() && jget(LIEU, {})[me().id]) || {};
const putPlace = (k, v) => { const a = jget(LIEU, {}), l = {...places()}; if (v) l[k] = v; else delete l[k]; a[me().id] = l; return jput(LIEU, a); };

/* ==================== Paramètres ==================== */
const SETS = {
  profil:{l:'Profil', i:'user', z:[['avatar', 'Avatar', 'photo image couleur'], ['nom', 'Prénom et quartier', 'nom profil ville']]},
  alimentation:{l:'Alimentation', i:'food', c:1, z:[['regime', 'Régime', 'végétarien vegan halal sans gluten'], ['cacher', 'Cacher les paniers qui ne me vont pas', 'masquer filtre'], ['allergies', 'Mes allergies', 'allergènes lait oeufs arachides']]},
  notifications:{l:'Notifications', i:'bell', z:[['appareil', 'Notifications sur cet appareil', 'push alerte activer'], ['types', 'Ce que je veux recevoir', 'rappel favoris alertes messages'], ['mails', 'Rappel de retrait par e-mail', 'mail courrier'], ['calme', 'Heures calmes', 'nuit silence déranger']]},
  affichage:{l:'Affichage', i:'eye', z:[['theme', 'Apparence', 'sombre clair nuit couleur thème'], ['zoom', 'Taille du texte', 'grand zoom lecture'], ['motion', 'Animations', 'mouvement réduire'], ['langue', 'Langue', 'anglais english traduction'], ['clock', 'Heures', 'format 24 12']]},
  trajets:{l:'Trajets', i:'nav', z:[['home', 'Adresse de la maison', 'domicile'], ['work', 'Adresse du travail', 'bureau'], ['move', 'Moyen de transport', 'vélo voiture pied'], ['gps', 'Application GPS', 'google maps plans'], ['unit', 'Distances', 'kilomètres miles']]},
  securite:{l:'Sécurité', i:'lock', z:[['mdp', 'Mot de passe', 'changer code'], ['email', 'Adresse e-mail', 'mail connexion'], ['appareils', 'Appareils connectés', 'session déconnecter téléphone ordinateur']]},
  donnees:{l:'Mes données', i:'dl', z:[['export', 'Télécharger mes données', 'rgpd copie'], ['suppr', 'Supprimer mon compte', 'effacer fermer']]},
  parrainage:{l:'Parrainage', i:'gift', c:1, z:[['code', 'Mon code', 'inviter ami qr partager'], ['filleul', 'J\'ai un code', 'parrain']]}
};
const mySets = () => Object.entries(SETS);
const srow = (id, t, d, ctl, col) => `<div class="srw${col ? ' col' : ''}" id="z-${id}"><div><h3>${t}</h3>${d ? `<p class="m">${d}</p>` : ''}</div>${ctl}</div>`;
const sw = (at, on, l) => `<label class="swt"><input type="checkbox" role="switch" ${at} ${on ? 'checked' : ''} aria-label="${l}"><i></i></label>`;
const radios = (k, l, o) => { const c = String(VDL.set[k] || o[0][0]); return `<div class="days" role="radiogroup" aria-label="${l}">${o.map(([v, t]) => `<label><input type="radio" name="s-${k}" value="${v}" ${c === v ? 'checked' : ''}><span ${/\d:\d/.test(t) ? 'data-nt' : ''}>${t}</span></label>`).join('')}</div>`; };
const THEMES = [['auto', 'Comme l\'appareil'], ['light', 'Clair'], ['dark', 'Sombre']], MOVES = [['on', 'Normales'], ['off', 'Réduites']];
const NOTIF = [['r', 'Rappel avant la fin du retrait', '45 minutes avant la fermeture du créneau.'], ['a', 'Nouveaux paniers', 'Quand un commerce suivi ou une de tes alertes a quelque chose.'], ['c', 'Changements sur mes réservations', 'Annulation par le commerce et remboursement.'], ['j', 'Le jardin', 'Graines et demandes d\'amis, un message par jour au maximum.'], ['h', 'Messages de l\'équipe Hopdurab', '']];
const hourOpts = v => [...Array(24)].map((_, h) => `<option value="${p2(h)}:00" ${v === p2(h) + ':00' ? 'selected' : ''}>${VDL.h12 ? p2(h) + ':00' : h + ' h'}</option>`).join('');
const favsOn = () => { const f = me().favs || []; return f.length > 0 && f.every(x => awords().includes(x)); };
const invited = () => { const c = jget('voisidrop.site.parrain', ''); return /^[A-Z0-9]{4,7}$/.test(c) && !me().refBy && c !== me().code ? c : ''; };

const SV = {
  profil() { const u = me(), a = avRead(u); return srow('avatar', 'Avatar', 'Il s\'affiche en haut du site.', `<div class="avp">${avatar(u, 1)}<div class="stack"><div class="row" role="group" aria-label="Couleur">${AVC.map((c, i) => `<button class="avc" style="--c:${c}" data-av="${i}|${a.k}" aria-pressed="${a.c === i}" aria-label="Couleur ${i + 1}"></button>`).join('')}</div><div class="row" role="group" aria-label="Dessin">${AVK.map(k => `<button class="avk" data-av="${a.c}|${k}" aria-pressed="${a.k === k}" aria-label="${k ? CATS[k].l : 'Initiale'}">${k ? art(k) : `<b data-nt>${esc((String(u.name).trim()[0] || '?').toUpperCase())}</b>`}</button>`).join('')}</div></div></div>`, 1)
    + srow('nom', 'Prénom et quartier', 'Les commerces voient seulement ton prénom.', `<form data-f="prof" class="sfm"><label>Prénom<input id="p-name" value="${esc(u.name)}" maxlength="40" required></label><label>Quartier<input id="p-quarter" value="${esc(u.quarter)}" maxlength="60"></label><button class="b">Enregistrer</button></form>`, 1)
    + `<p class="m">Compte créé le ${new Date(u.created).toLocaleDateString(VDL.loc, {day:'numeric', month:'long', year:'numeric'})}.</p>`; },
  alimentation() { const l = me().diets || []; return srow('regime', 'Régime', 'Le même que dans l\'app.', `<div class="days">${Object.entries(TAGS).map(([k, t]) => `<label><input type="checkbox" data-diet="${k}" ${l.includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`, 1)
    + srow('cacher', 'Cacher les paniers qui ne me vont pas', 'Ceux qui contiennent un de tes allergènes, ou que le commerce n\'a pas marqués comme adaptés à ton régime.', sw('data-hide', VDL.set.hide === '1', 'Cacher les paniers qui ne me vont pas'))
    + srow('allergies', 'Mes allergies', 'Elles restent dans ce navigateur et ne sont jamais envoyées. Les allergènes sont déclarés par les commerces : en cas d\'allergie grave, demande toujours au comptoir.', `<div class="alg">${Object.entries(ALLERG).map(([k, t]) => `<label class="ck"><input type="checkbox" data-mal="${k}" ${myAl().includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`, 1); },
  notifications() { const x = PUSH[ui.push], off = gOf().no || [], q = String(gOf().q || '').split('-'), pro = trader(me());
    return srow('appareil', 'Notifications sur cet appareil', DEMO ? 'Dans la démo, aucune notification n\'est envoyée.' : x ? x[0] : 'Vérification…', x && x[1] ? `<button class="b ${ui.push === 'on' ? 's ' : ''}sm" data-push="${ui.push === 'on' ? '' : 1}">${x[1]}</button>` : '')
    + (`<div class="srw col" id="z-types"><div><h3>Ce que je veux recevoir</h3><p class="m">Tout reste lisible dans Messages, même ce que tu coupes ici.</p></div>${NOTIF.map(([k, l, d]) => `<div class="sln"><span><b>${l}</b>${d ? `<br><span class="m">${d}</span>` : ''}</span>${sw(`data-no="${k}"`, !off.includes(k), l)}</div>`).join('')}<div class="sln"><span><b>Suivre tous mes favoris</b><br><span class="m">${(me().favs || []).length ? 'Un message quand un commerce favori publie un panier.' : 'Ajoute d\'abord un commerce en favori.'}</span></span>${sw(`data-favs ${(me().favs || []).length ? '' : 'disabled'}`, favsOn(), 'Suivre tous mes favoris')}</div></div>${srow('mails', 'Rappel de retrait par e-mail', 'La confirmation, l\'annulation et le remboursement arrivent toujours par e-mail.', sw('data-nm', gOf().nm !== '1', 'Rappel de retrait par e-mail'))}` + (pro ? srow('soir', 'La question du soir', 'Une heure avant la fermeture, si tu n\'as rien publié : « Il te reste quelque chose ? »', sw('data-no="v"', !off.includes('v'), 'La question du soir')) : ''))
    + srow('calme', 'Heures calmes', `Pas de notification pendant ces heures, sauf le rappel de retrait. Tu retrouves tout dans Messages.`, `<div class="row">${q.length === 2 ? `<label class="inl">De <select id="qa">${hourOpts(q[0])}</select></label><label class="inl">à <select id="qb">${hourOpts(q[1])}</select></label>` : ''}${sw('data-calm', q.length === 2, 'Heures calmes')}</div>`); },
  affichage: () => srow('theme', 'Apparence', '', radios('theme', 'Apparence', THEMES), 1) + srow('zoom', 'Taille du texte', '', radios('zoom', 'Taille du texte', [['1', 'Normal'], ['1.12', 'Grand'], ['1.25', 'Très grand']]), 1) + srow('motion', 'Animations', 'Réduis-les si les mouvements te gênent.', radios('motion', 'Animations', MOVES), 1)
    + srow('langue', 'Langue', '', `<select id="lang2" data-nt aria-label="Langue" style="max-width:260px">${$('#lang').innerHTML}</select>`) + srow('clock', 'Heures', '', radios('clock', 'Heures', [['auto', 'Auto'], ['24', '18:30'], ['12', '6:30 pm']]), 1) + '<p class="m">Ces réglages valent pour ce navigateur.</p>',
  trajets() { const p = places(); return Object.entries(LN).map(([k, l]) => srow(k, l, p[k] ? '' : k === 'home' ? 'Pour chercher autour de chez toi et calculer tes trajets.' : 'Pour trouver un panier en sortant du travail.', p[k] ? `<div class="plc">${IC[k]}<b data-nt>${esc(p[k].name)}</b><button class="b sm" data-around="${k}">Chercher autour</button><button class="ln" data-plx="${k}">Effacer</button></div>` : `<form data-f="place" data-k="${k}" class="plf"><input id="pl-${k}" placeholder="Numéro, rue et ville" aria-label="${l}" autocomplete="street-address" required><button class="b">Enregistrer</button><p class="err" id="pl-${k}-e" role="alert"></p></form>`, 1)).join('')
    + '<p class="m">Ces adresses restent dans ce navigateur. Pour trouver leur position, elles sont cherchées une fois sur OpenStreetMap.</p>'
    + srow('move', 'Moyen de transport', '', radios('move', 'Moyen de transport', Object.entries(MODES).map(([k, m]) => [k, m.l])), 1) + srow('gps', 'Application GPS', '', radios('gps', 'Application GPS', [['auto', 'Auto'], ['apple', 'Plans'], ['google', 'Google Maps']]), 1) + srow('unit', 'Distances', '', radios('unit', 'Distances', [['auto', 'Auto'], ['km', 'Kilomètres'], ['mi', 'Miles']]), 1); },
  securite: () => srow('mdp', 'Mot de passe', NET.nopw ? 'Tu te connectes avec Google. Tu peux aussi choisir un mot de passe.' : 'Au moins 8 caractères.', `<button class="b s sm" data-pw>${NET.nopw ? 'Choisir' : 'Changer'}</button>`) + srow('email', 'Adresse e-mail', `<span data-nt>${esc(me().email)}</span>`, '<button class="b s sm" data-newmail>Changer</button>')
    + srow('appareils', 'Appareils connectés', 'Un appareil que tu ne connais pas ? Déconnecte les autres, puis change ton mot de passe.', `<div id="devs">${devsHtml()}</div><div class="row"><button class="b s sm" data-others>Déconnecter les autres appareils</button><button class="b s sm red" data-out>Se déconnecter ici</button></div>`, 1),
  donnees() { const u = me(), n = [['Réservations', myRes().length], ['Avis', D.reviews.filter(v => v.userId === u.id).length], ['Favoris', (u.favs || []).length], ['Alertes', awords().length], ['Messages', (u.inbox || []).length]];
    return srow('export', 'Télécharger mes données', 'Un fichier avec tout ce que ton compte contient, et ce qui est gardé dans ce navigateur.', `<div class="dts">${n.map(([l, v]) => `<div><b class="num">${v}</b><span class="m">${l}</span></div>`).join('')}</div><div class="row"><button class="b sm" data-mydata>${IC.dl}Télécharger</button><a href="../confidentialite.html" target="_blank">Lire la page confidentialité</a></div><p class="m" id="charte" data-nt></p>`, 1)
    + (u.role === 'admin' ? '' : srow('suppr', 'Supprimer mon compte', 'C\'est définitif. Les réservations en cours sont annulées sans rien prélever.', '<button class="b s sm red" data-del>Supprimer</button>')); },
  parrainage() { const u = me(), n = refs(u), inv = invited(); return !u.code ? '<p class="m">Ton code arrive bientôt.</p>' : `<div class="srw prr" id="z-code"><div class="qr" data-qr="${esc(refUrl())}"></div><div class="stack"><h3>Mon code</h3><span class="code" data-nt>${esc(u.code)}</span><p class="m">Fais scanner ce QR code, ou envoie ton lien. Au premier filleul, tu gagnes le badge Ambassadeur.</p><div class="row"><button class="b sm" data-reflink>${IC.share}Envoyer mon lien</button></div></div></div>`
    + srow('filleuls', n > 1 ? `${n} filleuls` : n ? '1 filleul' : 'Pas encore de filleul', n ? 'Merci de faire connaître Hopdurab.' : 'Ils apparaîtront ici dès qu\'ils auront validé ton code.', '')
    + (u.refBy ? srow('filleul', 'Tu as été parrainé', 'Merci d\'avoir rejoint Hopdurab.', '') : srow('filleul', 'J\'ai un code', 'Un ami t\'a invité ? Écris son code ici.', `<form data-f="ref" class="plf"><input id="rf" maxlength="7" autocomplete="off" autocapitalize="characters" aria-label="Code de parrainage" value="${esc(inv)}"><button class="b">Valider</button><p class="err" id="rfE" role="alert"></p></form>`, 1)); }
};
const refUrl = () => APP_URL + 'site/?parrain=' + encodeURIComponent(me().code);
/* Recherche de réglage : par mot, avec ou sans accents */
const setNav = () => { const q = (ui.sq || '').trim(); if (!q) return mySets().map(([k, s]) => `<a href="#/parametres/${k}" ${ui.set === k ? 'aria-current="page"' : ''}>${IC[s.i]}<span>${s.l}</span></a>`).join('');
  const l = mySets().flatMap(([k, s]) => s.z.filter(z => VDFIND(q, z[1], z[2], s.l, VDL.t(z[1]))).map(z => `<button data-zgo="${k}:${z[0]}">${IC[s.i]}<span>${z[1]}<br><span class="m">${s.l}</span></span></button>`)); return l.join('') || '<p class="m" style="padding:10px 14px">Aucun réglage trouvé.</p>'; };
PAGES.parametres = {t:'Paramètres', html:() => { if (!me()) return gate('Paramètres', 'Connecte-toi pour régler ton compte. L\'affichage et la langue se règlent aussi <a href="#/reglages">sans compte</a>.'); const ok = mySets().map(x => x[0]); ui.set = ok.includes(ui.arg) ? ui.arg : 'profil';
  return `<div class="wrap pm"><aside><h1>Paramètres</h1><input type="search" id="sq" placeholder="Chercher un réglage" aria-label="Chercher un réglage" value="${esc(ui.sq || '')}"><nav id="snav" aria-label="Paramètres">${setNav()}</nav></aside><div class="pmc"><h2>${SETS[ui.set].l}</h2>${SV[ui.set]()}</div></div>`; },
after:() => { if ($('#lang2')) $('#lang2').value = VDL.code; qrs(); if (ui.set === 'notifications') pushLook(); if (ui.set === 'securite') devsLoad(); if (ui.set === 'donnees' && !DEMO) ENTREE.proof(VDL.code, VDL.loc).then(x => { const e = $('#charte'); if (e) e.textContent = x; }); const n = $('#snav [aria-current]'), b = $('#snav'); if (n && b.scrollWidth > b.clientWidth) b.scrollLeft = n.offsetLeft - b.offsetLeft - 40;
  if (ui.flash) { const e = $('#z-' + ui.flash); ui.flash = ''; if (e) { e.scrollIntoView({block:'center', behavior:still ? 'auto' : 'smooth'}); e.classList.add('hit'); setTimeout(() => e.classList.remove('hit'), 1800); } } }};

/* Appareils connectés : la base donne la liste (vd_sessions). Sans elle, on montre au moins celui-ci. */
const uaName = s => { s = String(s || ''); const b = /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /SamsungBrowser/.test(s) ? 'Samsung Internet' : /Firefox|FxiOS/.test(s) ? 'Firefox' : /Chrome|CriOS/.test(s) ? 'Chrome' : /Safari/.test(s) ? 'Safari' : 'Navigateur', o = /iPhone/.test(s) ? 'iPhone' : /iPad/.test(s) ? 'iPad' : /Android/.test(s) ? 'Android' : /Windows/.test(s) ? 'Windows' : /Mac OS X/.test(s) ? 'Mac' : /Linux/.test(s) ? 'Linux' : ''; return o ? `${b}, ${o}` : b; };
const devsHtml = () => (ui.devs || [{here:true, ua:navigator.userAgent}]).map(d => `<div class="sln"><span class="row">${IC.dev}<span><b data-nt>${esc(uaName(d.ua))}</b><br><span class="m">${d.here ? 'Cet appareil' : d.seen ? `Dernière activité le ${clock(d.seen)}` : ''}</span></span></span></div>`).join('');
async function devsLoad() { if (DEMO) { ui.devs = [{here:true, ua:navigator.userAgent}, {ua:'iPhone Safari', seen:Date.now() - 72e5}]; } else try { ui.devs = (await NET.call('vd_sessions')).sort((a, b) => !!b.here - !!a.here || b.seen - a.seen); } catch (e) { ui.devs = null; } const x = $('#devs'), h = devsHtml(); if (x && x.innerHTML !== h) x.innerHTML = h; }
const mailDlg = () => NET.nopw ? toast('Choisis d\'abord un mot de passe : il protège le changement d\'adresse.') : DEMO ? toast('Dans la démo, l\'adresse ne change pas.') : dlg(`<h2>Changer d'adresse e-mail</h2><form data-f="newmail" class="stack" style="gap:16px;margin-top:18px" novalidate>${fld('a-mail', 'Nouvelle adresse', 'type="email" autocomplete="email" inputmode="email"')}${fld('a-old', 'Mot de passe actuel', 'type="password" autocomplete="current-password"')}<button class="b">Envoyer le lien</button></form>`);
async function mailSave(b) {
  const m = $('#a-mail').value.trim().toLowerCase(), o = $('#a-old').value; ['a-mail', 'a-old'].forEach(i => authOkay($('#' + i)));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) return authBad('a-mail', 'Cette adresse n\'est pas complète. Exemple : nom@mail.fr'); if (m === me().email) return authBad('a-mail', 'C\'est déjà ton adresse.'); if (!o) return authBad('a-old', 'Écris ton mot de passe.');
  b.disabled = true;
  try { await NET.signIn(me().email, o); } catch (e) { b.disabled = false; return authBad('a-old', e.code === 'invalid_credentials' ? 'Ce n\'est pas ton mot de passe actuel.' : e.message); }
  try { await NET.setEmail(m); dlg(`<h2>Regarde tes e-mails</h2><p style="margin-top:12px">Un lien vient de partir vers <b data-nt>${esc(m)}</b>. Ouvre-le pour confirmer. Si tu reçois aussi un e-mail à ton ancienne adresse, confirme les deux.</p><p class="m" style="margin-top:12px">En attendant, tu te connectes avec l'ancienne.</p>`); } catch (e) { authBad('a-mail', e.message); } finally { if (b.isConnected) b.disabled = false; }
}

/* ---------- Apparence et animations ---------- */
const lookSet = () => { const t = VDL.set.theme, r = document.documentElement; if (t === 'light' || t === 'dark') r.dataset.theme = t; else delete r.dataset.theme; r.classList.toggle('calm', VDL.set.motion === 'off'); still = matchMedia('(prefers-reduced-motion: reduce)').matches || VDL.set.motion === 'off'; };
lookSet();
{ const p = new URLSearchParams(location.search).get('parrain'); if (p && /^[A-Za-z0-9]{4,7}$/.test(p)) jput('voisidrop.site.parrain', p.toUpperCase()); }

/* ---------- Gestes ---------- */
window.compteClick = (d, t) => {
  const yes = () => true, f = ui.rv;
  if (d.rtab) { f.tab = d.rtab; f.day = ''; f.n = 30; return yes(paint(true)); }
  if ('rday' in d) { f.day = f.day === d.rday ? '' : d.rday; paint(true); if (f.day) $('.rsg').scrollIntoView({block:'start', behavior:still ? 'auto' : 'smooth'}); return true; }
  if (d.rm) { const x = new Date(f.m + '-15T12:00'); x.setMonth(x.getMonth() + +d.rm); f.m = ymd(x).slice(0, 7); f.day = ''; paint(true); const b = $(`[data-rm="${d.rm}"]`); return yes(b && b.focus({preventScroll:true})); }
  if ('rclear' in d) { Object.assign(f, {q:'', cat:'', per:'', pr:''}); return yes(paint(true)); }
  if ('rmore' in d) { f.n = (f.n || 30) + 30; $('#rl').innerHTML = resList(); return true; }
  if (d.fiche) return yes(fiche(d.fiche));
  if (d.ralert) { const x = $('#dlg[open] [data-fi]'); toggleAlert(d.ralert, t).then(() => { if (x && x.isConnected) fiche(x.dataset.fi); }); return true; }
  if ('seeall' in d) { ui.seeAll = !ui.seeAll; return yes(paint(true)); }
  if (!me()) return false;
  if (d.av) return yes(gPut(t, {av:d.av}).then(() => { paint(true); const b = $(`[data-av="${d.av}"]`); if (b) b.focus({preventScroll:true}); }));
  if (d.zgo) { const [k, z] = d.zgo.split(':'); ui.flash = z; ui.sq = ''; if (ui.set === k) paint(true); else location.hash = '#/parametres/' + k; return true; }
  if (d.around) { const p = places()[d.around]; if (p) { setPos(p.pos, LN[d.around]); location.hash = '#/offres'; } return true; }
  if (d.plx) { putPlace(d.plx); if (ui.posName === LN[d.plx]) { ui.pos = null; ui.posName = ''; keepPos(); } return yes(paint(true)); }
  if ('newmail' in d) return yes(mailDlg());
  if ('others' in d) { if (DEMO) return yes(toast('Dans la démo, il n\'y a pas d\'autre appareil.')); t.disabled = true; NET.outOthers().then(() => { toast('Les autres appareils sont déconnectés. Cela peut prendre jusqu\'à une heure.'); devsLoad(); }, e => toast(e.message)).finally(() => { t.disabled = false; }); return true; }
  if ('reflink' in d) { const x = `${VDL.t('Rejoins-moi sur Hopdurab : les invendus du quartier à prix cassés.')} ${refUrl()}`; return yes(shareIt({title:'Hopdurab', text:x}, x)); }
  return false;
};
window.compteInput = t => {
  const f = ui.rv, k = {rq:'q', rcat:'cat', rper:'per', rpr:'pr', rsort:'sort'}[t.id];
  if (k) { f[k] = t.value; drawRes(); return true; }
  if (t.id === 'rbil') { f.bil = t.value; t.blur(); paint(true); $('#rbil').focus({preventScroll:true}); return true; }
  if (t.id === 'sq') { ui.sq = t.value; $('#snav').innerHTML = setNav(); return true; }
  if (t.name === 's-theme' || t.name === 's-motion') { VDL.keep(t.name.slice(2), t.value); lookSet(); return true; }
  if ('hide' in t.dataset) { VDL.keep('hide', t.checked ? '1' : '0'); ui.seeAll = false; return true; }
  if (t.dataset.diet) { go(t, {o:'me', p:{diets:$$('[data-diet]:checked').map(x => x.dataset.diet)}}, 'Régime enregistré.'); return true; }
  if (t.dataset.no) { const l = $$('[data-no]').filter(x => !x.checked).map(x => x.dataset.no); gPut(t, {no:l}, t.checked ? 'Notification activée.' : 'Notification coupée.'); return true; }
  if ('nm' in t.dataset) { gPut(t, {nm:t.checked ? undefined : '1'}, t.checked ? 'Rappel par e-mail activé.' : 'Rappel par e-mail coupé.'); return true; }
  if ('favs' in t.dataset) { const F = me().favs || [], a = awords().filter(x => !F.includes(x)); go(t, {o:'me', p:{alerts:t.checked ? [...a, ...F] : a}}, t.checked ? 'Tu suis tous tes favoris.' : 'Tu ne suis plus tes favoris.'); return true; }
  if ('calm' in t.dataset) { gPut(t, {q:t.checked ? '22:00-08:00' : ''}).then(() => paint(true)); return true; }
  if (t.id === 'qa' || t.id === 'qb') { const a = $('#qa').value, b = $('#qb').value; if (a === b) toast('Choisis deux heures différentes.'); else gPut(t, {q:a + '-' + b}, 'Heures calmes enregistrées.'); return true; }
  return false;
};
window.compteSubmit = (k, f, b) => {
  if (k === 'newmail') { mailSave(b); return true; }
  if (k !== 'place') return false;
  const w = f.dataset.k, e = $(`#pl-${w}-e`), v = $('#pl-' + w).value.trim(); e.textContent = ''; b.disabled = true;
  geocode(v).then(r => { if (!putPlace(w, {name:r.name, pos:r.pos})) throw new Error('Ce navigateur ne garde rien : l\'adresse n\'est pas enregistrée.'); if (document.activeElement) document.activeElement.blur(); paint(true); toast('Adresse enregistrée.'); }).catch(x => { e.textContent = x.message; b.disabled = false; });
  return true;
};
