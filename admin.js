/* Hopdurab Admin : même base que l'app. En démo : données d'exemple, ou celles de l'app dans ce navigateur. */
{
const NET = window.VDNET || {on:false, configured:false};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', '\'':'&#39;'}[c]));
const eur = n => (+n || 0).toLocaleString('fr-FR', {style:'currency', currency:'EUR'}), int = n => (+n || 0).toLocaleString('fr-FR');
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = (n = 0) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return key(d); };
const dfr = k => k ? new Date(k + 'T12:00').toLocaleDateString('fr-FR', {day:'numeric', month:'short', year:'numeric'}) : '–';
const at = t => t ? new Date(t).toLocaleString('fr-FR', {day:'numeric', month:'short', year:'2-digit', hour:'2-digit', minute:'2-digit'}) : '–';
const CATS = {boul:'Boulangerie', patis:'Pâtisserie', pizza:'Pizzeria', trait:'Traiteur', fruit:'Primeur', bouch:'Boucherie', epic:'Épicerie'};
const SST = {active:['Actif', 'ok'], pending:['À valider', 'wait'], fix:['À corriger', 'wait'], refused:['Refusé', 'bad'], suspended:['Suspendu', 'bad']};
const BST = {pending:['À retirer', 'wait'], done:['Récupéré', 'ok'], cancelled:['Annulé', 'bad'], noshow:['Non récupéré', '']};
const PST = {authorized:'Bloqué', captured:'Payé', released:'Débloqué', refunded:'Remboursé', counter:'Au comptoir'};
const REASONS = {closed:'Commerce fermé', wrong:'Panier non conforme', bad:'Produit abîmé ou périmé', allerg:'Allergène non signalé', other:'Autre problème'};
const TEAM = {owner:['Propriétaire', 'Tout, y compris les réglages et l\'équipe'], manager:['Gestionnaire', 'Commerces, clients, remboursements, avis et messages'], support:['Support', 'Litiges, avis et remboursements'], reader:['Lecture seule', 'Tout regarder, sans rien changer. Les e-mails sont cachés']};
const ROLE = {client:'Client', merchant:'Commerçant', admin:'Équipe'}, DAYL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const RIGHTS = {manager:['shops', 'users', 'refund', 'reviews', 'message'], support:['refund', 'reviews']};
const I = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const TABS = {
  dash:['Tableau de bord', I('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>')], shops:['Commerces', I('<path d="M3 10l2-6h14l2 6M4 10h16M5 10v10h14V10M10 20v-5h4v5"/>')],
  users:['Clients et comptes', I('<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6"/>')], offers:['Offres', I('<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>')],
  res:['Réservations', I('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10"/>')], payouts:['Virements', I('<path d="M3 7h18v11H3zM3 11h18M7 15h4"/>')], disputes:['Litiges et avis', I('<path d="M4 5h16v11H9l-5 4zM12 8v3M12 13v.5"/>')],
  zones:['Quartiers à couvrir', I('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>')],
  settings:['Réglages et messages', I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')], security:['Équipe et sécurité', I('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4"/>')]
};

/* ---------- Données ---------- */
const blank = () => ({shops:[], offers:[], res:[], reviews:[], issues:[], scheds:[], users:[], log:[], photos:{}, settings:{commission:.2, boostPrice:4.99, maxBoost:3, proPrice:14.99}, session:null});
const DK = 'voisidrop.admin.demo';
const read = k => { try { return JSON.parse((localStorage.getItem(k) || 'null').replace(/VoisiDrop|Yadurab/g, 'Hopdurab')); } catch (e) { return null; } };
let src = read('voisidrop.admin.src') === 'app' && read('localdrop.v1') ? 'app' : 'ex', D = blank();
const ui = {tab:TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'dash', per:30, metric:'vol', gran:'day', table:false, t:{}, open:null, dsp:'open', logq:''};

function example() {
  let x = 20261219; const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648, pick = a => a[Math.floor(rnd() * a.length)], d = blank(), now = Date.now();
  const N = [['Boulangerie du Marché', 'boul'], ['Pizza Nonna', 'pizza'], ['Le Panier Frais', 'fruit'], ['Chez Sam Traiteur', 'trait'], ['Douceurs & Co', 'patis'], ['Fournil des Lilas', 'boul'], ['Primeur Jaurès', 'fruit'], ['La Table de Zoé', 'trait'], ['Maison Feuillette', 'patis'], ['Pizzeria Vesuvio', 'pizza']];
  const A = ['place du Marché', 'rue des Lilas', 'avenue Jean-Jaurès', 'rue de la Gare', 'rue Victor-Hugo'], F = ['Camille', 'Lucas', 'Inès', 'Noé', 'Sarah', 'Hugo', 'Léa', 'Yanis', 'Manon', 'Adam', 'Chloé', 'Rayan', 'Jade', 'Tom', 'Lina', 'Louis', 'Nora', 'Paul', 'Emma', 'Malo'];
  const P = {boul:[['4 viennoiseries du jour', 6, 3], ['2 pains du jour', 5, 2.5]], pizza:[['Pizza entière du jour', 11, 5.5], ['4 parts de pizza', 12, 6]], fruit:[['Panier fruits et légumes 3 kg', 9, 4.5], ['2 kg de fruits bien mûrs', 6, 3]], trait:[['2 plats du jour', 16, 8], ['Assortiment de salades', 9, 4.5]], patis:[['Box de 4 pâtisseries', 14, 7], ['3 parts de gâteau', 9, 4.5]]};
  d.session = 'e-me'; d.users.push({id:'e-me', role:'admin', team:'owner', name:'Toi', email:'admin@exemple.test', status:'active', created:now - 90 * 864e5}, {id:'e-s', role:'admin', team:'support', name:'Alex', email:'alex@exemple.test', status:'active', created:now - 40 * 864e5});
  N.forEach(([name, cat], i) => { const o = 'm' + i; d.users.push({id:o, role:'merchant', name:pick(F), email:`commerce${i + 1}@exemple.test`, status:'active', created:now - (95 - i * 6) * 864e5, shopIds:['x' + i]});
    d.shops.push({id:'x' + i, name, cat, addr:`${3 + i * 4} ${A[i % 5]}`, lat:48.8566 + (rnd() - .5) * .02, lng:2.3522 + (rnd() - .5) * .03, fixed:true, hours:[null, ...Array(6).fill(['07:30', '19:30'])], win:60, note:'', boost:i === 1 || i === 5, status:i === 8 ? 'pending' : i === 9 ? 'suspended' : 'active', owner:o, siret:'1234567890' + String(1000 + i), ibanEnd:'00' + (10 + i), created:now - (95 - i * 6) * 864e5}); });
  for (let i = 0; i < 64; i++) d.users.push({id:'c' + i, role:'client', name:F[i % 20], email:`${F[i % 20].normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase()}${i}@exemple.test`, quarter:pick(['Centre-ville', 'Gare', 'Les Lilas', '']), status:i === 41 ? 'suspended' : 'active', created:now - Math.floor(rnd() * 90) * 864e5});
  for (let n = 89; n >= 0; n--) {
    const k = day(-n), wd = new Date(k + 'T12:00').getDay(); if (!wd) continue;
    d.shops.filter(s => s.status !== 'pending' && s.created < now - n * 864e5).forEach(s => {
      if (s.status === 'suspended' && n < 12) return;
      P[s.cat].forEach((p, j) => {
        if (rnd() < .35) return; const q = 2 + Math.floor(rnd() * 5), o = {id:`o${s.id}${n}${j}`, shopId:s.id, cat:s.cat, title:p[0], desc:'', old:p[1], price:p[2], qty:q, qty0:q, from:'18:30', to:n ? '19:30' : '23:59', date:k, created:now - n * 864e5 - 3e6, tags:[], allerg:[]}; d.offers.push(o);
        while (o.qty > 0 && rnd() < .28 + (90 - n) / 90 * .42 + (wd > 4 ? .1 : 0)) {
          o.qty--; const c = d.users[12 + Math.floor(rnd() * rnd() * 64)], z = rnd(), st = !n && z < .6 ? 'pending' : z < .05 ? 'cancelled' : z < .09 ? 'noshow' : 'done', cr = n ? new Date(k + 'T17:00').getTime() + Math.floor(rnd() * 5e6) : now - 6e6 - Math.floor(rnd() * 5e6), id = 'r' + d.res.length;
          d.res.push({id, userId:c.id, shopId:s.id, offerId:o.id, title:o.title, price:o.price, old:o.old, qty:1, code:Array.from({length:4}, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(rnd() * 32)]).join(''), date:k, from:o.from, to:o.to, status:st, cancelledBy:st === 'cancelled' ? 'me' : null, created:cr, doneAt:st === 'done' ? cr + 54e5 : null, com:.2, pay:{status:{pending:'authorized', cancelled:'released'}[st] || 'captured', method:'card', amount:o.price, at:cr}});
          if (st === 'done' && rnd() < .16) { const stars = pick([5, 5, 5, 4, 4, 3, 2]); d.reviews.push({id:'v' + id, shopId:s.id, resId:id, userId:c.id, name:c.name, stars, tags:[], text:pick(['Très bon et généreux.', 'Parfait pour le petit-déjeuner.', 'Un peu sec mais bon prix.', 'Accueil sympa !', '']), at:cr + 6e6, reply:null}); }
        }
      });
    });
  }
  const last = d.res.filter(r => r.status === 'done').slice(-40);
  [['bad', 'Deux viennoiseries étaient moisies.'], ['wrong', 'Il manquait un article dans le panier.'], ['closed', 'Le rideau était baissé à 18 h 45.']].forEach(([reason, text], i) => { const r = last[i * 9]; if (r) d.issues.push({id:'i' + i, resId:r.id, shopId:r.shopId, userId:r.userId, reason, text, photo:null, at:r.created + 8e6, status:'open'}); });
  const bad = d.reviews.filter(v => v.stars < 4 && v.text).slice(-2); bad.forEach(v => { v.reported = true; });
  d.log = [['Commerce validé : Pizza Nonna', 'x1', 60], ['Commerce suspendu : Pizzeria Vesuvio (fiche incomplète)', 'x9', 12], ['Équipe : alex@exemple.test → support', 'e-s', 40], ['Demande d\'inscription : Maison Feuillette', 'x8', 1]].map(([what, ref, n]) => ({at:now - n * 864e5, who:'admin@exemple.test', what, ref})).sort((a, b) => b.at - a.at);
  return d;
}
function load() {
  if (NET.on) return; const k = src === 'app' ? 'localdrop.v1' : DK; let s = read(k);
  if (src === 'ex' && (!s || s.day !== day())) { s = example(); s.day = day(); try { localStorage.setItem(DK, JSON.stringify(s)); } catch (e) {} }
  D = {...blank(), ...s};
}
function store() { try { localStorage.setItem(src === 'app' ? 'localdrop.v1' : DK, JSON.stringify(D)); } catch (e) { toast('Mémoire du navigateur pleine : ce changement ne sera pas gardé.'); } }
const by = (l, id) => (D[l] || []).find(x => x.id === id);
const shopN = id => (by('shops', id) || {name:'Commerce'}).name, userN = id => id ? (by('users', id) || {name:'Client'}).name : src === 'app' && !NET.on ? 'Client d\'exemple' : 'Compte supprimé';
const meU = () => by('users', D.session) || {}, team = () => NET.on ? D.team : 'owner';
const can = w => team() === 'owner' || (RIGHTS[team()] || []).includes(w);
const paid = r => r.pay && (r.pay.status === 'captured' || (r.pay.status === 'counter' && r.status === 'done')), amt = r => +(r.pay && r.pay.amount !== undefined ? r.pay.amount : r.price * r.qty) || 0;
const comOf = r => Math.round(amt(r) * (r.com === undefined ? D.settings.commission : r.com) * 100 + 1e-6) / 100;
const openIssues = () => D.issues.filter(i => i.status === 'open'), flagged = () => D.reviews.filter(v => v.reported && !v.hidden);

/* En démo, les mêmes règles que la base, en plus court */
function local(o) {
  const log = (what, ref) => { D.log.unshift({at:Date.now(), who:meU().email || 'admin (démo)', what, ref}); D.log.length = Math.min(D.log.length, 400); };
  const msg = (id, txt) => { const u = by('users', id); if (u) u.inbox = [{id:'m' + Math.random().toString(36).slice(2), at:Date.now(), txt, offerId:null, read:false}, ...(u.inbox || [])].slice(0, 30); };
  const stop = m => { throw new Error(m); };
  const back = r => { const p = r.pay = r.pay || {status:'counter'}; if (p.status === 'captured') { p.status = 'refunded'; p.refundedAt = Date.now(); } else if (p.status === 'authorized') p.status = 'released';
    if (r.status === 'pending') { r.status = 'cancelled'; r.cancelledBy = 'admin'; const f = by('offers', r.offerId); if (f) f.qty += r.qty; } };
  const s = by('shops', o.id), u = by('users', o.id), r = by('res', o.id), v = by('reviews', o.id), i = by('issues', o.id), f = by('offers', o.id), why = (o.why || '').trim();
  switch (o.o) {
    case 'adm_shop': { if (o.status === 'fix' && !why) stop('Explique ce qu\'il faut corriger.'); if (o.status === 'active' && (s.lat === null || s.lat === undefined)) stop('Place d\'abord ce commerce sur la carte.');
      const t = o.status === 'active' ? (/pending|fix/.test(s.status) ? 'validé' : 'réactivé') : {refused:'refusé', fix:'à corriger'}[o.status] || 'suspendu'; s.status = o.status; s.why = o.status === 'active' ? '' : why; if (o.status !== 'active') s.boost = false; log(`Commerce ${t} : ${s.name}${why ? ` (${why})` : ''}`, s.id); msg(s.owner, `${s.name} est ${t}.${why ? ' ' + why : ''}`); break; }
    case 'adm_shop_edit': Object.assign(s, o.p); if (o.p.lat !== undefined) s.fixed = true; log(`Fiche modifiée : ${s.name}`, s.id); break;
    case 'adm_boost': s.boost = o.on; delete s.boostUntil; log(`Boost ${o.on ? 'activé' : 'arrêté'} : ${s.name}`, s.id); break;
    case 'adm_offer_del': D.offers = D.offers.filter(x => x !== f); log(`Offre retirée : ${f.title}`, f.shopId); msg((by('shops', f.shopId) || {}).owner, `Hopdurab a retiré ton offre : ${f.title}`); break;
    case 'adm_user': u.status = o.status; log(`Compte ${o.status === 'suspended' ? 'suspendu' : 'réactivé'} : ${u.email}`, u.id); break;
    case 'adm_refund': case 'adm_void': { const x = D.issues.find(y => y.resId === r.id && y.status === 'open'); if (x) return local({o:'adm_issue', id:x.id, ok:true}); const p = r.status === 'pending'; back(r); log(p ? `Réservation annulée : ${r.code}` : `Remboursement ${r.code} : ${eur(amt(r))}`, r.id); msg(r.userId, `Hopdurab t'a remboursé ${eur(amt(r))} : ${r.title}`); break; }
    case 'adm_issue': { const x = by('res', i.resId); if (x && o.ok) back(x); else if (x && x.pay && x.pay.status === 'authorized' && x.status === 'noshow') x.pay.status = 'captured'; i.status = o.ok ? 'refunded' : 'refused'; i.closedAt = Date.now(); i.answer = o.answer || ''; log(`Problème ${x ? x.code : ''} : ${o.ok ? 'remboursé' : 'refusé'}`, i.resId); msg(i.userId, o.ok ? 'Ta demande est acceptée.' : 'Ta demande a été refusée.'); if (o.answer) msg(i.userId, 'Hopdurab : ' + o.answer); break; }
    case 'adm_review': v.hidden = o.hidden; v.reported = false; log(`Avis ${o.hidden ? 'masqué' : 'conservé'} (${shopN(v.shopId)})`, v.shopId); break;
    case 'adm_settings': D.settings = {...D.settings, ...o.p}; log(`Réglages : commission ${+(o.p.commission * 100).toFixed(2)} %, Boost ${eur(o.p.boostPrice)}, ${o.p.maxBoost} places`, 'settings'); break;
    case 'adm_message': { const l = D.users.filter(x => x.role !== 'admin' && x.status !== 'suspended' && (o.to === 'all' || x.role === o.to || x.id === o.to)); if (!l.length) stop('Aucun destinataire.'); l.forEach(x => msg(x.id, 'Hopdurab : ' + o.text)); log(`Message envoyé à ${l.length} compte${l.length > 1 ? 's' : ''} : ${o.text.slice(0, 120)}`, 'message'); break; }
    case 'adm_team': { const x = D.users.find(y => y.email && y.email.toLowerCase() === o.email.trim().toLowerCase()); if (!x) stop('Cette personne doit d\'abord créer un compte client avec cet e-mail.'); if (x.id === D.session) stop('Tu ne peux pas changer tes propres droits.'); if ((x.shopIds || []).length) stop('Ce compte possède un commerce : utilise un autre e-mail.');
      if (o.team === 'none') { x.role = 'client'; x.team = null; } else { x.role = 'admin'; x.team = o.team; } log(`Équipe : ${x.email} → ${o.team === 'none' ? 'retiré' : TEAM[o.team][0].toLowerCase()}`, x.id); break; }
  }
}
let working = false;
async function act(op, done) {
  if (working) return false; working = true;
  try { if (NET.on) await NET.act(op); else { load(); local(op); store(); } toast(done); paint(); return true; }
  catch (e) { toast(e.message || 'Action impossible. Réessaie.'); return false; } finally { working = false; }
}

/* ---------- Outils d'affichage ---------- */
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 4500); }
/* Demande de confirmation, avec un mot facultatif. Répond le texte, ou null si annulé. */
function ask(title, text, {ok = 'Confirmer', field = '', danger = true, need = false} = {}) {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><p>${esc(text)}</p>${field ? `<label class="m" for="askT">${esc(field)}</label><textarea id="askT" maxlength="300" ${need ? 'required' : ''}></textarea>` : ''}<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn s" value="no" formnovalidate>Annuler</button><button class="btn ${danger ? 'r' : ''}" value="ok">${esc(ok)}</button></div></form>`;
  d.returnValue = ''; d.showModal(); return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok' ? (($('#askT') || {}).value || '').trim() : null), {once:true}));
}
const st = ([l, c] = ['–', '']) => `<span class="st ${c}">${l}</span>`;
const csvCell = v => { v = String(v === null || v === undefined ? '' : v); if (/^[=+\-@\t\r]/.test(v) && !/^-?[\d\s]+([.,]\d+)?$/.test(v)) v = '\'' + v; return '"' + v.replace(/"/g, '""') + '"'; };
function exportCsv(name, head, rows) {
  const b = new Blob(['\ufeff' + [head, ...rows].map(r => r.map(csvCell).join(';')).join('\r\n')], {type:'text/csv;charset=utf-8'}), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = `hopdurab-${name}-${day()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(`${int(rows.length)} ligne${rows.length > 1 ? 's' : ''} exportée${rows.length > 1 ? 's' : ''}. Le fichier s'ouvre dans Excel.`);
}
const num = n => (+n || 0).toFixed(2).replace('.', ',');

/* ---------- Tableaux : recherche, filtres, tri, pages, export ---------- */
/* c : [titre, valeur pour trier et exporter, affichage, classe] */
const T = {
  shops:{open:'shop', sort:[5, -1], ph:'Nom, adresse, SIRET, e-mail', rows:() => D.shops, find:s => [s.name, s.addr, s.siret, (by('users', s.owner) || {}).email],
    filters:[['status', 'Tous les statuts', Object.entries(SST).map(([k, v]) => [k, v[0]]), (s, v) => (s.status || 'active') === v], ['cat', 'Toutes les catégories', Object.entries(CATS), (s, v) => s.cat === v], ['boost', 'Boost ou non', [['1', 'Avec Boost'], ['0', 'Sans Boost']], (s, v) => !!s.boost === (v === '1')]],
    cols:[['Commerce', s => s.name], ['Statut', s => SST[s.status || 'active'][0], s => st(SST[s.status || 'active'])], ['Catégorie', s => CATS[s.cat]], ['Propriétaire', s => userN(s.owner)], ['Ventes', s => +stats(s.id).vol.toFixed(2), s => eur(stats(s.id).vol), 'num'], ['Inscrit le', s => s.created || 0, s => s.created ? dfr(key(new Date(s.created))) : '–'], ['Note', s => stats(s.id).avg || 0, s => stats(s.id).n ? `${num(stats(s.id).avg).slice(0, -1)} ★ (${stats(s.id).n})` : '–', 'num'], ['Boost', s => s.boost ? 'Oui' : 'Non']]},
  users:{open:'user', sort:[4, -1], ph:'Prénom ou e-mail', rows:() => D.users.filter(u => u.role !== 'admin'), find:u => [u.name, u.email, u.quarter],
    filters:[['role', 'Clients et commerçants', [['client', 'Clients'], ['merchant', 'Commerçants']], (u, v) => u.role === v], ['status', 'Tous les statuts', [['active', 'Actifs'], ['suspended', 'Suspendus']], (u, v) => (u.status || 'active') === v]],
    cols:[['Nom', u => u.name], ['E-mail', u => u.email], ['Type', u => ROLE[u.role]], ['Statut', u => u.status === 'suspended' ? 'Suspendu' : 'Actif', u => st(u.status === 'suspended' ? SST.suspended : SST.active)], ['Inscrit le', u => u.created || 0, u => u.created ? dfr(key(new Date(u.created))) : '–'], ['Réservations', u => ust(u.id).n, u => int(ust(u.id).n), 'num'], ['Dépensé', u => +ust(u.id).sum.toFixed(2), u => eur(ust(u.id).sum), 'num'], ['Remboursé', u => +ust(u.id).back.toFixed(2), u => eur(ust(u.id).back), 'num']]},
  offers:{open:'offer', sort:[7, -1], ph:'Produit ou commerce', rows:() => D.offers.filter(o => !o.hist), find:o => [o.title, shopN(o.shopId)],
    filters:[['d', 'Toutes les dates', [['0', 'Aujourd\'hui'], ['7', '7 derniers jours'], ['30', '30 derniers jours']], (o, v) => o.date >= day(-v)], ['cat', 'Toutes les catégories', Object.entries(CATS), (o, v) => o.cat === v], ['left', 'Stock', [['1', 'Encore disponible'], ['0', 'Épuisé']], (o, v) => (o.qty > 0) === (v === '1')]],
    cols:[['Produit', o => o.title], ['Commerce', o => shopN(o.shopId)], ['Prix', o => +o.price, o => eur(o.price), 'num'], ['Prix normal', o => +o.old, o => eur(o.old), 'num'], ['Vendus', o => Math.max(0, (o.qty0 || 0) - o.qty), null, 'num'], ['Restants', o => o.qty, null, 'num'], ['Retrait', o => `${o.from}–${o.to}`], ['Date', o => o.date, o => dfr(o.date)]]},
  res:{open:'res', sort:[7, -1], ph:'Code, produit, commerce, client', rows:() => D.res, find:r => [r.code, r.title, shopN(r.shopId), userN(r.userId)],
    filters:[['d', 'Toutes les dates', [['0', 'Aujourd\'hui'], ['7', '7 derniers jours'], ['30', '30 derniers jours']], (r, v) => r.date >= day(-v)], ['status', 'Toutes les étapes', Object.entries(BST).map(([k, v]) => [k, v[0]]), (r, v) => r.status === v], ['pay', 'Tous les paiements', Object.entries(PST), (r, v) => (r.pay || {}).status === v]],
    cols:[['Code', r => r.code], ['Produit', r => `${r.qty} × ${r.title}`], ['Commerce', r => shopN(r.shopId)], ['Client', r => userN(r.userId)], ['Montant', r => amt(r), r => eur(amt(r)), 'num'], ['Commission', r => paid(r) ? +comOf(r).toFixed(2) : 0, r => paid(r) ? eur(comOf(r)) : '–', 'num'], ['Étape', r => BST[r.status][0], r => st(BST[r.status])], ['Réservé le', r => r.created, r => at(r.created)], ['Paiement', r => PST[(r.pay || {}).status] || '–']]}
};
let SC = {}, UC = {};
function caches() {
  SC = {}; UC = {}; D.res.forEach(r => { const s = SC[r.shopId] = SC[r.shopId] || {vol:0, items:0, stars:0, n:0}; if (paid(r)) { s.vol += amt(r); s.items += r.qty; } const u = UC[r.userId] = UC[r.userId] || {n:0, sum:0, back:0}; u.n++; if (paid(r)) u.sum += amt(r); if ((r.pay || {}).status === 'refunded') u.back += amt(r); });
  D.reviews.forEach(v => { if (v.hidden) return; const s = SC[v.shopId] = SC[v.shopId] || {vol:0, items:0, stars:0, n:0}; s.stars += v.stars; s.n++; });
  Object.values(SC).forEach(s => { s.avg = s.n ? s.stars / s.n : 0; });
}
const stats = id => SC[id] || {vol:0, items:0, n:0, avg:0}, ust = id => UC[id] || {n:0, sum:0, back:0};
const tst = k => ui.t[k] = ui.t[k] || {q:'', f:{}, sort:T[k].sort.slice(), page:0};
function list(k) {
  const c = T[k], s = tst(k), q = s.q.trim().toLowerCase(), v = c.cols[s.sort[0]][1];
  return c.rows().filter(r => (!q || c.find(r).some(x => String(x || '').toLowerCase().includes(q))) && c.filters.every(([id,,, t]) => !s.f[id] || t(r, s.f[id])))
    .map(r => [v(r), r]).sort((a, b) => (typeof a[0] === 'number' && typeof b[0] === 'number' ? a[0] - b[0] : String(a[0]).localeCompare(String(b[0]), 'fr')) * s.sort[1]).map(x => x[1]);
}
function tableHtml(k) {
  const c = T[k], s = tst(k), l = list(k), n = 50, pages = Math.max(1, Math.ceil(l.length / n)); s.page = Math.min(s.page, pages - 1); const part = l.slice(s.page * n, s.page * n + n);
  return `${part.length ? `<div class="tw"><table><thead><tr>${c.cols.map(([h,,, cl], i) => `<th class="${cl || ''}" ${s.sort[0] === i ? `aria-sort="${s.sort[1] > 0 ? 'ascending' : 'descending'}"` : ''}><button data-sort="${i}" aria-pressed="${s.sort[0] === i}">${h}${s.sort[0] === i ? (s.sort[1] > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead>
    <tbody>${part.map(r => `<tr data-open="${c.open}" data-id="${esc(r.id)}" tabindex="0">${c.cols.map(([, v, h, cl]) => `<td class="${cl || ''}">${h ? h(r) : esc(v(r))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="card empty">Aucun résultat avec cette recherche.</div>'}
    <div class="pager"><span>${int(l.length)} résultat${l.length > 1 ? 's' : ''}</span>${pages > 1 ? `<span class="row"><button class="btn s" data-page="-1" ${s.page ? '' : 'disabled'}>Précédent</button>${s.page + 1} / ${pages}<button class="btn s" data-page="1" ${s.page < pages - 1 ? '' : 'disabled'}>Suivant</button></span>` : ''}</div>`;
}
function tableView(k) {
  const c = T[k], s = tst(k), cur = $('#tq');
  /* On ne redessine pas les filtres pendant la frappe */
  if (cur && cur.dataset.k === k) { $('#tbl').innerHTML = tableHtml(k); return; }
  $('#view').innerHTML = `<div class="filters"><input type="search" id="tq" data-k="${k}" placeholder="${c.ph}" aria-label="Rechercher" value="${esc(s.q)}">
    ${c.filters.map(([id, all, opts]) => `<select data-f="${id}" aria-label="${all}"><option value="">${all}</option>${opts.map(([v, l]) => `<option value="${v}" ${s.f[id] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`).join('')}
    <button class="btn s" data-export="${k}">Exporter pour Excel</button></div><div id="tbl">${tableHtml(k)}</div>`;
}

/* ---------- Tableau de bord ---------- */
const MET = {vol:['Ventes', r => paid(r) ? amt(r) : 0, eur], com:['Commission', r => paid(r) ? comOf(r) : 0, eur], bags:['Paniers sauvés', r => paid(r) ? r.qty : 0, int]};
function bucket(k, g) { if (g === 'day') return k; if (g === 'month') return k.slice(0, 7); const d = new Date(k + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return key(d); }
const blabel = (b, g, long) => g === 'month' ? new Date(b + '-01T12:00').toLocaleDateString('fr-FR', {month:long ? 'long' : 'short', year:long ? 'numeric' : undefined}) : (long && g === 'week' ? 'Semaine du ' : '') + new Date(b + 'T12:00').toLocaleDateString('fr-FR', {day:'numeric', month:long ? 'long' : 'short'});
function series() { const m = new Map(); for (let i = ui.per - 1; i >= 0; i--) { const b = bucket(day(-i), ui.gran); if (!m.has(b)) m.set(b, 0); } const from = day(1 - ui.per), f = MET[ui.metric][1]; D.res.forEach(r => { if (r.date >= from) { const b = bucket(r.date, ui.gran); if (m.has(b)) m.set(b, m.get(b) + f(r)); } }); return [...m]; }
function dash() {
  const a = day(1 - ui.per), b = day(1 - 2 * ui.per), cur = D.res.filter(r => r.date >= a), prev = D.res.filter(r => r.date >= b && r.date < a), sum = (l, f) => l.reduce((t, r) => t + f(r), 0);
  const delta = (x, y) => !y ? (x ? 'Pas de période précédente' : '') : `<span class="${x >= y ? 'up' : 'down'}">${x >= y ? '▲' : '▼'} ${Math.abs(Math.round((x - y) / y * 100))} %</span> par rapport aux ${ui.per} jours d'avant`;
  const K = k => { const [l, f, h] = MET[k], x = sum(cur, f), y = sum(prev, f); return `<div class="card kpi"><span>${l}</span><b>${h(x)}</b><small>${delta(x, y)}</small></div>`; };
  const act7 = new Set(cur.map(r => r.userId).filter(Boolean)).size, back = cur.filter(r => (r.pay || {}).status === 'refunded'), held = sum(D.res.filter(r => (r.pay || {}).status === 'authorized'), amt), boosts = D.shops.filter(s => s.boost && s.status === 'active' && !s.boostUntil).length, pros = D.users.map(u => u.pro).filter(p => p && p.until > Date.now());
  const top = {}; cur.forEach(r => { if (paid(r)) top[r.shopId] = (top[r.shopId] || 0) + amt(r); }); const tl = Object.entries(top).sort((x, y) => y[1] - x[1]).slice(0, 6), mx = tl.length ? tl[0][1] : 1;
  const todo = [[D.shops.filter(s => s.status === 'pending').length, 'commerce à valider', 'commerces à valider', 'shops'], [openIssues().length, 'litige ouvert', 'litiges ouverts', 'disputes'], [flagged().length, 'avis signalé', 'avis signalés', 'disputes']].filter(x => x[0]);
  $('#view').innerHTML = `<div class="row" style="margin-bottom:14px"><div class="seg" role="group" aria-label="Période">${[[7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '1 an']].map(([v, l]) => `<button data-per="${v}" aria-pressed="${ui.per === v}">${l}</button>`).join('')}</div></div>
    <div class="kpis">${K('vol')}${K('com')}${K('bags')}<div class="card kpi"><span>Clients actifs</span><b>${int(act7)}</b><small>sur ${int(D.users.filter(u => u.role === 'client').length)} inscrits</small></div></div>
    <div class="two"><div class="card"><div class="row sb" style="margin-bottom:10px"><div class="seg" role="group" aria-label="Donnée">${Object.entries(MET).map(([k, v]) => `<button data-met="${k}" aria-pressed="${ui.metric === k}">${v[0]}</button>`).join('')}</div>
      <div class="row"><div class="seg" role="group" aria-label="Regrouper par">${[['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']].map(([k, l]) => `<button data-gran="${k}" aria-pressed="${ui.gran === k}">${l}</button>`).join('')}</div><button class="btn s" data-table>${ui.table ? 'Courbe' : 'Tableau'}</button></div></div><div id="cbox"></div></div>
      <div class="card todo"><h2>À traiter</h2>${todo.length ? todo.map(([n, o, p, t]) => `<button data-tab="${t}"><span><b>${n}</b> ${n > 1 ? p : o}</span><span aria-hidden="true">›</span></button>`).join('') : '<p class="m">Rien en attente. Tout est à jour.</p>'}
        <h3>En ce moment</h3><dl><dt>Bloqué en attente</dt><dd>${eur(held)}</dd><dt>Remboursé</dt><dd>${eur(sum(back, amt))} (${back.length})</dd><dt>Boost actifs</dt><dd>${boosts}, soit ${eur(boosts * D.settings.boostPrice)} par mois</dd><dt>Hopdurab Pro</dt><dd>${pros.filter(p => p.paid).length} payants, ${pros.filter(p => !p.paid).length} en mois offert</dd><dt>Commerces actifs</dt><dd>${D.shops.filter(s => (s.status || 'active') === 'active').length}</dd></dl></div></div>
    <div class="card"><h2>Commerces qui vendent le plus</h2>${tl.length ? tl.map(([id, v]) => `<button class="bar" data-open="shop" data-id="${esc(id)}"><span>${esc(shopN(id))}</span><em>${eur(v)}</em><i style="width:${v / mx * 100}%"></i></button>`).join('') : '<p class="m">Aucune vente sur cette période.</p>'}</div>`;
  draw();
}
/* Un seul virement par mois et par commerce, le 5 du mois suivant. Les frais Stripe sont une estimation : 1,5 % + 0,25 € par paiement, puis 2 € + 0,10 € + 0,25 % par commerce payé. */
const payDay = m => { const t = new Date(m + '-05T12:00'); t.setMonth(t.getMonth() + 1); return t.toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'}); };
const pMonths = () => [...new Set([day().slice(0, 7), ...D.res.map(r => r.date.slice(0, 7))])].sort().reverse();
function payouts(m) {
  const by = new Map(), pays = new Map(); D.res.filter(r => paid(r) && r.date.startsWith(m)).forEach(r => { const x = by.get(r.shopId) || {id:r.shopId, n:0, vol:0, com:0}; x.n += r.qty; x.vol += amt(r); x.com += comOf(r); by.set(r.shopId, x); const k = r.grp || r.id; pays.set(k, (pays.get(k) || 0) + amt(r)); });
  const l = [...by.values()].map(x => ({...x, vol:+x.vol.toFixed(2), com:+x.com.toFixed(2), net:+(x.vol - x.com).toFixed(2)})).sort((a, b) => b.net - a.net), s = f => l.reduce((t, x) => t + x[f], 0);
  return {l, n:s('n'), vol:s('vol'), com:s('com'), net:s('net'), pays:pays.size, fee:[...pays.values()].reduce((t, a) => t + a * .015 + .25, 0) + l.reduce((t, x) => t + 2.1 + x.net * .0025, 0)};
}
/* Verser : rien ne part tout seul. La base fige les ventes et donne le numéro, ce navigateur dessine la facture, puis la base l'enregistre et l'envoie. */
let virs = null; const mBox = m => m < day().slice(0, 7);
async function virLoad() { virs = await VDVIR.list(); if (ui.tab === 'payouts') payoutView(); }
const virOf = (id, m) => (virs && virs.l || []).find(v => v.shopId === id && v.month === m);
const demoPay = (id, m) => { const x = payouts(m).l.find(z => z.id === id), s = D.shops.find(z => z.id === id) || {name:'Commerce', addr:''}, v = {id:'demo-' + id + m, shopId:id, shop:s, month:m, num:`TEST${day().slice(0, 4)}-${String(virs.l.length + 1).padStart(4, '0')}`, vol:x.vol, com:x.com, net:x.net, back:0, at:Date.now(), sent:true, rows:D.res.filter(r => r.shopId === id && paid(r) && r.date.startsWith(m)).map(r => ({date:r.date, code:r.code, title:r.title, qty:r.qty, amount:amt(r), rate:r.com === undefined ? D.settings.commission : r.com}))}; virs.l.unshift(v); return v; };
async function payOne(id, m) {
  if (!NET.on) return demoPay(id, m);
  const v = await NET.call('vd_pay', {shop:id, month:m}); if (!v.pdf) await NET.call('vd_pay_pdf', {id:v.id, pdf:await VDPAPIER(VDVIR.doc(v), 'b64')}); return v;
}
async function pay(ids) {
  const m = ui.pm, l = payouts(m).l.filter(x => ids.includes(x.id)), sum = l.reduce((t, x) => t + x.net, 0), one = l.length === 1, own = one && (D.users.find(u => u.id === (D.shops.find(s => s.id === l[0].id) || {}).owner) || {}).email, live = virs && virs.live;
  const w = await ask(one ? `Verser ${eur(sum)} à ${shopN(l[0].id)} ?` : `Verser ${eur(sum)} à ${l.length} commerces ?`, `${live ? 'L\'argent part sur l\'IBAN du commerce.' : 'Phase de test : aucun argent ne part vraiment.'} La facture part tout de suite${own ? ' à ' + own : ' par e-mail'}, en PDF, et s'ajoute à l'espace du commerçant. On ne peut pas annuler.`, {ok:'Verser', danger:false});
  if (w === null) return; ui.paying = true; payoutView(); let ok = 0; const bad = [];
  for (const x of l) try { await payOne(x.id, m); ok++; } catch (e) { bad.push(`${shopN(x.id)} : ${e.message}`); }
  ui.paying = false; ui.payBad = bad; if (NET.on) await virLoad(); payoutView(); if (ok) toast(ok > 1 ? `${ok} virements faits, les factures partent.` : 'Virement fait, la facture part.');
}
function payoutView() {
  if (!virs) { if (NET.on) virLoad(); else virs = {live:false, l:[]}; }
  const ms = pMonths(); if (!ms.includes(ui.pm)) ui.pm = ms.find(mBox) || ms[0]; const p = payouts(ui.pm), K = (l, v, s) => `<div class="card kpi"><span>${l}</span><b>${v}</b><small>${s}</small></div>`;
  const own = team() === 'owner', fin = mBox(ui.pm), okv = virs && !virs.bad, todo = okv && fin && own ? p.l.filter(x => !virOf(x.id, ui.pm)).map(x => x.id) : [], done = p.l.map(x => virOf(x.id, ui.pm)).filter(Boolean);
  const cell = x => { const v = virOf(x.id, ui.pm); return v ? `<button class="btn s" data-papier="${esc(v.id)}">Facture</button>${v.sent ? '' : own ? ` <button class="btn" data-pay="${esc(x.id)}">Envoyer la facture</button>` : ''}<br><span class="m">Versé le ${dfr(VDVIR.day(v.at))}</span>` : !fin ? '<span class="m">Mois en cours</span>' : own && okv ? `<button class="btn" data-pay="${esc(x.id)}" ${ui.paying ? 'disabled' : ''}>Verser</button>` : '<span class="m">À verser</span>'; };
  $('#view').innerHTML = `<div class="filters"><select id="pm" aria-label="Mois">${ms.map(m => `<option value="${m}" ${m === ui.pm ? 'selected' : ''}>${new Date(m + '-15T12:00').toLocaleDateString('fr-FR', {month:'long', year:'numeric'})}</option>`).join('')}</select><button class="btn s" data-export="payouts" ${p.l.length ? '' : 'disabled'}>Exporter pour Excel</button>${todo.length > 1 && !ui.paying ? `<button class="btn" data-payall>Verser à tous (${todo.length})</button>` : ''}</div>${(ui.payBad || []).length ? `<div class="card" role="alert" style="margin-bottom:14px"><b>Pas versé</b>${ui.payBad.map(x => `<p style="margin:6px 0 0">${esc(x)}</p>`).join('')}</div>` : ''}${virs && virs.bad ? '<p class="m" role="alert">Pour verser, colle d\'abord la mise à jour 6.2 dans Supabase.</p>' : ''}
    <div class="kpis">${K('Ventes', eur(p.vol), `${int(p.pays)} paiement${p.pays > 1 ? 's' : ''}, ${int(p.n)} panier${p.n > 1 ? 's' : ''}`)}${K('À verser aux commerces', eur(p.net - done.reduce((t, v) => t + +v.net, 0)), done.length ? `${done.length} sur ${p.l.length} déjà versé${done.length > 1 ? 's' : ''}` : `prévu le ${payDay(ui.pm)}`)}${K('Commission', eur(p.com), 'déjà enlevée des virements')}${K('Il te reste, environ', eur(p.com - p.fee), `après ${eur(p.fee)} de frais Stripe estimés`)}</div>
    ${p.l.length ? `<div class="tw"><table><thead><tr><th>Commerce</th><th>IBAN</th><th class="num">Paniers</th><th class="num">Ventes</th><th class="num">Commission</th><th class="num">À verser</th><th></th></tr></thead><tbody>${p.l.map(x => { const e = (D.shops.find(s => s.id === x.id) || {}).ibanEnd; return `<tr data-open="shop" data-id="${esc(x.id)}" tabindex="0"><td>${esc(shopN(x.id))}</td><td>${e ? '•••• ' + esc(e) : '<b>Pas encore donné</b>'}</td><td class="num">${int(x.n)}</td><td class="num">${eur(x.vol)}</td><td class="num">${eur(x.com)}</td><td class="num"><b>${eur(x.net)}</b></td><td style="text-align:end">${cell(x)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="card empty">Aucune vente ce mois-ci.</div>'}
    <p class="m" style="margin-top:14px">Rien ne part tout seul : tu appuies sur « Verser », une fois par commerce et par mois, quand le mois est fini. La facture part alors par e-mail et ne change plus. ${virs && virs.live ? '' : 'Pendant la phase de test, aucun argent ne part et les factures sont des modèles.'} Si tu rembourses un client après le virement, retiens la somme toi-même sur le suivant.</p>`;
}
function draw() {
  const box = $('#cbox'); if (!box) return; const S = series(), h = MET[ui.metric][2];
  if (ui.table) { box.innerHTML = `<div class="tw" style="max-height:290px;overflow:auto"><table><thead><tr><th>Période</th><th class="num">${MET[ui.metric][0]}</th></tr></thead><tbody>${S.slice().reverse().map(([b, v]) => `<tr><td>${esc(blabel(b, ui.gran, true))}</td><td class="num">${h(v)}</td></tr>`).join('')}</tbody></table></div>`; return; }
  box.innerHTML = `<svg id="chart" role="img" aria-label="${MET[ui.metric][0]} sur ${ui.per} jours"></svg>`;
  const sv = $('#chart'), W = sv.clientWidth, H = 270, L = 52, B = 26, top = 10, mx = Math.max(...S.map(x => x[1]), 1), p = 10 ** Math.floor(Math.log10(mx)), step = [1, 2, 5, 10].map(m => m * p / 2).find(x => mx / x <= 4) || p * 5, hi = Math.ceil(mx / step) * step, y = v => top + (H - B - top) * (1 - v / hi), bw = (W - L) / S.length, w = Math.min(34, Math.max(2, bw - 2)), every = Math.ceil(S.length / Math.max(2, Math.floor((W - L) / 70)));
  let g = ''; for (let v = 0; v <= hi + 1e-9; v += step) g += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--sep)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${ui.metric === 'bags' ? int(v) : int(v) + ' €'}</text>`;
  S.forEach(([b, v], i) => { const x = L + bw * i + (bw - w) / 2, t = y(v), hh = H - B - t, r = Math.min(4, w / 2, hh); g += v ? `<path class="b" data-i="${i}" d="M${x} ${H - B}V${t + r}Q${x} ${t} ${x + r} ${t}H${x + w - r}Q${x + w} ${t} ${x + w} ${t + r}V${H - B}Z"/>` : ''; if (i % every === 0) g += `<text x="${L + bw * (i + .5)}" y="${H - 6}" text-anchor="middle">${esc(blabel(b, ui.gran))}</text>`; });
  sv.innerHTML = g;
  const tip = $('#tip');
  sv.onpointermove = e => { const R = sv.getBoundingClientRect(), i = Math.floor((e.clientX - R.left - L) / bw); if (!S[i]) { sv.onpointerleave(); return; } sv.querySelectorAll('.b').forEach(q => q.classList.toggle('dim', +q.dataset.i !== i)); tip.textContent = `${blabel(S[i][0], ui.gran, true)} : ${h(S[i][1])}`; tip.hidden = false; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX - tip.offsetWidth / 2)) + 'px'; tip.style.top = e.clientY - 46 + 'px'; };
  sv.onpointerleave = () => { tip.hidden = true; sv.querySelectorAll('.dim').forEach(q => q.classList.remove('dim')); };
}
new ResizeObserver(() => { if (ui.tab === 'dash' && $('#chart')) draw(); }).observe($('#view'));

/* ---------- Litiges et avis ---------- */
const stars = n => `<span class="stars" aria-label="${n} sur 5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
function disputes() {
  const iss = D.issues.filter(i => ui.dsp === 'open' ? i.status === 'open' : i.status !== 'open').sort((a, b) => ui.dsp === 'open' ? a.at - b.at : b.at - a.at), no = can('reviews') ? '' : 'disabled';
  const drafts = {}; $$('[data-ans]').forEach(t => { drafts[t.dataset.ans] = t.value; });
  $('#view').innerHTML = `<div class="row" style="margin-bottom:14px"><div class="seg"><button data-dsp="open" aria-pressed="${ui.dsp === 'open'}">À traiter</button><button data-dsp="done" aria-pressed="${ui.dsp === 'done'}">Traités</button></div></div>
    <h2>Problèmes signalés par les clients</h2>${iss.map(i => { const r = by('res', i.resId) || {}, ph = i.photo && D.photos[i.photo]; return `<div class="q ${ph ? '' : 'np'}">${ph ? `<img src="${esc(ph)}" alt="Photo envoyée par le client" data-zoom="${esc(i.photo)}" tabindex="0">` : ''}
      <div class="x"><div class="row sb"><b>${esc(REASONS[i.reason] || i.reason)}</b><span class="m">${at(i.at)}</span></div><p style="margin:6px 0">${esc(i.text) || '<span class="m">Pas de commentaire.</span>'}</p>
      <p class="m" style="margin:0 0 10px">${esc(userN(i.userId))} · ${esc(shopN(i.shopId))} · ${esc(r.title)} · <button class="btn s" style="min-height:28px;padding:0 9px" data-open="res" data-id="${esc(i.resId)}">${esc(r.code || 'Voir')}</button> · <b style="color:var(--ink)">${eur(amt(r))}</b></p>
      ${i.status === 'open' ? `<textarea data-ans="${esc(i.id)}" maxlength="500" aria-label="Réponse au client" placeholder="Réponse au client (facultatif)">${esc(drafts[i.id] || '')}</textarea><div class="row" style="margin-top:8px"><button class="btn" data-iss="1" data-id="${esc(i.id)}" ${no}>Rembourser ${eur(amt(r))}</button><button class="btn r" data-iss="0" data-id="${esc(i.id)}" ${no}>Refuser</button></div>` : `${st(i.status === 'refunded' ? ['Remboursé', 'ok'] : ['Refusé', 'bad'])} <span class="m">${at(i.closedAt)}</span>${i.answer ? `<p class="m" style="margin:8px 0 0">Réponse : ${esc(i.answer)}</p>` : ''}`}</div></div>`; }).join('') || `<div class="card empty">${ui.dsp === 'open' ? 'Aucun litige en attente.' : 'Aucun litige traité.'}</div>`}
    <h2 style="margin-top:24px">${ui.dsp === 'open' ? 'Avis signalés par les commerces' : 'Avis masqués'}</h2>${(ui.dsp === 'open' ? flagged() : D.reviews.filter(v => v.hidden)).map(v => `<div class="q np"><div class="x"><div class="row sb"><span>${stars(v.stars)} <b>${esc(v.name || 'Client')}</b></span><span class="m">${esc(shopN(v.shopId))} · ${at(v.at)}</span></div><p style="margin:6px 0 10px">${esc(v.text) || '<span class="m">Note sans commentaire.</span>'}</p><div class="row">${v.hidden ? '' : `<button class="btn r" data-rev="1" data-id="${esc(v.id)}" ${no}>Masquer l'avis</button>`}<button class="btn s" data-rev="0" data-id="${esc(v.id)}" ${no}>${v.hidden ? 'Afficher de nouveau' : 'Garder l\'avis'}</button></div></div></div>`).join('') || `<div class="card empty">${ui.dsp === 'open' ? 'Aucun avis signalé.' : 'Aucun avis masqué.'}</div>`}`;
}

/* ---------- Quartiers à couvrir ---------- */
const FAR = 1500, ZN = read('voisidrop.zones') || {}; let Z = null, zAt = 0, zm = null, zBusy = false;
const zKey = z => z.lat.toFixed(2) + ',' + z.lng.toFixed(2);
async function zLoad() {
  if (!NET.on) { Z = src === 'ex' ? [[48.86, 2.35, 64], [48.85, 2.34, 41], [48.88, 2.34, 57], [48.89, 2.36, 38], [48.84, 2.38, 33], [48.87, 2.39, 26], [48.83, 2.33, 19], [48.85, 2.30, 12], [48.82, 2.36, 7]].map(([lat, lng, n]) => ({lat, lng, n})) : []; return; }
  zAt = Date.now(); try { Z = await NET.call('vd_demand'); } catch (e) { Z = {err:e.code === 'net' ? 'Pas de connexion.' : 'Cette carte a besoin de la mise à jour 3.2 de la base.'}; }
}
const zRows = () => Z.map(z => { const l = D.shops.filter(s => (s.status || 'active') === 'active' && s.lat != null).map(s => [meters([z.lat, z.lng], [s.lat, s.lng]), s.name]).sort((a, b) => a[0] - b[0])[0]; return {...z, d:l ? l[0] : Infinity, near:l ? l[1] : ''}; }).sort((a, b) => (b.d > FAR) - (a.d > FAR) || b.n - a.n);
const kmA = d => d === Infinity ? 'Aucun' : d < 1000 ? Math.round(d / 10) * 10 + ' m' : num(d / 1000).slice(0, -1) + ' km';
function zones() {
  if (Z && Date.now() - zAt > 300000 && NET.on) { zAt = Date.now(); zLoad().then(() => { if (ui.tab === 'zones') zones(); }); }
  if (!Z) { $('#view').innerHTML = '<div class="card empty">Chargement…</div>'; return void zLoad().then(() => { if (ui.tab === 'zones') zones(); }); }
  if (Z.err) { $('#view').innerHTML = `<div class="card empty">${esc(Z.err)}</div>`; Z = null; return; }
  const l = zRows(), miss = l.filter(z => z.d > FAR), sig = JSON.stringify([l, l.map(z => ZN[zKey(z)])]); if ($('#zmap') && $('#zmap').dataset.sig === sig) return;
  if (zm) { zm.remove(); zm = null; }
  $('#view').innerHTML = `<p class="m" style="margin:0 0 14px;max-width:80ch">Là où des gens cherchent des offres, sur les 60 derniers jours. Les positions sont arrondies à environ 1 km et ne sont liées à personne. Un quartier manque quand le commerce actif le plus proche est à plus de 1,5 km.</p>
    <div class="two" style="align-items:start"><div class="card" style="padding:0;overflow:hidden"><div id="zmap" style="height:520px;isolation:isolate"></div></div><div class="card"><h2>${miss.length ? `${miss.length} quartier${miss.length > 1 ? 's' : ''} à démarcher` : 'Aucun quartier à démarcher'}</h2>${miss.length ? `<table><thead><tr><th>Quartier</th><th class="num">Recherches</th></tr></thead><tbody>${miss.slice(0, 12).map(z => `<tr data-zone="${zKey(z)}" tabindex="0"><td style="white-space:normal"><b>${esc(ZN[zKey(z)] || 'Autour de ' + zKey(z))}</b><br><span class="m">Le plus proche : ${kmA(z.d)}</span></td><td class="num">${int(z.n)}</td></tr>`).join('')}</tbody></table>` : `<p class="m">${l.length ? 'Chaque zone recherchée a déjà un commerce à côté.' : 'Personne n\'a encore cherché d\'offres.'}</p>`}
    <h3>Sur la carte</h3><dl><dt>${st(['Rouge', 'bad'])}</dt><dd>Recherché, sans commerce proche</dd><dt>${st(['Vert', 'ok'])}</dt><dd>Recherché et déjà couvert</dd><dt>Point jaune</dt><dd>Commerce actif</dd></dl></div></div>`;
  $('#zmap').dataset.sig = sig; zMap(l); zNames(miss.slice(0, 12));
}
async function zMap(l) {
  const b = $('#zmap'); try { await leaflet(); } catch (e) { b.innerHTML = '<p class="empty">La carte a besoin d\'une connexion internet.</p>'; return; } if (!b.isConnected || zm) return;
  const L = window.L, mx = Math.max(1, ...l.map(z => z.n)), pts = []; zm = L.map(b, {scrollWheelZoom:false}).setView([46.6, 2.4], 5); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(zm);
  l.forEach(z => { const c = z.d > FAR ? '#c9281f' : '#1b7a34'; pts.push([z.lat, z.lng]); L.circleMarker([z.lat, z.lng], {radius:9 + 21 * Math.sqrt(z.n / mx), color:c, weight:2, fillColor:c, fillOpacity:.28}).addTo(zm).bindTooltip(`${int(z.n)} recherche${z.n > 1 ? 's' : ''}, commerce le plus proche : ${kmA(z.d)}`); });
  D.shops.filter(s => (s.status || 'active') === 'active' && s.lat != null).forEach(s => { if (!l.length) pts.push([s.lat, s.lng]); L.circleMarker([s.lat, s.lng], {radius:6, color:'#123a2a', weight:2, fillColor:'#ffb9c8', fillOpacity:1}).addTo(zm).bindTooltip(esc(s.name)); });
  if (pts.length) zm.fitBounds(pts, {padding:[40, 40], maxZoom:14});
}
/* Noms des quartiers : un à la fois, puis gardés */
async function zNames(l) {
  if (zBusy) return; zBusy = true;
  for (const z of l) { const k = zKey(z); if (ZN[k] || ui.tab !== 'zones') continue;
    try { const a = (await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&accept-language=fr&lat=${z.lat}&lon=${z.lng}`)).json()).address || {}, t = a.city || a.town || a.village || a.municipality || '', q = a.suburb || a.city_district || a.neighbourhood || a.quarter || ''; if (!t && !q) continue; ZN[k] = [q, t].filter((x, i, y) => x && y.indexOf(x) === i).join(', '); localStorage.setItem('voisidrop.zones', JSON.stringify(ZN)); const r = $(`[data-zone="${k}"] b`); if (r) r.textContent = ZN[k]; } catch (e) { break; }
    await new Promise(r => setTimeout(r, 1100)); }
  zBusy = false;
}

/* ---------- Réglages, messages, sécurité ---------- */
/* Sauvegarde : la base en garde une copie par nuit ; celle-ci sort de la base et va sur l'ordinateur du propriétaire */
const saveCard = s => { const j = s.savedAt ? Math.floor((Date.now() - s.savedAt) / 864e5) : null, old = j === null || j >= 7; return `<div class="card" style="margin-top:16px"><h2>Sauvegarde</h2><p style="margin:0 0 6px">${!NET.on ? 'Dans la démo, il n\'y a rien à sauvegarder.' : s.saves === undefined ? 'Il faut d\'abord mettre la base à jour en version 5.0.' : `La base garde une copie de chaque nuit, pendant 7 jours. Copies en ce moment : ${s.saves}.`}</p>${NET.on && s.saves !== undefined ? `<p style="margin:0 0 14px">${st(old ? [j === null ? 'Jamais téléchargée' : `Téléchargée il y a ${j} jours`, 'bad'] : [j ? `Téléchargée il y a ${j} jour${j > 1 ? 's' : ''}` : 'Téléchargée aujourd\'hui', 'ok'])} <span class="m">Fais-le une fois par semaine, et garde le fichier pour toi : il contient les noms et les e-mails.</span></p><button class="btn" data-backup>Télécharger la sauvegarde</button>` : ''}</div>`; };
async function backup(b) {
  b.disabled = true;
  try { const j = await NET.call('vd_backup'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(j)], {type:'application/json'})); a.download = `hopdurab-sauvegarde-${day()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Sauvegarde téléchargée.'); await NET.sync(true); settings(); }
  catch (e) { toast(e.message); b.disabled = false; }
}
function settings() {
  if ($('#setF') && $('#setF').contains(document.activeElement) || $('#msgF') && ($('#msgT').value || $('#msgF').contains(document.activeElement))) return;
  const s = D.settings, a = can('settings') ? '' : 'disabled', m = can('message') ? '' : 'disabled', n = r => D.users.filter(u => u.role === r && u.status !== 'suspended').length;
  $('#view').innerHTML = `<div class="two" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))"><div class="card"><h2>Réglages</h2><form class="f" id="setF">
    <label for="sc">Commission (%)<input id="sc" type="number" min="0" max="50" step="0.5" value="${+(s.commission * 100).toFixed(2)}" ${a}></label><label for="sb">Prix du Boost (€ par mois)<input id="sb" type="number" min="0" max="100" step="0.01" value="${s.boostPrice}" ${a}></label>
    <label for="sm">Places Boost en même temps<input id="sm" type="number" min="0" max="20" step="1" value="${s.maxBoost}" ${a}></label><label for="sp">Prix de Hopdurab Pro (€ par mois)<input id="sp" type="number" min="0" max="200" step="0.01" value="${s.proPrice ?? 14.99}" ${a}></label><p class="m w" style="margin:0">La nouvelle commission s'applique aux prochaines réservations. Les clients ne paient aucun frais.</p><div class="w"><button class="btn" ${a}>Enregistrer</button></div></form></div>
    <div class="card"><h2>Écrire à tout le monde</h2><form class="f" id="msgF"><label class="w" for="msgA">Destinataires<select id="msgA" ${m}><option value="all">Tout le monde (${n('client') + n('merchant')})</option><option value="client">Clients (${n('client')})</option><option value="merchant">Commerçants (${n('merchant')})</option></select></label>
    <label class="w" for="msgT">Message<textarea id="msgT" maxlength="500" placeholder="Il arrive dans la cloche de l'app." ${m}></textarea></label><div class="w"><button class="btn" ${m}>Envoyer</button></div></form></div></div>
    ${can('team') ? saveCard(s) : ''}<h2 style="margin-top:26px">Derniers messages envoyés</h2>${logHtml(D.log.filter(l => l.ref === 'message').slice(0, 10))}`;
}
const logHtml = l => l.length ? `<div class="tw"><table><thead><tr><th>Quand</th><th>Qui</th><th>Action</th></tr></thead><tbody>${l.map(x => `<tr><td>${at(x.at)}</td><td>${esc(x.who)}</td><td style="white-space:normal;max-width:none">${esc(x.what)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="card empty">Rien pour l\'instant.</div>';
const logList = () => { const q = ui.logq.toLowerCase(); return D.log.filter(l => !q || (l.what + ' ' + l.who).toLowerCase().includes(q)); };
function security() {
  if ($('#teamF') && $('#teamF').contains(document.activeElement)) return; if ($('#lq') && document.activeElement === $('#lq')) { $('#lbox').innerHTML = logHtml(logList().slice(0, 100)); return; }
  const no = can('team') ? '' : 'disabled', T0 = D.users.filter(u => u.role === 'admin'), opt = v => Object.entries(TEAM).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t[0]}</option>`).join('');
  $('#view').innerHTML = `<div class="two"><div class="card"><h2>Équipe</h2><div class="tw"><table><tbody>${T0.map(u => `<tr><td><b>${esc(u.name)}</b><br><span class="m">${esc(u.email)}</span></td><td>${u.id === D.session ? `${TEAM[u.team || 'owner'][0]} (toi)` : `<select data-team="${esc(u.email)}" aria-label="Rôle de ${esc(u.name)}" ${no}>${opt(u.team || 'owner')}</select>`}</td><td class="num">${u.id === D.session ? '' : `<button class="btn r" data-teamoff="${esc(u.email)}" ${no}>Retirer</button>`}</td></tr>`).join('')}</tbody></table></div>
    <h3>Ajouter quelqu'un</h3><form class="f" id="teamF"><label for="tm">E-mail de son compte<input id="tm" type="email" autocomplete="off" required ${no}></label><label for="tr">Rôle<select id="tr" ${no}>${opt('support')}</select></label><div class="w"><button class="btn" ${no}>Ajouter à l'équipe</button></div></form></div>
    <div class="card"><h2>Qui peut faire quoi</h2><dl style="grid-template-columns:120px minmax(0,1fr)">${Object.values(TEAM).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div></div>
    <div class="row sb" style="margin:22px 0 12px"><h2 style="margin:0">Journal : qui a fait quoi</h2><div class="row"><input type="search" id="lq" placeholder="Chercher dans le journal" aria-label="Chercher dans le journal" value="${esc(ui.logq)}"><button class="btn s" data-export="log">Exporter pour Excel</button></div></div><div id="lbox">${logHtml(logList().slice(0, 100))}</div>`;
}

/* ---------- Fiches détaillées ---------- */
let dm = null, pin = null, pos = null;
const head = (t, s) => `<div class="hd"><h2>${esc(t)}</h2>${s || ''}<button class="btn s" data-close aria-label="Fermer">✕</button></div>`;
const hist = (ids, names) => D.log.filter(l => ids.includes(l.ref) || (!l.ref && names.some(n => n && l.what.includes(n)))).slice(0, 30);
const mini = l => l.length ? `<div class="tw"><table><tbody>${l.map(r => `<tr data-open="res" data-id="${esc(r.id)}" tabindex="0"><td>${esc(r.code)}</td><td>${esc(r.title)}</td><td class="num">${eur(amt(r))}</td><td>${st(BST[r.status])}</td><td>${dfr(r.date)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="m">Aucune réservation.</p>';
const DR = {
  shop(s) {
    const t = stats(s.id), o = by('users', s.owner) || {}, S0 = s.status || 'active', no = can('shops') ? '' : 'disabled', has = s.lat !== null && s.lat !== undefined, h = s.hours || Array(7).fill(null);
    pos = has ? [s.lat, s.lng] : null;
    return head(s.name, st(SST[S0])) + `<div class="row" style="margin-bottom:14px">${S0 === 'active' ? `<button class="btn r" data-shop="suspended" ${no}>Suspendre</button><button class="btn s" data-boost="${s.boost ? 0 : 1}" ${no}>${s.boost ? 'Arrêter le Boost' : 'Activer le Boost'}</button>` : S0 === 'pending' || S0 === 'fix' ? `<button class="btn" data-shop="active" ${no}>Approuver</button>${S0 === 'pending' ? `<button class="btn s" data-shop="fix" ${no}>Demander une correction</button>` : ''}<button class="btn r" data-shop="refused" ${no}>Refuser</button>` : `<button class="btn" data-shop="active" ${no}>Réactiver</button>`}${o.id ? `<button class="btn s" data-write="${esc(o.id)}" ${can('message') ? '' : 'disabled'}>Écrire au commerçant</button>` : ''}</div>
      ${S0 === 'fix' && s.why ? `<div class="card" style="margin-bottom:12px"><b>Correction demandée</b><p style="margin:4px 0 0">${esc(s.why)}</p></div>` : ''}<div class="card" id="reg" style="margin-bottom:12px">${regHtml(s)}</div>
      <div class="card"><dl><dt>Propriétaire</dt><dd>${esc(o.name || '–')}${o.email ? ' · ' + esc(o.email) : ''}</dd><dt>SIRET</dt><dd>${esc(s.siret || '–')}</dd><dt>IBAN</dt><dd>${s.ibanEnd ? '•••• ' + esc(s.ibanEnd) : 'Pas encore donné'}</dd><dt>Inscrit le</dt><dd>${s.created ? dfr(key(new Date(s.created))) : '–'}</dd><dt>Ventes</dt><dd>${eur(t.vol)}, ${int(t.items)} paniers</dd><dt>Note</dt><dd>${t.n ? num(t.avg).slice(0, -1) + ' ★ sur ' + t.n + ' avis' : 'Pas encore d\'avis'}</dd></dl></div>
      <h3>Modifier la fiche</h3><div class="card"><form class="f" id="shopF"><label for="xn">Nom<input id="xn" maxlength="50" value="${esc(s.name)}" required ${no}></label><label for="xc">Catégorie<select id="xc" ${no}>${Object.entries(CATS).map(([k, l]) => `<option value="${k}" ${k === s.cat ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="w" for="xa">Adresse<input id="xa" maxlength="120" value="${esc(s.addr)}" required ${no}></label><label class="w" for="xo">Consigne de retrait<input id="xo" maxlength="200" value="${esc(s.note || '')}" ${no}></label>
        <div class="w"><div class="row sb"><span class="m">${has ? 'Position sur la carte' : 'Pas encore placé sur la carte : obligatoire pour approuver.'}</span><button class="btn s" type="button" data-geo ${no}>Trouver l'adresse</button></div><div id="dmap"></div></div>
        <div class="w hrs">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" data-hd="${d}" ${h[d] ? 'checked' : ''} ${no}>${DAYL[d]}</label><input type="time" data-ha="${d}" aria-label="${DAYL[d]}, ouverture" value="${esc((h[d] || ['09:00'])[0])}" ${no}><input type="time" data-hb="${d}" aria-label="${DAYL[d]}, fermeture" value="${esc((h[d] || [0, '19:00'])[1])}" ${no}>`).join('')}</div>
        <div class="w"><button class="btn" ${no}>Enregistrer la fiche</button><p class="err" id="shopErr"></p></div></form></div>
      <h3>Dernières réservations</h3>${mini(D.res.filter(r => r.shopId === s.id).sort((a, b) => b.created - a.created).slice(0, 8))}<h3>Historique</h3>${logHtml(hist([s.id], [s.name]))}`;
  },
  user(u) {
    const x = ust(u.id), off = u.status === 'suspended', no = can('users') ? '' : 'disabled';
    return head(u.name, st(off ? SST.suspended : SST.active)) + `<div class="row" style="margin-bottom:14px"><button class="btn ${off ? '' : 'r'}" data-user="${off ? 'active' : 'suspended'}" ${no}>${off ? 'Réactiver le compte' : 'Suspendre le compte'}</button><button class="btn s" data-write="${esc(u.id)}" ${can('message') ? '' : 'disabled'}>Écrire</button></div>
      <div class="card"><dl><dt>Type</dt><dd>${ROLE[u.role]}</dd><dt>E-mail</dt><dd>${esc(u.email || '–')}</dd><dt>Quartier</dt><dd>${esc(u.quarter || '–')}</dd><dt>Inscrit le</dt><dd>${u.created ? dfr(key(new Date(u.created))) : '–'}</dd>${u.seen ? `<dt>Dernière visite</dt><dd>${at(u.seen)}</dd>` : ''}<dt>Charte acceptée</dt><dd id="accord">–</dd><dt>Dépensé</dt><dd>${eur(x.sum)} en ${x.n} réservation${x.n > 1 ? 's' : ''}</dd><dt>Remboursé</dt><dd>${eur(x.back)}</dd><dt>Litiges</dt><dd>${D.issues.filter(i => i.userId === u.id).length}</dd></dl></div>
      ${D.shops.filter(s => s.owner === u.id).length ? `<h3>Ses commerces</h3><div class="row">${D.shops.filter(s => s.owner === u.id).map(s => `<button class="btn s" data-open="shop" data-id="${esc(s.id)}">${esc(s.name)}</button>`).join('')}</div>` : ''}
      ${u.role === 'client' ? `<h3>Réservations</h3>${mini(D.res.filter(r => r.userId === u.id).sort((a, b) => b.created - a.created).slice(0, 40))}` : ''}<h3>Historique</h3>${logHtml(hist([u.id], [u.email]))}`;
  },
  offer(o) {
    const rs = D.res.filter(r => r.offerId === o.id), ph = o.photo && D.photos[o.photo];
    return head(o.title) + `<div class="row" style="margin-bottom:14px"><button class="btn r" data-offdel ${can('shops') ? '' : 'disabled'}>Retirer l'offre</button><button class="btn s" data-open="shop" data-id="${esc(o.shopId)}">Voir le commerce</button></div>${ph ? `<img src="${esc(ph)}" alt="Photo de l'offre" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;margin-bottom:12px">` : ''}
      <div class="card"><dl><dt>Commerce</dt><dd>${esc(shopN(o.shopId))}</dd><dt>Détails</dt><dd>${esc(o.desc || '–')}</dd><dt>Prix</dt><dd>${eur(o.price)} au lieu de ${eur(o.old)}</dd><dt>Stock</dt><dd>${o.qty} sur ${o.qty0}</dd><dt>Retrait</dt><dd>${dfr(o.date)}, ${esc(o.from)}–${esc(o.to)}</dd><dt>À consommer</dt><dd>${VDFRAIS.html(o, 'fr-FR', day())}</dd><dt>Allergènes</dt><dd>${esc((o.allerg || []).join(', ') || 'Aucun déclaré')}</dd></dl></div><h3>Réservations</h3>${mini(rs)}`;
  },
  res(r) {
    const p = r.pay || {}, pend = r.status === 'pending', ok = pend || p.status === 'captured', i = D.issues.find(x => x.resId === r.id);
    const steps = [[r.created, 'Réservé, ' + eur(amt(r)) + (p.status === 'counter' ? ' à payer au comptoir' : ' bloqués')], [r.coming, 'Client en route'], [r.doneAt, 'Panier remis au client'], [i && i.at, 'Problème signalé : ' + (i ? REASONS[i.reason] : '')], [p.refundedAt, 'Remboursé']].filter(x => x[0]).sort((a, b) => a[0] - b[0]);
    const who = {me:'le client', shop:'le commerce', admin:'Hopdurab'}[r.cancelledBy];
    return head(`Réservation ${r.code}`, st(BST[r.status])) + `<div class="row" style="margin-bottom:14px"><button class="btn r" data-refund ${can('refund') && ok ? '' : 'disabled'}>${pend ? 'Annuler et débloquer' : 'Rembourser'}</button>${r.userId ? `<button class="btn s" data-open="user" data-id="${esc(r.userId)}">Voir le client</button>` : ''}<button class="btn s" data-open="shop" data-id="${esc(r.shopId)}">Voir le commerce</button></div>
      <div class="card"><dl><dt>Produit</dt><dd>${r.qty} × ${esc(r.title)}</dd><dt>Commerce</dt><dd>${esc(shopN(r.shopId))}</dd><dt>Client</dt><dd>${esc(userN(r.userId))}</dd><dt>Retrait</dt><dd>${dfr(r.date)}, ${esc(r.from || '')}–${esc(r.to || '')}</dd><dt>Paiement</dt><dd>${PST[p.status] || '–'} (simulé)</dd><dt>Montant</dt><dd>${eur(amt(r))}</dd><dt>Commission</dt><dd>${paid(r) ? eur(comOf(r)) : '–'}</dd>${who ? `<dt>Annulé par</dt><dd>${who}</dd>` : ''}</dl></div>
      <h3>Étapes</h3><div class="card"><dl>${steps.map(([t, l]) => `<dt>${at(t)}</dt><dd>${esc(l)}</dd>`).join('')}</dl></div><h3>Historique</h3>${logHtml(hist([r.id], [r.code]))}`;
  }
};
/* Comparaison avec le registre officiel : une aide, la décision reste à l'équipe */
const REG = {}, wordsOf = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !/^(les|des|rue|avenue|place|boulevard|sarl|sas|eurl)$/.test(w));
const meters = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
function regHtml(s) {
  const r = REG[s.siret], T0 = '<h3 style="margin:0 0 8px">Registre officiel des entreprises</h3>'; if (!s.siret) return T0 + '<p class="m" style="margin:0">Pas de SIRET sur cette fiche.</p>';
  if (r === undefined || r === 0) return T0 + '<p class="m" style="margin:0">Vérification du SIRET…</p>'; if (r === null) return T0 + st(['SIRET introuvable', 'bad']) + '<p class="m" style="margin:8px 0 0">Demande une preuve au commerçant, par exemple son Kbis.</p>'; if (r.err) return T0 + `<p class="m" style="margin:0">${esc(r.err)}</p>`;
  const common = (a, b) => { const x = new Set(wordsOf(b)); return wordsOf(a).some(w => x.has(w)); }, n = common(s.name, r.name + ' ' + r.firm), d = r.pos && s.lat != null ? meters(r.pos, [s.lat, s.lng]) : null, a = d !== null ? d < 300 : common(s.addr, r.addr);
  const line = (l, ok, y, z, v) => `<dt>${l}</dt><dd>${st(ok ? [y, 'ok'] : [z, 'bad'])} <span class="m">${esc(v)}</span></dd>`;
  return T0 + `<dl>${line('Activité', r.open, 'En activité', 'Fermé', '')}${line('Nom', n, 'Correspond', 'Différent', r.name + (r.firm && r.firm !== r.name ? ' (' + r.firm + ')' : ''))}${line('Adresse', a, 'Correspond', 'Différente', r.addr + (d !== null && d >= 300 ? `, à ${d > 999 ? num(d / 1000).slice(0, -1) + ' km' : Math.round(d) + ' m'} du repère` : ''))}</dl>${NET.on || src !== 'ex' ? '' : '<p class="m" style="margin:8px 0 0">Exemple : ces réponses sont inventées.</p>'}`;
}
async function regLook(s) {
  if (!s.siret || REG[s.siret] !== undefined) return; REG[s.siret] = 0;
  if (!NET.on && src === 'ex') REG[s.siret] = {name:s.name, firm:s.name.toUpperCase(), addr:s.status === 'pending' ? '140 Rue de Vaugirard 75015 Paris' : s.addr, pos:s.status === 'pending' ? [48.8443, 2.3166] : [s.lat, s.lng], open:true};
  else try { REG[s.siret] = await VDSIRET(s.siret); } catch (e) { const k = s.siret; REG[k] = {err:e.message}; setTimeout(() => { if (REG[k] && REG[k].err) delete REG[k]; }, 20000); }
  if (ui.open && ui.open[0] === 'shop' && ui.open[1] === s.id && $('#reg')) $('#reg').innerHTML = regHtml(s);
}
const LIST = {shop:'shops', user:'users', offer:'offers', res:'res'};
let back0 = null;
function openD(kind, id) { const x = by(LIST[kind], id); if (!x) { toast('Cette fiche n\'existe plus.'); return; } if (!ui.open) back0 = document.activeElement; ui.open = [kind, id]; drawD(); $('#drawer').scrollTop = 0; $('#drawer').focus({preventScroll:true}); }
/* La preuve d'acceptation des conditions, gardée par la base */
const accs = {}; async function accordLook(id) { const put = () => { const e = $('#accord'); if (e && ui.open && ui.open[1] === id && accs[id]) e.textContent = accs[id]; }; put(); if (accs[id] || !NET.on) return; try { const p = await NET.call('vd_accord', {who:id}); accs[id] = p ? `${at(Date.parse(p.at))}, version du ${dfr(p.version)}` : 'Compte créé avant la charte'; } catch (e) { accs[id] = ''; } put(); }
function closeD() { ui.open = null; $('#drawer').hidden = $('#veil').hidden = true; if (dm) { dm.remove(); dm = null; } if (back0 && back0.isConnected) back0.focus(); }
function drawD() {
  if (!ui.open) return; const [k, id] = ui.open, x = by(LIST[k], id); if (!x) return closeD();
  if (dm) { dm.remove(); dm = null; }
  $('#drawer').innerHTML = DR[k](x); $('#drawer').hidden = $('#veil').hidden = false; if (k === 'shop') { mapD(); regLook(x); } if (k === 'user') accordLook(x.id);
}
let leaf; const leaflet = () => leaf = leaf || new Promise((ok, ko) => { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; c.integrity = 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H'; c.crossOrigin = 'anonymous'; document.head.append(c); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'; s.integrity = 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH'; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { leaf = null; ko(); }; document.head.append(s); });
async function mapD() {
  try { await leaflet(); } catch (e) { const b = $('#dmap'); if (b) b.innerHTML = '<p class="empty">La carte a besoin d\'une connexion internet.</p>'; return; }
  if (!$('#dmap') || dm) return; const L = window.L, c = pos || [48.8566, 2.3522]; dm = L.map('dmap', {scrollWheelZoom:false}).setView(c, pos ? 16 : 11);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(dm); pin = null; const put = p => { pos = p; if (pin) pin.setLatLng(p); else { pin = L.circleMarker(p, {radius:10, color:'#123a2a', weight:3, fillColor:'#ffb9c8', fillOpacity:1}).addTo(dm); } };
  if (pos) put(pos); if (can('shops')) dm.on('click', e => put([e.latlng.lat, e.latlng.lng])); dm.put = p => { put(p); dm.setView(p, 17); };
}

/* ---------- Écran ---------- */
const NAVN = () => ({shops:D.shops.filter(s => s.status === 'pending').length, disputes:openIssues().length + flagged().length});
const VIEW = {dash, payouts:payoutView, zones, disputes, settings, security, shops:() => tableView('shops'), users:() => tableView('users'), offers:() => tableView('offers'), res:() => tableView('res')};
function paint() {
  caches(); const n = NAVN();
  $('#side').innerHTML = `<div class="brand"><img src="icons/icon-192.png" alt="">Hopdurab</div>${Object.entries(TABS).map(([k, [l, i]]) => `<button data-tab="${k}" ${ui.tab === k ? 'aria-current="page"' : ''}>${i}${l}${n[k] ? `<span class="n">${n[k]}</span>` : ''}</button>`).join('')}<div class="sp"></div><a href="site/">${I('<path d="M15 6l-6 6 6 6"/>')}Ouvrir le site</a><a href="index.html?app">${I('<path d="M15 6l-6 6 6 6"/>')}Ouvrir l'app</a>${NET.on ? `<button data-out>${I('<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/>')}Se déconnecter</button>` : ''}<div id="who">${NET.on ? `${esc(meU().name)} · ${esc((TEAM[team()] || [''])[0])}` : 'Mode démo'}</div>`;
  $('#h1').textContent = TABS[ui.tab][0]; document.title = `${TABS[ui.tab][0]} · Hopdurab Admin`; live();
  $('#demo').innerHTML = NET.on ? '' : `<div class="demo"><span>${src === 'ex' ? '<b>Données d\'exemple.</b> Ces commerces, clients et ventes sont inventés pour te montrer l\'admin.' : '<b>Données de l\'app dans ce navigateur.</b> Ce que tu changes ici change aussi dans l\'app ouverte à côté.'}</span><button class="btn s" data-src="${src === 'ex' ? 'app' : 'ex'}">${src === 'ex' ? 'Voir les données de l\'app' : 'Voir les données d\'exemple'}</button>${NET.demo ? '<button class="btn" data-real>Quitter la démo</button>' : ''}</div>`;
  VIEW[ui.tab]();
  const a = document.activeElement; if (ui.open && !($('#drawer').contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) { const y = $('#drawer').scrollTop; drawD(); $('#drawer').scrollTop = y; }
}
function live() { const off = NET.on && NET.state().offline, l = $('#live'); l.textContent = !NET.on ? 'Démo, rien n\'est envoyé' : off ? 'Hors connexion' : 'En direct'; l.style.setProperty('--c', !NET.on ? 'var(--orange)' : off ? 'var(--red)' : 'var(--green)'); }
function go(t) { ui.tab = t; if (t === 'payouts' && NET.on && virs) virLoad(); if (zm) { zm.remove(); zm = null; } history.replaceState(null, '', '#' + t); $('#view').innerHTML = ''; paint(); scrollTo(0, 0); }

document.addEventListener('click', async e => {
  if (e.target.id === 'veil') return closeD();
  const b = e.target.closest('button,[data-open],[data-zoom],[data-zone]'); if (!b) return; if (b.dataset.zone) { if (zm) zm.setView(b.dataset.zone.split(',').map(Number), 14); return; } const d = b.dataset, [, id] = ui.open || [], x = ui.open && by(LIST[ui.open[0]], id);
  if (d.tab) return go(d.tab);
  if ('close' in d) return closeD();
  if (d.open) return openD(d.open, d.id);
  if (d.zoom) { const g = $('#dlg'); g.innerHTML = `<img src="${esc(D.photos[d.zoom])}" alt="Photo envoyée par le client"><form method="dialog" style="margin-top:12px;text-align:right"><button class="btn s">Fermer</button></form>`; return g.showModal(); }
  if (d.per) { ui.per = +d.per; ui.gran = ui.per > 90 ? 'month' : ui.per > 30 ? 'week' : 'day'; return dash(); }
  if (d.met) { ui.metric = d.met; return dash(); } if (d.gran) { ui.gran = d.gran; return dash(); } if ('table' in d) { ui.table = !ui.table; return dash(); }
  if (d.dsp) { ui.dsp = d.dsp; return disputes(); }
  if (d.sort !== undefined) { const s = tst(ui.tab), i = +d.sort; s.sort = s.sort[0] === i ? [i, -s.sort[1]] : [i, 1]; s.page = 0; return tableView(ui.tab); }
  if (d.page) { tst(ui.tab).page += +d.page; tableView(ui.tab); return scrollTo(0, 0); }
  if ('backup' in d) return backup(b);
  if (d.papier) { b.disabled = true; const v = virs.l.find(x => x.id === d.papier); return (NET.on ? VDVIR.get(v.id) : VDPAPIER(VDVIR.doc(v))).catch(e => toast(e.message)).finally(() => { b.disabled = false; }); }
  if (d.pay) return pay([d.pay]);
  if ('payall' in d) return pay(payouts(ui.pm).l.filter(x => !virOf(x.id, ui.pm)).map(x => x.id));
  if (d.export === 'payouts') return exportCsv('virements-' + ui.pm, ['Commerce', 'Fin de l\'IBAN', 'Paniers', 'Ventes (€)', 'Commission (€)', 'À verser (€)', 'Date du virement'], payouts(ui.pm).l.map(x => [shopN(x.id), (D.shops.find(s => s.id === x.id) || {}).ibanEnd || '', x.n, num(x.vol), num(x.com), num(x.net), payDay(ui.pm)]));
  if (d.export === 'log') return exportCsv('journal', ['Quand', 'Qui', 'Action'], logList().map(l => [at(l.at), l.who, l.what]));
  if (d.export) { const c = T[d.export]; return exportCsv({shops:'commerces', users:'comptes', offers:'offres', res:'reservations'}[d.export], c.cols.map(h => h[0]), list(d.export).map(r => c.cols.map(([h, v]) => { const y = v(r); return /^(Inscrit|Réservé) le$/.test(h) ? at(y) : typeof y === 'number' ? String(y).replace('.', ',') : y; }))); }
  if (d.src) { src = d.src; if (src === 'app' && !read('localdrop.v1')) { src = 'ex'; return toast('Ouvre d\'abord l\'app dans ce navigateur : elle créera ses données.'); } localStorage.setItem('voisidrop.admin.src', JSON.stringify(src)); Z = null; closeD(); load(); $('#view').innerHTML = ''; return paint(); }
  if ('real' in d) return NET.mode('real');
  if ('out' in d) { await NET.signOut(); D = blank(); closeD(); return login(); }
  if (d.shop) {
    const [t, m, ok] = {active:['Approuver ce commerce ?', 'Il devient visible par les clients.', /pending|fix/.test(x.status) ? 'Approuver' : 'Réactiver'], refused:['Refuser ce commerce ?', 'Le commerçant est prévenu.', 'Refuser'], fix:['Demander une correction ?', 'Le commerçant est prévenu. Il corrige sa fiche et la renvoie, sans tout recommencer.', 'Envoyer la demande'], suspended:['Suspendre ce commerce ?', 'Ses offres sont cachées tout de suite. Les réservations déjà faites restent valables.', 'Suspendre']}[d.shop];
    const w = await ask(t, m, {ok, field:d.shop === 'active' ? '' : d.shop === 'fix' ? 'Ce qu\'il faut corriger, envoyé au commerçant' : 'Raison envoyée au commerçant', danger:!/active|fix/.test(d.shop), need:d.shop === 'fix'}); if (w !== null) act({o:'adm_shop', id, status:d.shop, why:w}, 'C\'est fait, le commerçant est prévenu.'); return;
  }
  if (d.boost) return act({o:'adm_boost', id, on:d.boost === '1'}, d.boost === '1' ? 'Boost activé.' : 'Boost arrêté.');
  if (d.user) { const w = await ask(d.user === 'suspended' ? 'Suspendre ce compte ?' : 'Réactiver ce compte ?', d.user === 'suspended' ? `${x.name} ne pourra plus utiliser Hopdurab.` : `${x.name} pourra de nouveau se connecter.`, {danger:d.user === 'suspended'}); if (w !== null) act({o:'adm_user', id, status:d.user}, 'Compte mis à jour.'); return; }
  if ('refund' in d) { const p = x.status === 'pending', w = await ask(p ? 'Annuler cette réservation ?' : 'Rembourser ce client ?', `${eur(amt(x))} pour la réservation ${x.code}. Le paiement est simulé. Cette action ne s'annule pas.`, {ok:p ? 'Annuler la réservation' : 'Rembourser'}); if (w !== null) act({o:p ? 'adm_void' : 'adm_refund', id}, 'C\'est fait, le client est prévenu.'); return; }
  if ('offdel' in d) { const w = await ask('Retirer cette offre ?', 'Les clients ne la verront plus. Les réservations déjà faites restent valables.', {ok:'Retirer'}); if (w !== null && await act({o:'adm_offer_del', id}, 'Offre retirée.')) closeD(); return; }
  if (d.write) { const w = await ask(`Écrire à ${userN(d.write)}`, 'Le message arrive dans la cloche de l\'app.', {ok:'Envoyer', field:'Message', danger:false}); if (w) act({o:'adm_message', to:d.write, text:w}, 'Message envoyé.'); return; }
  if (d.iss) { const ok = d.iss === '1', ans = ($(`[data-ans="${CSS.escape(d.id)}"]`) || {}).value || '', w = await ask(ok ? 'Rembourser ce client ?' : 'Refuser cette demande ?', 'Le client reçoit la décision' + (ans.trim() ? ' et ta réponse.' : '.'), {ok:ok ? 'Rembourser' : 'Refuser', danger:!ok}); if (w !== null) act({o:'adm_issue', id:d.id, ok, answer:ans}, 'Décision envoyée au client.'); return; }
  if (d.rev) return act({o:'adm_review', id:d.id, hidden:d.rev === '1'}, d.rev === '1' ? 'Avis masqué.' : 'Avis visible.');
  if (d.teamoff) { const w = await ask('Retirer cette personne de l\'équipe ?', 'Son compte redevient un compte client.', {ok:'Retirer'}); if (w !== null) act({o:'adm_team', email:d.teamoff, team:'none'}, 'Équipe mise à jour.'); return; }
  if ('geo' in d) {
    const a = $('#xa').value.trim(); if (!a) return; $('#shopErr').textContent = '';
    try { const r = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(a))).json(); if (!r.length) { $('#shopErr').textContent = 'Adresse introuvable : ajoute la ville, ou clique sur la carte.'; return; } await leaflet(); dm.put([+r[0].lat, +r[0].lon]); toast('Position trouvée. Vérifie-la puis enregistre.'); } catch (z) { $('#shopErr').textContent = 'Recherche impossible : clique sur la carte.'; }
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.open && !$('#dlg').open) closeD(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-open],img[data-zoom]')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('input', e => { if (e.target.id === 'tq') { const s = tst(ui.tab); s.q = e.target.value; s.page = 0; $('#tbl').innerHTML = tableHtml(ui.tab); } if (e.target.id === 'lq') { ui.logq = e.target.value; $('#lbox').innerHTML = logHtml(logList().slice(0, 100)); } });
document.addEventListener('change', async e => {
  if (e.target.id === 'pm') { ui.pm = e.target.value; ui.payBad = []; return payoutView(); }
  const d = e.target.dataset; if (d.f) { const s = tst(ui.tab); s.f[d.f] = e.target.value; s.page = 0; $('#tbl').innerHTML = tableHtml(ui.tab); }
  if (d.team) { const v = e.target.value, w = await ask('Changer ce rôle ?', `${TEAM[v][0]} : ${TEAM[v][1].toLowerCase()}.`, {danger:false}); if (w === null || !await act({o:'adm_team', email:d.team, team:v}, 'Rôle mis à jour.')) { $('#view').innerHTML = ''; paint(); } }
});
document.addEventListener('submit', async e => {
  const f = e.target; if (f.method === 'dialog') return; e.preventDefault();
  if (f.id === 'setF') { const c = +$('#sc').value, b = +$('#sb').value, m = +$('#sm').value, pp = +$('#sp').value; if (!(pp >= 0 && pp <= 200)) return toast('Le prix du Pro doit être entre 0 et 200 €.'); if (!(c >= 0 && c <= 50 && b >= 0 && b <= 100 && m >= 0 && m <= 20)) return toast('Valeurs possibles : commission 0 à 50 %, Boost 0 à 100 €, 0 à 20 places.'); const w = await ask('Enregistrer ces réglages ?', `Commission ${num(c)} %, Boost ${eur(b)} par mois, ${m} places, Pro ${eur(pp)} par mois. Ils s'appliquent tout de suite.`, {ok:'Enregistrer', danger:false}); if (w !== null) { document.activeElement.blur(); act({o:'adm_settings', p:{commission:c / 100, boostPrice:b, maxBoost:Math.round(m), proPrice:pp}}, 'Réglages enregistrés.'); } }
  if (f.id === 'msgF') { const t = $('#msgT').value.trim(), a = $('#msgA'); if (!t) return toast('Écris ton message.'); const w = await ask('Envoyer ce message ?', `À : ${a.selectedOptions[0].textContent}. Un message envoyé ne peut pas être repris.`, {ok:'Envoyer', danger:false}); if (w !== null && await act({o:'adm_message', to:a.value, text:t}, 'Message envoyé.')) { $('#msgT').value = ''; document.activeElement.blur(); settings(); } }
  if (f.id === 'teamF') { const m = $('#tm').value, r = $('#tr').value, w = await ask('Ajouter à l\'équipe ?', `${m} deviendra « ${TEAM[r][0]} ».`, {ok:'Ajouter', danger:false}); if (w !== null) { document.activeElement.blur(); if (await act({o:'adm_team', email:m, team:r}, 'Équipe mise à jour.')) { $('#view').innerHTML = ''; paint(); } } }
  if (f.id === 'shopF') {
    const h = DAYL.map((_, i) => $(`[data-hd="${i}"]`).checked ? [$(`[data-ha="${i}"]`).value, $(`[data-hb="${i}"]`).value] : null), bad = h.findIndex(q => q && !(q[0] && q[1] && q[0] < q[1])); if (bad >= 0) { $('#shopErr').textContent = `${DAYL[bad]} : la fermeture doit être après l'ouverture.`; return; }
    document.activeElement.blur(); act({o:'adm_shop_edit', id:ui.open[1], p:{name:$('#xn').value.trim(), cat:$('#xc').value, addr:$('#xa').value.trim(), note:$('#xo').value.trim(), hours:h, ...(pos ? {lat:pos[0], lng:pos[1]} : {})}}, 'Fiche enregistrée.');
  }
  if (f.id === 'loginF') {
    const b = f.querySelector('.btn'); b.disabled = true; $('#lErr').textContent = '';
    try { const m = $('#lm').value.trim().toLowerCase(); if (NET.user && meU().email === m) await NET.relog($('#lp').value); else await NET.signIn(m, $('#lp').value); await NET.sync(true); gate(); if (b.isConnected) b.disabled = false; } catch (z) { const q = $('#lErr'); if (q) q.textContent = z.message; b.disabled = false; }
  }
});

/* ---------- Entrée ---------- */
function login(note, mail) {
  $('#app').hidden = true; $('#login').hidden = false;
  $('#login').innerHTML = `<img src="icons/apple-touch-icon.png" alt=""><h1>Administration</h1><form class="card" id="loginF"><label class="m" for="lm">E-mail</label><input id="lm" type="email" autocomplete="username" required value="${esc(mail || '')}"><label class="m" for="lp">Mot de passe</label><input id="lp" type="password" autocomplete="current-password" required><button class="btn">Se connecter</button><p class="err" id="lErr" role="alert">${esc(note || '')}</p></form><p class="m" style="text-align:center"><a href="site/" style="color:inherit">Retour à l'app</a></p>`;
}
function gate() {
  if (!NET.user || !meU().id) return;
  if (meU().role !== 'admin') return login('Ce compte n\'a pas accès à l\'administration.');
  if (D.sure === false) { const e = meU().email; if ($('#app').hidden && $('#lp')) return; closeD(); return login('Redonne ton mot de passe pour entrer dans l\'administration.', e); }
  if ($('#app').hidden) { $('#login').hidden = true; $('#app').hidden = false; } paint();
}
if (NET.on) {
  if (!NET.user) login(); else { $('#login').hidden = false; $('#login').innerHTML = '<p class="m" style="text-align:center">Chargement…</p>'; }
  NET.start({state:() => D, applied:gate, refused:l => toast(l[0].msg), status:live, out:m => { D = blank(); closeD(); login(m); }});
} else {
  load(); $('#app').hidden = false; paint();
  addEventListener('storage', e => { if (e.key === (src === 'app' ? 'localdrop.v1' : DK) && e.newValue) { load(); paint(); } });
}
}
