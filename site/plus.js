/* Hopdurab, la suite du site : alertes, reçu en PDF, page de vente, modèles de semaine, aide et mission. */

/* ---------- Alertes ----------
   Une alerte de commerce est l'identifiant du commerce. Une alerte sur mesure est un mot que la base sait lire (vd.want) :
   a_catégorie_prix en centimes_heure_régime_latitude_longitude, avec x quand la personne n'a rien demandé.
   La position est arrondie à 1 km environ. */
const AKM = 6, awords = () => (me() && me().alerts || []);
const aread = w => { const q = w.split('_'); return q[0] === 'a' && q.length === 7 ? {cat:q[1] === 'x' ? '' : q[1], max:q[2] === 'x' ? 0 : +q[2] / 100, at:q[3] === 'x' ? '' : q[3].slice(0, 2) + ':' + q[3].slice(2), tag:q[4] === 'x' ? '' : q[4], pos:q[5] === 'x' ? null : [+q[5] / 100, +q[6] / 100]} : null; };
const awrite = a => ['a', a.cat || 'x', a.max ? Math.round(a.max * 100) : 'x', a.at ? a.at.replace(':', '') : 'x', a.tag || 'x', ...(a.pos ? a.pos.map(v => Math.round(v * 100)) : ['x', 'x'])].join('_');
const wants = (a, o, s) => (!a.cat || o.cat === a.cat) && (!a.max || o.price <= a.max) && (!a.at || o.to > a.at) && (!a.tag || (o.tags || []).includes(a.tag)) && (!a.pos || s.lat != null && hav(a.pos, [s.lat, s.lng]) <= AKM * 1000);
const alerted = () => { const l = awords().map(aread).filter(Boolean); return tonight().filter(o => l.some(a => wants(a, o, shopOf(o.shopId)))); };
const kept = () => awords().filter(w => /^p_/.test(w)), alertN = () => awords().filter(aread).length + kept().length;
function alertsHtml() {
  const own = awords().map(w => [w, aread(w)]).filter(x => x[1]), opt = (l, all) => `<option value="">${all}</option>` + l.map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  return `<form data-f="alert" class="alf"><label>Je cherche<select id="al-cat">${opt(Object.entries(CATS).map(([k, c]) => [k, c.l]), 'Tout')}</select></label><label>Prix maximum<select id="al-max">${opt([3, 4, 5, 6, 8, 10, 15].map(n => [n, eur(n)]), 'Peu importe')}</select></label><label>Je passe après<select id="al-at">${opt([17, 18, 19, 20, 21].map(h => [h + ':00', VDL.h12 ? h + ':00' : h + ' h']), 'Peu importe')}</select></label><label>Régime<select id="al-tag">${opt(Object.entries(TAGS), 'Tous')}</select></label>
    ${ui.pos ? `<p class="m">Dans un rayon de ${AKM} km autour de toi. Ta position est arrondie à 1 km environ avant d'être gardée.</p>` : `<p class="m">Sans ta position, l'alerte vaut pour tous les commerces. <button type="button" class="ln" data-geo>Utiliser ma position</button></p>`}<button class="b">Créer l'alerte</button></form>
    ${own.length ? `<h2>Mes alertes</h2>${own.map(([w, a]) => { const n = tonight().filter(o => wants(a, o, shopOf(o.shopId))).length; return `<div class="li1"><div class="row"><b>${a.cat ? catOf(a.cat).l : 'Tout'}</b>${a.max ? `<span class="tag">${eur(a.max)} maximum</span>` : ''}${a.at ? `<span class="tag">après ${VDL.h12 ? a.at : +a.at.slice(0, 2) + ' h'}</span>` : ''}${a.tag ? `<span class="tag">${esc(TAGS[a.tag] || a.tag)}</span>` : ''}${a.pos ? '<span class="tag">Près de toi</span>' : ''}</div><div class="row"><span class="m">${n ? pl(n, 'offre') + ' aujourd\'hui' : 'Rien aujourd\'hui'}</span><button class="ln" data-aldel="${esc(w)}">Supprimer</button></div></div>`; }).join('')}` : ''}
    ${SUIVI.list()}
    ${!own.length && !kept().length ? '<p class="m">Tu reçois un message quand un panier correspond. Active les notifications dans Paramètres pour être prévenu même quand le site est fermé.</p>' : ''}`;
}

/* ---------- Reçu en PDF, fabriqué ici, sans service extérieur ---------- */
const CP = {'€':'\x80', '’':'\x92', '‘':'\x91', '–':'\x96', '—':'\x97', '…':'\x85', 'œ':'\x9c', 'Œ':'\x8c'};
const latin = s => String(s).replace(/[\u202f\u00a0]/g, ' ').replace(/[^\x00-\xff]/g, c => CP[c] || '?').replace(/[\\()]/g, '\\$&').replace(/[\r\n]+/g, ' ');
const eurFr = n => (+n || 0).toLocaleString('fr-FR', {style:'currency', currency:'EUR'});
/* Largeur d'un montant en Helvetica, pour l'aligner à droite */
const wide = (s, z) => [...String(s).replace(/[\u202f\u00a0]/g, ' ')].reduce((t, c) => t + (/[ ,.]/.test(c) ? .278 : .556), 0) * z;
function makePdf(ops) {
  const body = ops.join('\n'), o = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</R 5 0 R/B 6 0 R>>>>/Contents 4 0 R>>', `<</Length ${body.length}>>\nstream\n${body}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>'];
  let f = '%PDF-1.4\n'; const at = o.map((x, i) => { const p = f.length; f += `${i + 1} 0 obj\n${x}\nendobj\n`; return p; }), x = f.length;
  f += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${o.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return new Blob([Uint8Array.from(f, c => c.charCodeAt(0))], {type:'application/pdf'});
}
function receiptPdf(id) {
  const r = D.res.find(x => x.id === id), s = D.shops.find(x => x.id === r.shopId) || {name:'Commerce', addr:''}, T = (x, y, z, t, b) => `BT /${b ? 'B' : 'R'} ${z} Tf ${x} ${y} Td (${latin(t)}) Tj ET`, R = (y, z, t, b) => T((547 - wide(t, z)).toFixed(1), y, z, t, b), day = new Date(r.date + 'T12:00').toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'});
  const l = [['Prix normal', eurFr(r.old * r.qty)], ['Prix Hopdurab', eurFr(r.price * r.qty)], ['Tu as économisé', eurFr((r.old - r.price) * r.qty)]];
  const blob = makePdf(['.91 .94 .85 rg 0 702 595 140 re f', '.07 .23 .16 rg', T(48, 766, 30, 'Hopdurab', 1), T(48, 734, 13, `Reçu ${r.code}, ${day}`), T(48, 650, 16, s.name, 1), T(48, 631, 11, s.addr), T(48, 580, 13, `${r.qty} x ${r.title}`, 1), ...l.flatMap((x, i) => [T(48, 552 - i * 24, 12, x[0]), R(552 - i * 24, 12, x[1])]), '.8 .85 .74 RG 1 w 48 482 m 547 482 l S', T(48, 454, 15, 'Total', 1), R(454, 15, eurFr(r.pay.amount), 1), T(48, 400, 10, 'Paiement simulé pendant la phase de test. Ce reçu n\'est pas une facture.')]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `recu-hopdurab-${r.code}.pdf`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- Page de vente ---------- */
const PRE = {boul:[6, 4, 6], pizza:[4, 5, 6], fruit:[8, 4, 6], patis:[4, 6, 5], trait:[5, 6, 5]};
const YES = AIDE.YES; /* les questions des commerçants, communes avec la page Aide */
const faq = l => l.map(q => `<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('');
PAGES.partenaire = {t:'Ouvrir un commerce', html:() => { const x = calc(), pc = Math.round(x.com * 1000) / 10, join = '<button class="b" data-signup="merchant">Inscrire mon commerce</button>', li = l => `<ul class="ofl">${l.map(t => `<li>${IC.ok}<span>${t}</span></li>`).join('')}</ul>`, best = PROL.slice(0, 3), more = PROL.slice(3); return `<div class="hero"><div class="wrap sell" style="padding-block:14px 30px"><div><h1>Vends ce que tu allais jeter</h1><p>Produits de la veille, dates proches, surplus : mets-les en vente. Les clients réservent, paient d'avance et viennent les chercher.</p><div class="row" style="margin-top:28px">${join}</div></div><div class="sellp">${cpic('boul', 1100)}<div><span class="m">Commission</span><div class="num">${pc} %</div><span class="m">seulement quand tu vends</span></div></div></div></div>
  <section class="wrap"><h2>Comment tu vends</h2><ol class="etp">${[['Tu publies', 'Une photo, deux prix, et c\'est en vente.'], ['Un client réserve', 'Il paie d\'avance, sur son téléphone.'], ['Il passe le chercher', 'Tu scannes son code, tu donnes le sac.']].map(e => `<li><h3>${e[0]}</h3><p>${e[1]}</p></li>`).join('')}</ol></section>
  <section class="wrap" id="for" style="padding-top:0"><h2>Choisis ta formule</h2><div class="frm">
    <div><h3>Sans abonnement</h3><div class="num">0 €</div><p class="m">par mois, pour toujours.</p>${li(['Publier et vendre tes paniers', 'Planifier ta semaine', 'Suivre tes ventes et tes factures', 'Répondre aux avis'])}<button class="b s" data-signup="merchant">Commencer gratuitement</button></div>
    <div class="frp"><span class="frt">1er mois offert</span><h3>Hopdurab Pro</h3><div class="num">${eur(proPrice())}</div><p class="m">par mois, sans engagement.</p><ul class="ofl">${best.map(([i, t, d]) => `<li>${IC[i]}<span><b>${t}</b><small>${d}</small></span></li>`).join('')}</ul><details><summary>Voir les autres avantages du Pro</summary><ul class="ofl">${more.map(([i, t, d]) => `<li>${IC[i]}<span><b>${t}</b><small>${d}</small></span></li>`).join('')}</ul></details><button class="b" data-signup="merchant">Essayer 1 mois gratuit</button>${CAROTTE.svg('pro')}</div></div>
    <p style="margin-top:20px"><b>Dans les deux cas : ${pc} % de commission, seulement quand c'est vendu. Les frais de carte bancaire sont compris.</b></p></section>
  <section class="wrap" style="max-width:900px;padding-top:0"><h2 style="margin-bottom:10px">Questions fréquentes</h2><details id="sim"><summary>Calculer ce que tu récupères par mois</summary><div class="sim"><div><h3>Ce que tu récupères par mois</h3><div class="num" id="cNet">${eur(x.net)}</div><p class="m">Estimation si tout est vendu, commission de ${pc} % déjà enlevée.</p></div><div class="stack" style="gap:18px"><div class="row" role="group" aria-label="Exemples">${Object.keys(PRE).map(k => `<button class="b s sm" data-pre="${k}" aria-pressed="${x.c.k === k}">${CATS[k].l}</button>`).join('')}</div>${[['n', 'Paniers par jour', 1, 30, x.c.n], ['p', 'Prix d\'un panier', 1, 20, eur(x.c.p)], ['d', 'Jours par semaine', 1, 7, x.c.d]].map(r => `<label><span class="row sp"><span>${r[1]}</span><b id="c-${r[0]}L">${r[4]}</b></span><input type="range" data-calc="${r[0]}" min="${r[2]}" max="${r[3]}" value="${x.c[r[0]]}"></label>`).join('')}</div></div></details>${faq(YES)}<p style="margin-top:28px">${join}</p></section>`; }};

/* ---------- Aide et assistance ---------- (aide.js, commun avec l'app) */
const hzDay = t => { const d = new Date(t), k = x => x.toDateString(), y = new Date(); y.setDate(y.getDate() - 1); return k(d) === k(new Date()) ? VDL.t('Aujourd\'hui') : k(d) === k(y) ? VDL.t('Hier') : d.toLocaleDateString(VDL.loc, {day:'numeric', month:'long'}); }, hzHour = t => new Date(t).toLocaleTimeString(VDL.loc, {hour:'2-digit', minute:'2-digit', hour12:VDL.h12});
const hzRes = r => ({id:r.id, title:r.title, sub:`${(D.shops.find(s => s.id === r.shopId) || {name:''}).name}, ${dfr(r.date)}`});
AIDE.start({me, tr:x => VDL.t(x), ready:() => DEMO || D.helpOk, at:() => ui.arg, url:x => '#/aide' + (x ? '/' + encodeURIComponent(x) : ''), go:x => { const h = '#/aide' + (x ? '/' + encodeURIComponent(x) : ''); if (location.hash === h) paint(true); else location.hash = h; },
  list:() => (D.tickets || []).filter(t => me() && t.userId === me().id), photo:id => (D.photos || {})[id], bookings:() => myRes().filter(r => r.status !== 'cancelled').slice(0, 5).map(hzRes), booking:id => { const r = D.res.find(x => x.id === id); return r && hzRes(r); },
  merchant:() => trader(me()), time:t => `${hzDay(t)}, ${hzHour(t)}`, day:hzDay, hour:hzHour, act:o => act(o), toast, refresh:() => paint(true), login:() => authDlg('in', 'client'), shrink:f => shrink(f), zoom:src => dlg(`<img src="${esc(src)}" alt="Photo jointe" style="display:block;max-width:100%;border-radius:20px">`)});
PAGES.aide = {t:'Aide', html:() => `<div class="wrap" style="padding-block:28px 60px">${AIDE.page()}</div>`, after:() => AIDE.after()};

/* ---------- Notre mission ---------- */
PAGES.mission = {t:'Notre mission', html:() => `<div class="hero"><div class="wrap mis" style="padding-block:14px 30px"><div><h1>Que rien de bon ne finisse à la poubelle</h1><p>Chaque jour, des commerces jettent du pain, des plats et des fruits encore bons. Hopdurab les fait connaître aux gens qui habitent juste à côté.</p></div>${cpic('fruit', 1100)}</div></div>
  <section class="wrap mis">${cpic('trait', 900)}<div><h2>Des commerces vérifiés un par un</h2><ol><li>Le commerçant donne son numéro SIRET.</li><li>On le compare au registre officiel des entreprises.</li><li>L'équipe Hopdurab valide la fiche avant toute vente.</li></ol><p>Seuls les clients qui ont retiré un panier peuvent laisser un avis.</p></div></section>
  <section class="wrap"><h2>Comment on calcule l'impact</h2><div class="trois"><div><h3 class="num" style="font-size:44px">0,3 kg</h3><p>de nourriture comptés par panier retiré.</p></div><div><h3 class="num" style="font-size:44px">2,5 kg</h3><p>de CO₂ comptés par kilo de nourriture sauvée.</p></div><div><h3>Des estimations</h3><p>Ces chiffres donnent un ordre de grandeur. Le vrai poids change d'un panier à l'autre.</p></div></div></section>
  <section class="wrap" style="padding-top:0"><h2>Ce qu'on s'engage à faire</h2><div class="trois"><div><h3>Aucun frais pour toi</h3><p>Tu paies le prix du panier, rien de plus.</p></div><div><h3>Tu sais ce que tu achètes</h3><p>Le contenu, l'heure et les allergènes sont écrits avant de réserver.</p></div><div><h3>Rien de caché</h3><p>Une offre mise en avant contre paiement porte toujours la mention « Sponsorisé ».</p></div></div></section>
  <section class="black"><div class="wrap row sp" style="gap:24px"><h2>Regarde ce qu'il reste aujourd\'hui</h2><a class="b" href="#/offres">Voir les offres</a></div></section>`};

/* ---------- Modèles de semaine ---------- */
const MK = 'voisidrop.site.models', models = () => { try { return JSON.parse(localStorage.getItem(MK)) || []; } catch (e) { return []; } }, keepModels = l => { try { localStorage.setItem(MK, JSON.stringify(l)); } catch (e) { toast('Ce navigateur ne garde rien : le modèle n\'est pas enregistré.'); } };
/* Ce qui a été publié à la main les 7 derniers jours, regroupé par produit, sans ce qui est déjà dans la semaine */
/* Une date écrite sur le produit devient « se garde tant de jours », pour revenir chaque semaine */
const frWeek = o => { const {d, ...f} = o.fresh || {}; return d ? {...f, n:Math.max(0, Math.round((new Date(d + 'T12:00') - new Date(o.date + 'T12:00')) / 864e5))} : f; };
function lastWeek(s) {
  const m = new Map(), has = new Set(D.scheds.filter(c => c.shopId === s.id).map(c => c.tpl.title));
  D.offers.filter(o => o.shopId === s.id && !isCmd(o) && o.date >= ago(7) && o.date <= today() && !has.has(o.title)).sort((a, b) => a.created - b.created).forEach(o => { const x = m.get(o.title) || {days:[]}, k = new Date(o.date + 'T12:00').getDay(); if (!x.days.includes(k)) x.days.push(k); x.tpl = {cat:o.cat, title:o.title, desc:o.desc || '', old:o.old, price:o.price, qty:o.qty0 || o.qty || 1, from:o.from, to:o.to, tags:o.tags || [], allerg:o.allerg || [], fresh:frWeek(o), photo:o.photo || null}; m.set(o.title, x); });
  return [...m.values()].map(x => ({...x, at:addMin(x.tpl.from, -60), on:true}));
}
const lines = l => `<div>${l.map(c => `<div class="li1"><span><b>${esc(c.tpl.title)}</b><br><span class="m">${SEM.filter(d => c.days.includes(d)).map(d => cap(JOURS[d])).join(', ')}</span></span><span>${c.tpl.qty} × ${eur(c.tpl.price)}</span></div>`).join('')}</div>`;
const modelBar = s => { const l = models().filter(m => m.shop === s.id), n = D.scheds.filter(c => c.shopId === s.id).length, w = lastWeek(s).length; return `<div class="row" style="margin-bottom:20px">${w ? `<button class="b" data-lastweek>Reprendre la semaine passée</button>` : ''}${n ? '<button class="b s" data-msave>Enregistrer comme modèle</button>' : ''}${l.map(m => `<button class="b s" data-mopen="${esc(m.id)}">${esc(m.name)}</button>`).join('')}</div>`; };
const schedOps = (s, l) => l.map(c => ({o:'sched_new', id:uid(), p:{shopId:s.id, tpl:c.tpl, days:c.days, at:c.at, on:true}}));

/* ---------- À faire aujourd'hui ---------- */
function todo(s) {
  const t = today(), l = [], add = (a, b, sec) => l.push([a, b, sec]), na = D.reviews.filter(v => v.shopId === s.id && !v.hidden && !v.reply).length;
  if (!isClosed(s) && !D.offers.some(o => o.shopId === s.id && o.date === t)) add('Rien en ligne aujourd\'hui', 'Publier', 'publier');
  if (na) add(na > 1 ? `${na} avis attendent ta réponse` : 'Un avis attend ta réponse', 'Répondre', 'avis');
  if (!D.scheds.some(c => c.shopId === s.id && c.on)) add('Prépare ta semaine pour ne plus y penser', 'Préparer', 'semaine');
  if (!s.note) add('Ajoute une consigne de retrait à ta fiche', 'Compléter', 'fiche');
  return l.length ? `<h2>À faire</h2><div class="todo">${l.slice(0, 3).map(x => `<div><span>${x[0]}</span><button class="b s sm" data-sec="${x[2]}">${x[1]}</button></div>`).join('')}</div>` : '';
}

/* ---------- Gestes ---------- */
window.plusClick = (d, t) => {
  const s = me() && cur();
  if (d.alert) { SUIVI.follow(d.alert, false); return true; }
  if (d.aldel) { go(t, {o:'me', p:{alerts:awords().filter(x => x !== d.aldel)}}, 'Alerte supprimée.'); return true; }
  if (d.pdf) { receiptPdf(d.pdf); return true; }
  if (d.goto) { $('#' + d.goto).scrollIntoView({behavior:still ? 'auto' : 'smooth', block:d.goto === 'for' ? 'start' : 'center'}); return true; }
  if (d.pre) { const [n, p, j] = PRE[d.pre]; ui.calc = {n, p, d:j, k:d.pre}; const y = scrollY; paint(true); scrollTo(0, y); return true; }
  if (!s) return false;
  if ('lastweek' in d) { dlg(`<h2>Reprendre la semaine passée</h2><p style="margin:8px 0 14px">Ces paniers reviendront chaque semaine, aux mêmes jours.</p>${lines(lastWeek(s))}<p style="margin-top:20px"><button class="b" data-lastok>Ajouter à ma semaine</button></p>`); return true; }
  if ('lastok' in d) { go(t, schedOps(s, lastWeek(s)), 'Ajouté à ta semaine.').then(ok => { if (ok) closeDlg(); paint(true); }); return true; }
  if ('msave' in d) { dlg('<h2>Enregistrer comme modèle</h2><p class="m" style="margin:8px 0 14px">Par exemple « Été » ou « Fêtes ». Le modèle reste dans ce navigateur.</p><form data-f="model" class="stack"><label>Nom du modèle<input id="mo-n" maxlength="30" required></label><button class="b">Enregistrer</button></form>'); return true; }
  if (d.mopen) { const m = models().find(x => x.id === d.mopen); if (m) dlg(`<h2>${esc(m.name)}</h2><p style="margin:8px 0 14px">Ce modèle remplace tout ce qui est dans ta semaine.</p>${lines(m.list)}<div class="row" style="margin-top:20px"><button class="b" data-mok="${esc(m.id)}">Remplacer ma semaine</button><button class="b s red" data-mdel="${esc(m.id)}">Supprimer le modèle</button></div>`); return true; }
  if (d.mok) { const m = models().find(x => x.id === d.mok); go(t, [...D.scheds.filter(c => c.shopId === s.id).map(c => ({o:'sched_del', id:c.id})), ...schedOps(s, m.list)], 'Ta semaine est prête.').then(ok => { if (ok) closeDlg(); paint(true); }); return true; }
  if (d.mdel) { keepModels(models().filter(x => x.id !== d.mdel)); closeDlg(); paint(true); toast('Modèle supprimé.'); return true; }
  return false;
};
window.plusSubmit = (k, f, b) => {
  if (k === 'alert') { const w = awrite({cat:$('#al-cat').value, max:+$('#al-max').value, at:$('#al-at').value, tag:$('#al-tag').value, pos:ui.pos}); if (awords().includes(w)) toast('Tu as déjà cette alerte.'); else { b.focus(); go(b, {o:'me', p:{alerts:[...awords(), w]}}, 'Alerte créée.').then(ok => ok && paint(true)); } return true; }
  if (k === 'model') { const s = cur(); keepModels([...models(), {id:uid(), shop:s.id, name:$('#mo-n').value.trim(), list:D.scheds.filter(c => c.shopId === s.id).map(c => ({tpl:c.tpl, days:c.days, at:c.at}))}].slice(-20)); closeDlg(); paint(true); toast('Modèle enregistré.'); return true; }
  return false;
};
window.plusInput = () => false;
