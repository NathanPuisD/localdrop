/* Hopdurab 0.8 sur le site : Suivis, la page d'un commerce, et côté commerçant « Mes abonnés », les ventes privées et le panier proposé.
   Les écrans du client viennent de ../suivi.js, communs avec l'app. Se charge en dernier. */

/* ---------- Ce que suivi.js a besoin de savoir ---------- */
const shopIds = () => { const u = me(); return u ? [...new Set([...(u.alerts || []), ...(u.favs || [])])].filter(x => src().shops.some(s => s.id === x)) : []; };
const setSub = (id, on) => { const u = me(), l = new Set(shopIds()); on ? l.add(id) : l.delete(id); const own = (u.alerts || []).filter(w => aread(w) || w.startsWith('p_')); return go(null, {o:'me', p:{favs:[...l], alerts:[...own, ...l]}}); };
const oPic = o => { const u = o.photo && src().photos[o.photo] || (o.img ? UNS(o.img, 720) : '') || vitrine(src().shops.find(s => s.id === o.shopId), 720); return art(o.cat, o.title) + (u ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">` : ''); };
const facePic = s => { const p = vitrine(s, 240); return art(s.cat) + (p ? `<img src="${esc(p)}" alt="" onerror="this.remove()">` : ''); };
FID.start({lang:() => VDL.code, loc:() => VDL.loc, eur, shop:shopOf, dirty:() => { ui.dirty = true; }, cards:() => (D.fid || []).filter(x => me() && x.userId === me().id)});
ACCUEIL.start({base:'../', tr:x => VDL.t(x), name:() => (me() || {}).name || '', now:() => gOf().home,
  due:() => { const u = me(); return !!u && !EMB && u.role === 'client' && !gOf().home && Date.now() - u.created < 864e5 && !document.querySelector('dialog[open]'); },
  set:async (v, first) => { const ok = await gPut(null, {home:v}, first ? '' : 'Page d\'accueil changée.'); if (ok === false) return false; if (first) location.hash = homeH(); paint(true); return true; }});
SUIVI.start({
  home:() => homeK() === 'suivis', all:() => { location.hash = '#/offres'; },
  lang:() => VDL.code, loc:() => VDL.loc, dec:() => (1.5).toLocaleString(VDL.loc).charAt(1), hm:t => t, eur, shops:() => src().shops.filter(s => s.status === 'active' && inKm(s)), shop:shopOf, find:id => src().offers.find(o => o.id === id),
  live:id => tonight().filter(o => o.shopId === id && !hidden1(o)), subs:shopIds, setSub, mine:id => !!me() && myShops().some(s => s.id === id), logged:() => !!me(), login:() => authDlg('login'),
  pic:oPic, face:facePic, tint:c => catOf(c).c, cat:c => catOf(c).l, far:dist, km:s => { const d = dist(s); return d == null ? '' : km(d); }, rate:id => { const v = rates(id); return {n:v.length, avg:v.length ? avg(v) : 0}; },
  gone:id => src().offers.filter(o => o.shopId === id && !isCmd(o) && o.date === today() && o.to > hmNow() && o.qty < 1), demo:() => DEMO, hist:true, words:() => (me() && me().alerts || []), infos:s => mapShop(s),
  keep:(k, on) => { const l = (me().alerts || []).filter(x => x !== k); return go(null, {o:'me', p:{alerts:on ? [...l, k] : l}}); },
  open:s => { if (!s.hours) return null; const h = s.hours[new Date().getDay()], n = hmNow(); return h && h[0] <= n && n < h[1] && !isClosed(s) ? h[1] : ''; },
  route:s => gpsUrl([s]), refresh:() => paint(), toast, go:x => { location.hash = x === 'rechercher' ? '#/suivis/rechercher' : '#/commerce/' + encodeURIComponent(x); },
  back:() => { if (ui.moves > 1) history.back(); else location.hash = homeH(); }, offer:id => { location.hash = '#/offre/' + encodeURIComponent(id); }, book:id => offerDlg(id), pay:id => offerDlg(id),
  share:() => { const b = document.createElement('button'); b.dataset.share = ''; b.hidden = true; $('#main').append(b); b.click(); b.remove(); },
  waits:o => (o.wait || []).includes((me() || {}).id), wait:(o, on) => go(null, {o:'wait', id:o.id, on}, on ? 'C\'est noté, on te prévient.' : 'Tu ne seras pas prévenu.').then(() => { if ($('#dlg').open) offerDlg(o.id); else paint(true); })
});

/* ---------- Pages ---------- */
PAGES.suivis = {t:() => homeK() === 'suivis' ? 'Accueil' : 'Suivis', html:() => me() ? `<div class="wrap svw">${['rechercher', 'decouvrir'].includes(ui.arg) ? SUIVI.find() : SUIVI.fil() + FID.mine()}</div>` : gate('Suis tes commerces préférés', 'Connecte-toi pour voir leurs paniers dès qu\'ils sortent.')};
const revs = v => v.length ? v.sort((a, b) => b.at - a.at).slice(0, 30).map(x => `<div class="rv"><div class="row sp"><b>${esc(x.name || 'Client')}</b><span class="m">${dfr(ymd(new Date(x.at)), {day:'numeric', month:'long'})}</span></div>${stars(x.stars)}${x.text ? `<p>${esc(x.text)}</p>` : ''}${x.reply ? `<div class="rep"><b>Réponse du commerce</b><p>${esc(x.reply)}</p></div>` : ''}</div>`).join('') : '';
PAGES.commerce = {t:() => (shopOf(ui.arg) || {name:'Commerce'}).name, html:() => {
  const s = shopOf(ui.arg); if (!s) return `<section class="wrap">${statusBox() || '<div class="empty"><h3>Ce commerce n\'est pas sur Hopdurab</h3><p class="m">Il a peut-être été retiré, ou le lien est incomplet.</p><a class="b" href="#/offres">Voir les offres</a></div>'}</section>`;
  const us = usual(s);
  return `<div class="wrap svw">${SUIVI.page(s, {top:isClosed(s) ? '<p class="bar warn" style="padding:12px 18px;margin-bottom:16px;border-radius:20px">Ce commerce est fermé aujourd\'hui.</p>' : '', more:shopMore(s), avis:revs(rates(s.id)),
    carte:FID.his(s), side:`<div class="mapslot" id="smap" style="height:220px"></div><p data-nt>${esc(s.addr)}</p>${us.length ? `<div><h3>Publie souvent le</h3><div class="row" style="margin-top:8px">${us.map(k => `<span class="tag">${cap(JOURS[k])}</span>`).join('')}</div></div>` : ''}<div><h3>Horaires</h3>${hoursRows(s)}</div>${s.note ? `<div><h3>À savoir</h3><p>${esc(s.note)}</p></div>` : ''}`})}</div>`; },
  after:() => { const s = shopOf(ui.arg); if (s && $('.sv-if[open]')) mapShop(s); }};

/* ---------- Côté commerçant : le panier proposé d'avance (Pro) ---------- */
const propL = s => may('publier', s) && !isClosed(s) ? (s.prop || []).filter(l => l.to > hmNow()) : [];
const propBox = s => {
  const p = ui.pro, l = propL(s), n = s.followers || 0;
  if (p.pubd && p.pubd.shop === s.id && p.pubd.day === today()) return `<section class="kpr done" role="status">${CAROTTE.svg('joie', 'on-l')}<div><h2>C'est en ligne !</h2><p>${pl(p.pubd.ids.length, 'panier')}.${n ? ` <span>Tes abonnés sont prévenus.</span>` : ''}</p><div class="row"><button class="b s" data-ab="annule">Annuler</button><button class="b" data-ab="fini">C'est bon</button></div></div></section>`;
  if (!l.length) return '';
  return `<section class="kpr"><div class="kpt"><h2>Je publie ça pour toi ?</h2><span class="kpo">Pro</span>${CAROTTE.svg('ok')}</div><div class="kpl2">${l.map(x => `<div><span class="kpi" style="--c:${catOf(x.cat).c}">${oPic(x)}</span><div><b data-nt>${x.qty} × ${esc(x.title)}</b><span class="m">Il t'en reste ${x.n} fois sur ${x.of}</span></div><strong data-nt>${eur(x.price)}</strong></div>`).join('')}</div>
    <p class="m">${l.length > 1 && l.some(x => x.from !== l[0].from || x.to !== l[0].to) ? 'Retrait aux heures habituelles.' : `Retrait de ${esc(l[0].from)} à ${esc(l[0].to)}.`}${s.priv ? ' <span>Tes abonnés les verront en premier.</span>' : ''}</p><div class="row"><button class="b y" data-ab="oui">${l.length > 1 ? 'Oui, tout publier' : 'Oui, publier'}</button><button class="b s" data-ab="mod">Modifier</button><button class="b s" data-ab="non">Pas aujourd\'hui</button></div></section>`;
};
/* Un seul raccourci à la fois : le panier proposé, sinon « Comme hier ? » */
{ const f = PV.jour; PV.jour = s => (propBox(s) || (may('publier', s) && !D.offers.some(o => o.shopId === s.id && o.date === today() && !isCmd(o) && o.to > hmNow()) ? redoBox(s).replace('class="redo rd2"', 'class="redo rd2 kpr"') : '')) + f(s); }
const askD = l => dlg(`<h2>Quelle date aujourd\'hui ?</h2><p class="m" style="margin:6px 0 16px">La date change à chaque fois : regarde ce qui est écrit sur le produit.</p><form data-ab-f="date" class="stack">${l.map(o => `<label data-pd="${esc(o.k)}"><span data-nt>${esc(o.title)}</span><input type="date" min="${today()}" required></label>`).join('')}<p class="err" id="pdE" role="alert"></p><button class="b y">Publier</button></form>`);
async function propPub(btn, s, dates) {
  const l = propL(s), ask = l.filter(x => x.ask); if (!l.length) return; if (ask.length && !dates) return askD(ask);
  const ops = l.map(x => { const id = uid(); return {o:'offer_new', id, p:{id, shopId:s.id, cat:x.cat, title:x.title, desc:x.desc || '', old:x.old, price:x.price, qty:x.qty, from:x.from, to:x.to, tags:x.tags || [], allerg:x.allerg || [], fresh:dates && dates[x.k] || x.fresh || {}, photo:x.photo || null, ...(x.img ? {img:x.img} : {})}}; });
  if (await go(btn, ops)) { ui.pro.pubd = {shop:s.id, day:today(), ids:ops.map(x => x.id)}; paint(true); }
}

/* ---------- Côté commerçant : Mes abonnés et les ventes privées ---------- */
/* Une courbe douce, du plus ancien au plus récent */
function curve(v) {
  const W = 326, h = 96, lo = Math.min(...v), hi = Math.max(...v), P = v.map((n, i) => [6 + i * (W - 16) / Math.max(1, v.length - 1), hi === lo ? 60 : h - 8 - (n - lo) / (hi - lo) * (h - 24)]), f = x => x.toFixed(1);
  const d = `M${f(P[0][0])} ${f(P[0][1])}` + P.slice(1).map((q, i) => { const p = P[i], m = (q[0] - p[0]) / 2; return `C${f(p[0] + m)} ${f(p[1])} ${f(q[0] - m)} ${f(q[1])} ${f(q[0])} ${f(q[1])}`; }).join(''), z = P.at(-1);
  return `<svg class="kcv" viewBox="0 0 ${W} 106" role="img" aria-label="${v[0]} puis ${v.at(-1)}"><path d="${d}L${f(z[0])} 104L${f(P[0][0])} 104Z" fill="#c4d8a5"/><path d="${d}" fill="none" stroke="#163c31" stroke-width="5" stroke-linecap="round"/><circle cx="${f(z[0])}" cy="${f(z[1])}" r="8" fill="#e56736" stroke="#deeac5" stroke-width="4"/></svg>`;
}
PV.abonnes = s => {
  const n = s.followers || 0, past = (s.fanDays || []).filter(x => x[0] < today()), v = [...past.map(x => x[1]), n], w = past.length ? n - past.at(-1)[1] : null, sh = s.fanShare || {n:0, all:0}, k = sh.all ? Math.round(sh.n / sh.all * 10) : 0, pro = isPro(), on = pro ? s.privSet || 0 : 0;
  const more = hm => { const d = new Date(Date.now() + hm * 6e4); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  return `<div class="kab"><section class="kfa"><div class="row sp"><div><b class="kfn" data-nt>${n.toLocaleString(VDL.loc)}</b><span>${n > 1 ? 'abonnés' : 'abonné'}</span></div>${w !== null ? `<div class="r"><b data-nt>${w > 0 ? '+' + w : w}</b><span>cette semaine</span></div>` : ''}</div>${v.length > 1 ? `${curve(v)}<div class="row sp kfl"><span>${v.length > 2 ? `il y a ${v.length - 1} semaines` : 'la semaine dernière'}</span><span>maintenant</span></div>` : '<p>La courbe se dessine semaine après semaine.</p>'}</section>
    <section class="kfb"><div class="row sp"><h2>Ventes privées <span class="kpo">Pro</span></h2>${pro ? `<button class="ksw" role="switch" aria-checked="${!!on}" aria-pressed="${!!on}" data-ab="priv" data-v="${on ? 0 : 15}" aria-label="Ventes privées">${on ? 'Oui' : 'Non'}</button>` : ''}</div><p class="m">Tes abonnés voient tes paniers avant tout le monde.</p>
      ${!pro ? '<button class="b" data-sec="atout">Découvrir Hopdurab Pro</button>' : on ? `<div class="kpv" role="group" aria-label="Combien de temps avant ?">${[10, 15, 30].map(x => `<button data-ab="priv" data-v="${x}" aria-pressed="${on === x}">${x} min</button>`).join('')}</div><p class="m">Exemple, si tu publies maintenant :</p><div class="kpx"><b data-nt>${hmNow()}</b><span>Tes abonnés reçoivent l'alerte</span><b class="o" data-nt>${more(on)}</b><span>Tout le monde peut réserver</span></div>` : ''}</section>
    <section class="kfb"><h2>Ce qu'ils t'apportent</h2>${sh.all ? `<p class="m">${k} paniers sur 10 sont pris par tes abonnés, sur 30 jours.</p><div class="kpb" role="img" aria-label="${k} sur 10">${[...Array(10)].map((_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</div>` : '<p class="m">On te le dira après tes premières ventes.</p>'}</section></div><p class="m">Tu vois le nombre, jamais les noms ni les e-mails.</p>`;
};
const fanPoster = s => dlg(`<div class="poster" data-nt><div class="pl">${MARK}</div><h2>Suivez-nous, et passez avant tout le monde</h2><div class="qr" data-qr="${esc(APP_URL)}site/#/commerce/${esc(s.id)}"></div><p>Scannez, puis touchez « S'abonner ». C'est gratuit.</p><b class="pn">${esc(s.name)}</b><small>Les invendus du jour, à prix réduit</small></div><p class="np row" style="margin-top:18px"><button class="b y" data-print>Imprimer ou enregistrer en PDF</button></p>`) || qrs();

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-ab]'); if (!t) return; e.preventDefault(); const s = cur(), a = t.dataset.ab, p = ui.pro; if (!s) return;
  if (a === 'oui') return propPub(t, s); if (a === 'affiche') return fanPoster(s);
  if (a === 'last') { const o = D.offers.find(x => x.id === t.dataset.id); return o && lastDlg(o); }
  if (a === 'lastgo') return go(t, {o:'offer_last', id:t.dataset.id, price:+t.dataset.v}, 'Prix baissé, tes abonnés sont prévenus.').then(ok => { if (ok) { closeDlg(); paint(true); } });
  if (a === 'non') return go(t, {o:'prop_no', id:s.id}, 'D\'accord, pas aujourd\'hui.');
  if (a === 'fini') { p.pubd = null; return paint(true); }
  if (a === 'annule') { const l = p.pubd.ids; p.pubd = null; return go(t, l.map(id => ({o:'offer_del', id})), 'Annulé, rien n\'est en vente.').then(() => paint(true)); }
  if (a === 'mod') { p.lot = propL(s).map(x => newRow(s, {title:x.title, desc:x.desc || '', cat:x.cat, old:String(x.old).replace('.', ','), price:String(x.price).replace('.', ','), qty:String(x.qty), from:x.from, to:x.to, tags:[...x.tags || []], allerg:[...x.allerg || []], fr:VDFRAIS.from(x, x.cat), known:true, data:x.photo && D.photos[x.photo] || null})); p.when = 'now'; p.sec = 'publier'; paint(true); return scrollTo(0, 0); }
  if (a === 'priv') { const v = +t.dataset.v; return go(t, {o:'pro_x', id:s.id, p:{priv:v}}, v ? `Tes abonnés ont ${v} minutes d'avance.` : 'Tes paniers sont visibles par tous tout de suite.').then(() => paint(true)); }
});
document.addEventListener('submit', e => {
  const f = e.target; if (!f.dataset || f.dataset.abF !== 'date') return; e.preventDefault(); e.stopPropagation(); const s = cur(), m = {}; let bad = '';
  f.querySelectorAll('[data-pd]').forEach(x => { const o = s.prop.find(y => y.k === x.dataset.pd), old = o.fresh || {}, r = {k:old.k || 'dlc', d:x.querySelector('input').value, n:'', cold:!!old.cold}; bad = bad || VDFRAIS.bad(r, o.cat, today()); m[o.k] = VDFRAIS.out(r, o.cat); });
  $('#pdE').textContent = bad; if (!bad) { closeDlg(); propPub(null, s, m); }
}, true);
