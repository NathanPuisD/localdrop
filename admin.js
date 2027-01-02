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
const CATS = {boul:'Boulangerie', patis:'Pâtisserie', pizza:'Pizzeria', trait:'Traiteur', fruit:'Primeur', bouch:'Boucherie', epic:'Épicerie', fleur:'Fleuriste', autre:'Autre'};
const SST = {active:['Actif', 'ok'], pending:['À valider', 'wait'], fix:['À corriger', 'wait'], refused:['Refusé', 'bad'], suspended:['Suspendu', 'bad']};
const BST = {pending:['À retirer', 'wait'], done:['Récupéré', 'ok'], cancelled:['Annulé', 'bad'], noshow:['Non récupéré', '']};
const PST = {authorized:'Bloqué', captured:'Payé', released:'Débloqué', refunded:'Remboursé', counter:'Au comptoir'};
const REASONS = {closed:'Commerce fermé', wrong:'Panier non conforme', bad:'Produit abîmé ou périmé', allerg:'Allergène non signalé', other:'Autre problème'};
const TEAM = {owner:['Propriétaire', 'Tout, y compris les réglages et l\'équipe'], manager:['Gestionnaire', 'Commerces, clients, remboursements, avis, assistance et messages'], support:['Support', 'Assistance, litiges, avis et remboursements'], reader:['Lecture seule', 'Tout regarder, sans rien changer. Les e-mails sont cachés']};
const ROLE = {client:'Client', merchant:'Commerçant', admin:'Équipe'}, DAYL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const RIGHTS = {manager:['shops', 'users', 'refund', 'reviews', 'message', 'help'], support:['refund', 'reviews', 'help']};
const I = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const TABS = {
  dash:['Accueil', I('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>')],
  shops:['Commerces', I('<path d="M3 10l2-6h14l2 6M4 10h16M5 10v10h14V10M10 20v-5h4v5"/>')],
  users:['Clients', I('<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6"/>')],
  offers:['Offres', I('<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>')],
  res:['Réservations', I('<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10"/>')],
  payouts:['Argent', I('<path d="M3 7h18v11H3zM3 11h18M7 15h4"/>')],
  disputes:['Problèmes', I('<path d="M4 5h16v11H9l-5 4zM12 8v3M12 13v.5"/>')],
  help:['Assistance', I('<path d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5"/>')],
  zones:['Quartiers', I('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>')],
  settings:['Réglages', I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')],
  plus:['Plus', I('<path d="M4 7h16M4 12h16M4 17h16"/>')]
};

/* ---------- Données ---------- */
const blank = () => ({shops:[], offers:[], res:[], reviews:[], issues:[], tickets:[], scheds:[], users:[], log:[], photos:{}, settings:{commission:.2, boostPrice:4.99, maxBoost:3, proPrice:14.99}, session:null});
const DK = 'voisidrop.admin.demo';
const read = k => { try { return JSON.parse((localStorage.getItem(k) || 'null').replace(/VoisiDrop|Yadurab/g, 'Hopdurab')); } catch (e) { return null; } };
let src = read('voisidrop.admin.src') === 'app' && read('localdrop.v1') ? 'app' : 'ex', D = blank();
const ui = {tab:'dash', det:false, sel:{}, set:'prix', to:'client', from:null, dirty:null, flt:false, drafts:{}, per:30, metric:'vol', gran:'day', table:false, t:{}, open:null, dsp:'open', logq:''};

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
  [['bad', 'Deux viennoiseries étaient moisies.'], ['wrong', 'Il manquait un article dans le panier.'], ['closed', 'Le rideau était baissé à 18 h 45.']].forEach(([reason, text], i) => { const r = last[i * 9]; if (r) d.issues.push({id:'i' + i, resId:r.id, shopId:r.shopId, userId:r.userId, reason, text, photo:null, at:r.created + 8e6, status:'open', ...(i ? {say:i === 1, sayText:i === 2 ? 'J\'étais ouvert jusqu\'à 19 h 30, le client n\'est pas venu.' : '', sayBy:'Karim', sayAt:r.created + 9e6} : {})}); });
  const bad = d.reviews.filter(v => v.stars < 4 && v.text).slice(-2); bad.forEach(v => { v.reported = true; });
  { const C = i => d.users[12 + i], R = c => d.res.filter(r => r.userId === c.id && r.status === 'done').at(-1), h = 36e5, T = (id, c, subj, r, msgs, more) => d.tickets.push({id, userId:c.id, subj, resId:r ? r.id : null, title:r ? r.title : '', status:'open', ask:null, seen:now, tseen:0, created:now - msgs[0][2] * h, upd:now - msgs.at(-1)[2] * h, msgs:msgs.map(([t, txt, n]) => ({team:!!t, who:t ? 'Alex' : c.name, txt, at:now - n * h})), ...more});
    const k = d.users.find(u => u.id === 'm1'); T('t1', C(0), 'resa', R(C(0)), [[0, 'Bonjour, il manquait 2 croissants dans mon sac.', .2]]); T('t2', k, 'paie', null, [[0, 'Je n\'ai pas reçu mon virement de novembre.', 1.1]]); T('t3', C(5), 'compte', null, [[0, 'Je n\'arrive pas à changer mon e-mail.', 26], [1, 'Bonjour ! Va dans Paramètres, puis Compte et données. Dis-moi si ça marche.', 24]], {tseen:now}); T('t4', C(7), 'resa', R(C(7)), [[0, 'Le commerce était fermé.', 72], [1, 'C\'est remboursé, désolé.', 70]], {status:'done', tseen:now}); }
  d.log = [['Commerce validé : Pizza Nonna', 'x1', 60], ['Commerce suspendu : Pizzeria Vesuvio (fiche incomplète)', 'x9', 12], ['Équipe : alex@exemple.test → support', 'e-s', 40], ['Demande d\'inscription : Maison Feuillette', 'x8', 1]].map(([what, ref, n]) => ({at:now - n * 864e5, who:'admin@exemple.test', what, ref})).sort((a, b) => b.at - a.at);
  return d;
}
function load() {
  if (NET.on) return; const k = src === 'app' ? 'localdrop.v1' : DK; let s = read(k);
  if (src === 'ex' && (!s || s.day !== day() || !s.tickets)) { s = example(); s.day = day(); try { localStorage.setItem(DK, JSON.stringify(s)); } catch (e) {} }
  D = {...blank(), ...s};
}
function store() { try { localStorage.setItem(src === 'app' ? 'localdrop.v1' : DK, JSON.stringify(D)); } catch (e) { toast('Mémoire du navigateur pleine : ce changement ne sera pas gardé.'); } }
const by = (l, id) => (D[l] || []).find(x => x.id === id);
const shopN = id => (by('shops', id) || {name:'Commerce'}).name, userN = id => id ? (by('users', id) || {name:'Client'}).name : src === 'app' && !NET.on ? 'Client d\'exemple' : 'Compte supprimé';
const meU = () => by('users', D.session) || {}, team = () => NET.on ? D.team : 'owner';
/* Mon commerce, ou celui où je travaille : aucune action d'administration dessus, la base refuse aussi */
const ours = id => D.shops.some(s => s.id === id && s.owner === D.session) || (meU().shopIds || []).includes(id), OURS = 'Tu fais partie de ce commerce : une autre personne de l\'équipe doit s\'en occuper.';
const oursNote = id => ours(id) ? `<p class="note"><b>C'est ton commerce.</b> Une autre personne de l'équipe doit s'en occuper.${D.users.filter(u => u.role === 'admin' && u.status !== 'suspended').length < 2 ? ' Tu es seul pour l\'instant : <button class="lk" data-sel="go:settings:equipe">ajouter quelqu\'un à l\'équipe</button>' : ''}</p>` : '';
const oursU = u => u.role !== 'admin' && D.shops.some(s => ours(s.id) && (s.owner === u.id || (u.shopIds || []).includes(s.id)));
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
  { const x = /^adm_(shop|boost)/.test(o.o) ? o.id : o.o === 'adm_offer_del' ? f.shopId : /refund|void/.test(o.o) ? r.shopId : o.o === 'adm_issue' ? i.shopId : o.o === 'adm_review' ? v.shopId : ''; if (x && ours(x) || o.o === 'adm_user' && oursU(u)) stop(OURS); }
  if (/^help_/.test(o.o)) { AIDE.local(D, meU(), o, true); return; }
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
    case 'adm_team': { const x = D.users.find(y => y.email && y.email.toLowerCase() === o.email.trim().toLowerCase()); if (!x) stop('Cette personne doit d\'abord créer un compte client avec cet e-mail.'); if (x.id === D.session) stop('Tu ne peux pas changer tes propres droits.');
      if (o.team === 'none') { x.role = D.shops.some(s => s.owner === x.id && /active|suspended/.test(s.status || 'active')) ? 'merchant' : 'client'; x.team = null; } else { x.role = 'admin'; x.team = o.team; } log(`Équipe : ${x.email} → ${o.team === 'none' ? 'retiré' : TEAM[o.team][0].toLowerCase()}`, x.id); break; }
  }
}
let working = false;
async function act(op, done) {
  if (working) return false; working = true;
  try { if (NET.on) await NET.act(op); else { load(); local(op); store(); } if (done) toast(done); paint(); return true; }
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

/* ---------- La page : une liste à gauche, le détail à droite. Sur téléphone, l'une puis l'autre. ---------- */
const KIND = {shops:'shop', users:'user', offers:'offer', res:'res'}, LIST = {shop:'shops', user:'users', offer:'offers', res:'res'}, TABOF = {shop:'shops', user:'users', offer:'offers', res:'res'};
const mob = () => matchMedia('(max-width:820px)').matches;
/* On ne redessine que ce qui a changé, et jamais un formulaire commencé */
function put(el, html) { if (!el || el._h === html) return false; el._h = html; el.innerHTML = html; return true; }
function frame(l, d, id = '') {
  const v = $('#view'), k = ui.tab + (ui.tab === 'settings' ? ':' + ui.set : '');
  if (!$('#lp') || v.dataset.t !== ui.tab) { if (dm) { dm.remove(); dm = null; } if (zm) { zm.remove(); zm = null; } v.innerHTML = '<section id="lp" aria-label="Liste"></section><section id="dp" aria-label="Détail" tabindex="-1"></section>'; ui.dirty = null; }
  v.dataset.t = ui.tab; v.dataset.d = ui.det ? 1 : ''; const lp = $('#lp'), dp = $('#dp'), key = k + '/' + id;
  if (l !== null) put(lp, l);
  if (dp.dataset.k === key && (ui.dirty === key || dp.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) return false;
  if (dp.dataset.k !== key) { ui.dirty = null; dp.scrollTop = 0; dp._h = null; } dp.dataset.k = key; return put(dp, d);
}
const TINT = {ok:'ok', wait:'wait', bad:'bad'};
const li = (sel, on, a, b, c = '', t = '') => `<button class="li" data-sel="${esc(sel)}" ${on ? 'aria-current="true"' : ''}><span><b>${esc(a)}</b><small>${esc(b)}</small></span>${c ? `<em class="${TINT[t] || ''}">${esc(c)}</em>` : ''}</button>`;
const lhead = t => `<h2 class="lt">${t}</h2>`;
/* Titre du détail : retour, nom, phrase, boutons */
function head(t, sub, bs = '') { const f = ui.from; return `<header class="dh"><button class="bk" data-bk ${f ? 'data-f' : ''}>${I('<path d="M15 5l-7 7 7 7"/>')}${f ? TABS[f[0]][0] : TABS[ui.tab][0]}</button><div class="dt"><div><h1>${esc(t)}</h1>${sub ? `<p>${sub}</p>` : ''}</div></div></header>${bs ? `<div class="bs">${bs}</div>` : ''}`; }
const kp = l => `<div class="kp">${l.map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b>${c ? `<small>${c}</small>` : ''}</div>`).join('')}</div>`;
const facts = (t, r, x = '') => `<section class="fa">${t ? `<h2>${t}</h2>` : ''}<dl>${r.filter(Boolean).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${x}</section>`;
const duo = (...x) => `<div class="duo">${x.filter(Boolean).join('')}</div>`, sec = (t, b) => `<section><h2>${t}</h2>${b}</section>`;
const none = t => `<div class="empty">${t}</div>`, nb = (n, a, b) => `${int(n)} ${n > 1 ? b : a}`;

/* ---------- Listes : recherche, filtres, tri, pages, export ---------- */
const ROW = {
  shops:s => [s.name, CATS[s.cat] || '', ...SST[s.status || 'active']],
  users:u => [u.name, u.role === 'merchant' ? 'Commerçant' : nb(ust(u.id).n, 'réservation', 'réservations'), u.status === 'suspended' ? 'Suspendu' : eur(ust(u.id).sum), u.status === 'suspended' ? 'bad' : ''],
  offers:o => [o.title, `${shopN(o.shopId)}${o.date === day() ? '' : ', ' + dfr(o.date)}`, o.date < day() ? nb(Math.max(0, (o.qty0 || 0) - o.qty), 'vendu', 'vendus') : o.qty > 0 ? nb(o.qty, 'restant', 'restants') : 'Complet', o.date < day() ? '' : o.qty > 0 ? 'ok' : 'wait'],
  res:r => [r.code, `${userN(r.userId)}, ${shopN(r.shopId)}`, ...BST[r.status]]
};
const NAME = {shops:['commerce', 'commerces'], users:['compte', 'comptes'], offers:['offre', 'offres'], res:['réservation', 'réservations']};
function rowsHtml(k) {
  const s = tst(k), l = list(k), n = 40, pages = Math.max(1, Math.ceil(l.length / n)); s.page = Math.min(s.page, pages - 1); const part = l.slice(s.page * n, s.page * n + n);
  return (part.map(r => li(r.id, ui.open && ui.open[1] === r.id, ...ROW[k](r))).join('') || none(T[k].rows().length ? 'Aucun résultat avec cette recherche.' : 'Rien pour l\'instant.')) + (pages > 1 ? `<div class="pager"><button class="btn s" data-page="-1" ${s.page ? '' : 'disabled'}>Avant</button>${s.page + 1} / ${pages}<button class="btn s" data-page="1" ${s.page < pages - 1 ? '' : 'disabled'}>Après</button></div>` : '');
}
function tools(k) {
  const c = T[k], s = tst(k), all = c.rows(), [fid,, opts, t] = c.filters[0], more = c.filters.slice(1).filter(([id]) => s.f[id]).length;
  const chip = (v, l) => `<button data-chip="${v}" aria-pressed="${(s.f[fid] || '') === v}">${l}</button>`;
  return lhead(`<span id="lcount">${nb(list(k).length, ...NAME[k])}</span>`) + `<input type="search" id="tq" placeholder="${c.ph}" aria-label="Rechercher" value="${esc(s.q)}">
    <div class="chips" role="group" aria-label="Afficher">${chip('', 'Tous')}${opts.filter(([v]) => s.f[fid] === v || all.some(r => t(r, v))).map(([v, l]) => chip(v, l)).join('')}</div>
    <details class="flt" ${ui.flt ? 'open' : ''}><summary>Trier et filtrer${more ? ` (${more})` : ''}</summary><div>${c.filters.slice(1).map(([id, a, o]) => `<select data-f="${id}" aria-label="${a}"><option value="">${a}</option>${o.map(([v, l]) => `<option value="${v}" ${s.f[id] === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`).join('')}
    <select data-tri aria-label="Trier par">${c.cols.map(([h], i) => [[i, -1], [i, 1]].map(([x, d]) => `<option value="${x},${d}" ${s.sort[0] === x && s.sort[1] === d ? 'selected' : ''}>${h} ${d < 0 ? '↓' : '↑'}</option>`).join('')).join('')}</select><button class="btn s" data-export="${k}">Exporter pour Excel</button></div></details><div id="tbl"></div>`;
}
function tableView(k) {
  const kind = KIND[k], cur = ui.sel[k] && by(k, ui.sel[k]) || (mob() && !ui.det ? null : list(k)[0]) || null; ui.open = cur ? [kind, cur.id] : null;
  if (ui.sel[k] && (!cur || cur.id !== ui.sel[k])) ui.sel[k] = null;
  const typing = document.activeElement && document.activeElement.id === 'tq';
  if (dm && $('#dp') && $('#dp').dataset.k !== k + '/' + (cur ? cur.id : '')) { dm.remove(); dm = null; }
  const h = cur ? DR[kind](cur) : none('Choisis une ligne dans la liste.'), fresh = frame(typing && $('#tq') ? null : tools(k), h, cur ? cur.id : '');
  put($('#tbl'), rowsHtml(k)); const n = $('#lcount'); if (n) n.textContent = nb(list(k).length, ...NAME[k]);
  if (fresh && cur) { if (kind === 'shop') { if (dm) { dm.remove(); dm = null; } if ($('.ed[open]')) mapD(); regLook(cur); } if (kind === 'user') accordLook(cur.id); }
}

/* ---------- Accueil ---------- */
const MET = {vol:['Ventes', r => paid(r) ? amt(r) : 0, eur], com:['Commission', r => paid(r) ? comOf(r) : 0, eur], bags:['Paniers sauvés', r => paid(r) ? r.qty : 0, int]};
function bucket(k, g) { if (g === 'day') return k; if (g === 'month') return k.slice(0, 7); const d = new Date(k + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return key(d); }
const blabel = (b, g, long) => g === 'month' ? new Date(b + '-01T12:00').toLocaleDateString('fr-FR', {month:long ? 'long' : 'short', year:long ? 'numeric' : undefined}) : (long && g === 'week' ? 'Semaine du ' : '') + new Date(b + 'T12:00').toLocaleDateString('fr-FR', {day:'numeric', month:long ? 'long' : 'short'});
function series() { const m = new Map(); for (let i = ui.per - 1; i >= 0; i--) { const b = bucket(day(-i), ui.gran); if (!m.has(b)) m.set(b, 0); } const from = day(1 - ui.per), f = MET[ui.metric][1]; D.res.forEach(r => { if (r.date >= from) { const b = bucket(r.date, ui.gran); if (m.has(b)) m.set(b, m.get(b) + f(r)); } }); return [...m]; }
const mName = m => { const t = new Date(m + '-15T12:00').toLocaleDateString('fr-FR', {month:'long', year:'numeric'}); return t[0].toUpperCase() + t.slice(1); };
const dueOf = m => virs && !virs.bad ? payouts(m).l.filter(x => !virOf(x.id, m)) : [];
function todos() {
  const p = D.shops.filter(s => s.status === 'pending'), i = openIssues(), f = flagged(), late = pMonths().filter(mBox).map(m => [m, dueOf(m)]).filter(x => x[1].length), sum = l => l.reduce((t, x) => t + x, 0), noIb = D.shops.filter(s => (s.status || 'active') === 'active' && !s.ibanEnd);
  return [p.length && ['shops:' + (p.length === 1 ? p[0].id : ''), nb(p.length, 'commerce à valider', 'commerces à valider'), p.slice(0, 2).map(s => s.name).join(', '), 'Valider'],
    i.length && ['disputes:i:' + i.slice().sort((a, b) => a.at - b.at)[0].id, i.length > 1 ? `${i.length} clients demandent un remboursement` : '1 client demande un remboursement', eur(sum(i.map(x => amt(by('res', x.resId) || {pay:{amount:0}})))) + ' en tout', 'Répondre'],
    /* Une seule ligne, avec le total : elle ouvre le mois le plus ancien */
    late.length && ['payouts:' + late.at(-1)[0], nb(sum(late.map(x => x[1].length)), 'virement en retard', 'virements en retard'), `${eur(sum(late.map(x => sum(x[1].map(y => y.net)))))} en tout, ${late.length > 1 ? `sur ${late.length} mois` : `pour ${mName(late[0][0]).toLowerCase()}`}`, 'Verser'],
    can('help') && teamT().some(waits) && ['help:', nb(teamT().filter(waits).length, 'message à lire', 'messages à lire'), teamT().filter(waits).slice(0, 2).map(t => userN(t.userId)).join(', '), 'Répondre'],
    f.length && ['disputes:v:' + f[0].id, nb(f.length, 'avis signalé', 'avis signalés'), 'Par des commerces', 'Lire'],
    noIb.length && ['shops:' + noIb[0].id, nb(noIb.length, 'commerce sans IBAN', 'commerces sans IBAN'), 'Impossible à payer sans lui', 'Voir', 'wait']].filter(Boolean);
}
function virAsk() { if (!virs) { if (NET.on) virLoad(); else virs = {live:false, l:[]}; } }
function dash() {
  virAsk(); const a = day(1 - ui.per), b = day(1 - 2 * ui.per), cur = D.res.filter(r => r.date >= a), prev = D.res.filter(r => r.date >= b && r.date < a), sum = (l, f) => l.reduce((t, r) => t + f(r), 0);
  const delta = (x, y) => !y ? '' : `<span class="${x >= y ? 'up' : 'down'}">${Math.abs(Math.round((x - y) / y * 100))} % de ${x >= y ? 'plus' : 'moins'}</span> qu'avant`;
  const K = k => { const [l, f, h] = MET[k], x = sum(cur, f); return [l, h(x), delta(x, sum(prev, f))]; };
  const act7 = new Set(cur.map(r => r.userId).filter(Boolean)).size, back = cur.filter(r => (r.pay || {}).status === 'refunded'), held = sum(D.res.filter(r => (r.pay || {}).status === 'authorized'), amt), boosts = D.shops.filter(s => s.boost && s.status === 'active' && !s.boostUntil).length, pros = D.users.map(u => u.pro).filter(p => p && p.until > Date.now());
  const off = D.offers.filter(o => o.date === day() && !o.hist), now = D.res.filter(r => r.date === day());
  const top = {}; cur.forEach(r => { if (paid(r)) top[r.shopId] = (top[r.shopId] || 0) + amt(r); }); const tl = Object.entries(top).sort((x, y) => y[1] - x[1]).slice(0, 6), mx = tl.length ? tl[0][1] : 1, td = todos();
  const seg = (n, l, on, at) => `<div class="seg" role="group" aria-label="${n}">${l.map(([v, t]) => `<button data-${at}="${v}" aria-pressed="${on === v}">${t}</button>`).join('')}</div>`;
  frame(lhead('À faire') + (td.map(([g, x, y, z, c]) => li('go:' + g, false, x, y, z, c || 'ok')).join('') || `<p class="calm">Rien à faire. Tout est à jour.</p>`),
    head(`Bonjour ${meU().name && NET.on ? meU().name : ''}`.trim(), new Date().toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'}).replace(/^./, c => c.toUpperCase()), seg('Période', [[7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '1 an']], ui.per, 'per') + (can('message') ? '<button class="btn s" data-sel="go:settings:message">Envoyer une notification</button>' : '')) +
    kp([K('vol'), K('com'), K('bags'), ['Clients actifs', int(act7), `sur ${int(D.users.filter(u => u.role === 'client').length)} inscrits`]]) +
    `<p><button class="btn s" data-more aria-expanded="${!!ui.more}">${ui.more ? 'Cacher les détails' : 'Voir les détails'}</button></p>` + (!ui.more ? '' : `<section><div class="row sb"><h2>${MET[ui.metric][0]}</h2><div class="row">${seg('Donnée', Object.entries(MET).map(([k, v]) => [k, v[0]]), ui.metric, 'met')}${seg('Regrouper par', [['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']], ui.gran, 'gran')}<button class="btn s" data-table>${ui.table ? 'Graphique' : 'Tableau'}</button></div></div><div id="cbox"></div></section>` +
    duo(facts('Aujourd\'hui', [['Offres en ligne', `${nb(off.length, 'offre', 'offres')}, ${nb(sum(off, o => o.qty), 'panier restant', 'paniers restants')}`], ['Réservés', `${nb(sum(now.filter(r => r.status !== 'cancelled'), r => r.qty), 'panier', 'paniers')}, ${eur(sum(now.filter(r => r.status !== 'cancelled'), amt))}`], ['Retirés', nb(sum(now.filter(r => r.status === 'done'), r => r.qty), 'panier', 'paniers')], ['Argent bloqué', eur(held)]]),
      facts('En ce moment', [['Commerces', `${D.shops.filter(s => (s.status || 'active') === 'active').length} actifs`], ['Boost', `${boosts}, soit ${eur(boosts * D.settings.boostPrice)} par mois`], ['Hopdurab Pro', `${pros.filter(p => p.paid).length} payants, ${pros.filter(p => !p.paid).length} en mois offert`], ['Remboursé', `${eur(sum(back, amt))}, ${nb(back.length, 'fois', 'fois')}`]])) +
    sec('Commerces qui vendent le plus', tl.length ? tl.map(([id, v]) => `<button class="bar" data-open="shop" data-id="${esc(id)}"><span>${esc(shopN(id))}</span><em>${eur(v)}</em><i style="width:${v / mx * 100}%"></i></button>`).join('') : '<p class="m">Aucune vente sur cette période.</p>')));
  if (ui.more) draw();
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
let virP = null; const virLoad = () => virP = virP || VDVIR.list().then(v => { virs = v; }).finally(() => { virP = null; if (!$('#app').hidden && ui.tab !== 'zones') paint(); });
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
  virAsk(); const ms = pMonths(); if (!ms.includes(ui.pm)) ui.pm = ms.find(mBox) || ms[0]; const p = payouts(ui.pm);
  const own = team() === 'owner', fin = mBox(ui.pm), okv = virs && !virs.bad, todo = okv && fin && own ? p.l.filter(x => !virOf(x.id, ui.pm) && !ours(x.id)).map(x => x.id) : [], done = p.l.map(x => virOf(x.id, ui.pm)).filter(Boolean), rest = p.net - done.reduce((t, v) => t + +v.net, 0);
  const cell = x => { const v = virOf(x.id, ui.pm); return v ? `<span class="row end"><span class="m">Versé le ${dfr(VDVIR.day(v.at))}</span><button class="btn s" data-papier="${esc(v.id)}">Facture</button>${v.sent ? '' : own ? `<button class="btn" data-pay="${esc(x.id)}">Envoyer la facture</button>` : ''}</span>` : !fin ? '<span class="m">Mois en cours</span>' : ours(x.id) ? '<span class="m">Ton commerce : à verser par une autre personne</span>' : own && okv ? `<button class="btn g" data-pay="${esc(x.id)}" ${ui.paying ? 'disabled' : ''}>Verser</button>` : '<span class="m">À verser</span>'; };
  const line = m => { const q = payouts(m), d = okv ? q.l.filter(x => !virOf(x.id, m)) : []; return !mBox(m) ? ['Mois en cours', eur(q.net), ''] : !q.l.length ? ['Aucune vente', '', ''] : !okv ? [nb(q.l.length, 'commerce', 'commerces'), eur(q.net), ''] : d.length ? [nb(d.length, 'commerce à payer', 'commerces à payer'), eur(d.reduce((t, x) => t + x.net, 0)), 'wait'] : [nb(q.l.length, 'commerce', 'commerces'), 'Versé', 'ok']; };
  frame(lhead('Argent, mois par mois') + ms.map(m => li(m, m === ui.pm, mName(m), ...line(m))).join(''),
    head(mName(ui.pm), fin ? 'Rien ne part tout seul : tu décides pour chaque commerce.' : `Mois en cours, à verser le ${payDay(ui.pm)}.`, `<button class="btn s" data-export="payouts" ${p.l.length ? '' : 'disabled'}>Exporter pour Excel</button>${todo.length > 1 && !ui.paying ? `<button class="btn g" data-payall>Verser à tous (${todo.length})</button>` : ''}`) +
    ((ui.payBad || []).length ? `<div class="card" role="alert"><b>Pas versé</b>${ui.payBad.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : '') + (virs && virs.bad ? '<p class="note" role="alert">Pour verser, colle d\'abord la mise à jour 6.2 dans Supabase.</p>' : '') +
    kp([['Ventes', eur(p.vol), `${nb(p.pays, 'paiement', 'paiements')}, ${nb(p.n, 'panier', 'paniers')}`], ['À verser', eur(rest), done.length ? `${done.length} sur ${p.l.length} déjà payés` : fin ? '' : `prévu le ${payDay(ui.pm)}`], ['Ta commission', eur(p.com), 'déjà enlevée des virements'], ['Il te reste, environ', eur(p.com - p.fee), `après ${eur(p.fee)} de frais Stripe estimés`]]) +
    sec(p.l.length ? nb(p.l.length, 'commerce', 'commerces') : 'Commerces', p.l.length ? `<div class="tw"><table class="fold"><thead><tr><th>Commerce</th><th>IBAN</th><th class="num">Paniers</th><th class="num">Ventes</th><th class="num">Commission</th><th class="num">À verser</th><th></th></tr></thead><tbody>${p.l.map(x => { const e = (D.shops.find(s => s.id === x.id) || {}).ibanEnd; return `<tr><td><button class="lk" data-open="shop" data-id="${esc(x.id)}">${esc(shopN(x.id))}</button></td><td data-l="IBAN">${e ? 'Fin ' + esc(e) : st(['Pas donné', 'bad'])}</td><td class="num" data-l="Paniers">${int(x.n)}</td><td class="num" data-l="Ventes">${eur(x.vol)}</td><td class="num" data-l="Commission">${eur(x.com)}</td><td class="num" data-l="À verser"><b>${eur(x.net)}</b></td><td class="num">${cell(x)}</td></tr>`; }).join('')}</tbody></table></div>` : none('Aucune vente ce mois-ci.')) +
    `<p class="m">Une fois versé, la facture part par e-mail et ne change plus.${virs && virs.live ? '' : ' Pendant la phase de test, aucun argent ne part et les factures sont des modèles.'} Si tu rembourses un client après le virement, retiens la somme toi-même sur le suivant.</p>`, ui.pm);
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
  const O = ui.dsp === 'open', iss = D.issues.filter(i => O ? i.status === 'open' : i.status !== 'open').sort((a, b) => O ? a.at - b.at : b.at - a.at), rev = O ? flagged() : D.reviews.filter(v => v.hidden);
  const all = [...iss.map(i => ['i:' + i.id, i]), ...rev.map(v => ['v:' + v.id, v])], cur = all.find(x => x[0] === ui.sel.disputes) || (mob() && !ui.det ? null : all[0]), ago = t => { const n = Math.floor((Date.now() - t) / 864e5); return n < 1 ? 'Aujourd\'hui' : n === 1 ? 'Hier' : n + ' jours'; };
  const L = lhead(O ? `${all.length} à traiter` : 'Déjà traités') + `<div class="chips"><button data-dsp="open" aria-pressed="${O}">À traiter</button><button data-dsp="done" aria-pressed="${!O}">Traités</button></div>` + (all.map(([k, x]) => k[0] === 'i' ? li(k, cur && cur[0] === k, `${userN(x.userId)}, ${eur(amt(by('res', x.resId) || {pay:{amount:0}}))}`, `${REASONS[x.reason] || x.reason}, ${shopN(x.shopId)}`, O ? x.say === true ? 'Commerce d\'accord' : x.say === false ? 'Pas d\'accord' : ago(x.at) : x.status === 'refunded' ? 'Remboursé' : 'Refusé', O ? 'bad' : x.status === 'refunded' ? 'ok' : 'bad') : li(k, cur && cur[0] === k, `Avis ${x.stars} sur 5`, `${O ? 'Signalé par ' : 'Masqué, '}${shopN(x.shopId)}`, ago(x.at), O ? 'wait' : '')).join('') || none(O ? 'Aucun problème en attente.' : 'Rien de traité pour l\'instant.'));
  if (!cur) return frame(L, none(O ? 'Tout est réglé.' : 'Rien à montrer.'));
  const [k, x] = cur, s = by('shops', x.shopId) || {}, mail = id => (by('users', id) || {}).email || '–', no = can('reviews') && !ours(x.shopId) ? '' : 'disabled';
  if (k[0] === 'v') return frame(L, head(`Avis ${x.stars} sur 5`, `${esc(x.name || 'Client')} sur ${esc(shopN(x.shopId))}, le ${at(x.at)}`, `${x.hidden ? '' : `<button class="btn r" data-rev="1" data-id="${esc(x.id)}" ${no}>Masquer l'avis</button>`}<button class="btn g" data-rev="0" data-id="${esc(x.id)}" ${no}>${x.hidden ? 'Afficher de nouveau' : 'Garder l\'avis'}</button>`) + oursNote(x.shopId) + `<p class="say">${x.text ? `« ${esc(x.text)} »` : 'Une note sans commentaire.'}</p>` + facts(esc(shopN(x.shopId)), [['Note', stats(x.shopId).n ? `${num(stats(x.shopId).avg).slice(0, -1)} sur 5, ${nb(stats(x.shopId).n, 'avis', 'avis')}` : 'Pas encore'], ['Fiche', `<button class="lk" data-open="shop" data-id="${esc(x.shopId)}">Ouvrir</button>`]]), k);
  const r = by('res', x.resId) || {pay:{amount:0}}, ph = x.photo && D.photos[x.photo], mine = D.issues.filter(i => i.userId === x.userId).length, sold = stats(x.shopId).items, bad = D.issues.filter(i => i.shopId === x.shopId).length;
  const a = amt(r), c = comOf(r), op = x.status === 'open';
  frame(L, head(REASONS[x.reason] || x.reason, `${esc(userN(x.userId))} chez ${esc(shopN(x.shopId))}, le ${at(x.at)}`, op ? `<button class="btn r" data-iss="0" data-id="${esc(x.id)}" ${no}>Refuser</button><button class="btn g" data-iss="1" data-id="${esc(x.id)}" ${no}>Rembourser ${eur(a)}</button>` : '') + oursNote(x.shopId) +
    `<div class="cas">${ph ? `<img src="${esc(ph)}" alt="Photo envoyée par le client" data-zoom="${esc(x.photo)}" tabindex="0">` : ''}<p class="say">${x.text ? `« ${esc(x.text)} »` : 'Pas de commentaire.'}</p></div>` +
    facts('Avis du commerce', x.say === undefined || x.say === null ? [['Réponse', st(['Pas encore répondu', 'wait'])], op && ['', 'Tu peux décider sans attendre.']] : [['Réponse', st(x.say ? ['D\'accord pour rembourser', 'ok'] : ['Pas d\'accord', 'bad'])], ['Par', esc(x.sayBy || shopN(x.shopId)) + (x.sayAt ? ', le ' + at(x.sayAt) : '')], x.sayText && ['Explication', `« ${esc(x.sayText)} »`]]) +
    (op ? `<section><h2><label for="ansT">Ta réponse à ${esc(userN(x.userId))}</label></h2><textarea id="ansT" data-ans="${esc(x.id)}" maxlength="500" placeholder="Facultatif">${esc(ui.drafts[x.id] || '')}</textarea></section>` : facts('Décision', [['Réponse', st(x.status === 'refunded' ? ['Remboursé', 'ok'] : ['Refusé', 'bad'])], ['Le', at(x.closedAt)], x.answer && ['Message', esc(x.answer)]])) +
    duo(facts('Client', [['Prénom', x.userId ? `<button class="lk" data-open="user" data-id="${esc(x.userId)}">${esc(userN(x.userId))}</button>` : 'Compte supprimé'], ['Réservations', int(ust(x.userId).n)], ['Demandes', nb(mine, 'en tout', 'en tout')], ['Déjà remboursé', eur(ust(x.userId).back)]]),
      facts('Commerce', [['Nom', `<button class="lk" data-open="shop" data-id="${esc(x.shopId)}">${esc(shopN(x.shopId))}</button>`], ['Problèmes', `${bad} sur ${nb(sold, 'panier', 'paniers')}`], ['Note', stats(x.shopId).n ? num(stats(x.shopId).avg).slice(0, -1) + ' sur 5' : '–'], ['E-mail', esc(mail(s.owner))]])) +
    duo(facts('Commande', [['Code', r.code ? `<button class="lk" data-open="res" data-id="${esc(r.id)}">${esc(r.code)}</button>` : '–'], ['Produit', esc(r.title || '–')], ['Montant', eur(a)]]), op ? facts('Si tu rembourses', [['Client', `Reçoit ${eur(a)}`], ['Commerce', `${eur(a - c)} en moins`], ['Toi', `${eur(c)} de commission en moins`]]) : ''), k);
}

/* ---------- Quartiers à couvrir ---------- */
const FAR = 1500, ZN = read('voisidrop.zones') || {}; let Z = null, zAt = 0, zm = null, zBusy = false;
const ZEX = {'48.86,2.35':'Le Marais, Paris', '48.85,2.34':'Quartier latin, Paris', '48.88,2.34':'Pigalle, Paris', '48.89,2.36':'La Chapelle, Paris', '48.84,2.38':'Bercy, Paris', '48.87,2.39':'Belleville, Paris', '48.83,2.33':'Denfert-Rochereau, Paris', '48.85,2.30':'École militaire, Paris', '48.82,2.36':'Maison Blanche, Paris'};
const zKey = z => z.lat.toFixed(2) + ',' + z.lng.toFixed(2);
async function zLoad() {
  if (!NET.on) { Z = src === 'ex' ? [[48.86, 2.35, 64], [48.85, 2.34, 41], [48.88, 2.34, 57], [48.89, 2.36, 38], [48.84, 2.38, 33], [48.87, 2.39, 26], [48.83, 2.33, 19], [48.85, 2.30, 12], [48.82, 2.36, 7]].map(([lat, lng, n]) => ({lat, lng, n})) : []; return; }
  zAt = Date.now(); try { Z = await NET.call('vd_demand'); } catch (e) { Z = {err:e.code === 'net' ? 'Pas de connexion.' : 'Cette carte a besoin de la mise à jour 3.2 de la base.'}; }
}
const zRows = () => Z.map(z => { const l = D.shops.filter(s => (s.status || 'active') === 'active' && s.lat != null).map(s => [meters([z.lat, z.lng], [s.lat, s.lng]), s.name]).sort((a, b) => a[0] - b[0])[0]; return {...z, d:l ? l[0] : Infinity, near:l ? l[1] : ''}; }).sort((a, b) => (b.d > FAR) - (a.d > FAR) || b.n - a.n);
const kmA = d => d === Infinity ? 'Aucun' : d < 1000 ? Math.round(d / 10) * 10 + ' m' : num(d / 1000).slice(0, -1) + ' km';
function zones() {
  if (Z && Date.now() - zAt > 300000 && NET.on) { zAt = Date.now(); zLoad().then(() => { if (ui.tab === 'zones') zones(); }); }
  if (!Z) { frame(lhead('Où démarcher') + none('Chargement…'), none('Chargement…')); return void zLoad().then(() => { if (ui.tab === 'zones') zones(); }); }
  if (Z.err) { frame(lhead('Où démarcher'), none(esc(Z.err))); Z = null; return; }
  const l = zRows(), miss = l.filter(z => z.d > FAR), nm = z => ZN[zKey(z)] || src === 'ex' && ZEX[zKey(z)] || (z.near && z.d < 5000 ? 'Autour de ' + z.near : 'Quartier sans nom'), cur = l.find(z => zKey(z) === ui.sel.zones) || l[0];
  const fresh = frame(lhead('Où démarcher') + (l.slice(0, 30).map(z => li(zKey(z), cur === z, nm(z), z.d > FAR ? 'Aucun commerce proche' : `${z.near}, à ${kmA(z.d)}`, nb(z.n, 'recherche', 'recherches'), z.d > FAR ? 'bad' : 'ok')).join('') || none('Personne n\'a encore cherché d\'offres.')),
    head(miss.length ? `${nb(miss.length, 'quartier cherche', 'quartiers cherchent')} des paniers` : 'Aucun quartier à démarcher', 'Recherches des 60 derniers jours, à environ 1 km près. On ne sait pas qui a cherché.') + `<div id="zmap"></div><p class="m"><b class="bad">Rouge</b> : recherché, sans commerce à moins de 1,5 km. <b class="ok">Vert</b> : déjà servi. Points roses : tes commerces.</p>` + '<div id="zf"></div>', 'carte');
  if (fresh && zm) { zm.remove(); zm = null; } if (!zm) zMap(l);
  if (cur) put($('#zf'), facts(esc(nm(cur)), [['Recherches', int(cur.n)], ['Plus proche', cur.near ? `${esc(cur.near)}, à ${kmA(cur.d)}` : 'Aucun commerce'], ['À faire', cur.d > FAR ? 'Trouver un premier commerce ici' : 'Rien, ce quartier est servi']]));
  if (zm && $('#zmap').offsetWidth) { zm.invalidateSize(); if (ui.sel.zones && cur && zm._sel !== ui.sel.zones) { zm._sel = ui.sel.zones; zm.setView([cur.lat, cur.lng], 13); } }
  zNames([...miss.slice(0, 12), ...l.filter(z => z.d <= FAR).slice(0, 6)]);
}
async function zMap(l) {
  const b = $('#zmap'); try { await leaflet(); } catch (e) { b.innerHTML = '<p class="empty">La carte a besoin d\'une connexion internet.</p>'; return; } if (!b.isConnected || zm) return;
  const L = window.L, mx = Math.max(1, ...l.map(z => z.n)), pts = []; zm = L.map(b, {scrollWheelZoom:false}).setView([46.6, 2.4], 5); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(zm);
  l.forEach(z => { const c = z.d > FAR ? '#c9281f' : '#1b7a34'; pts.push([z.lat, z.lng]); L.circleMarker([z.lat, z.lng], {radius:9 + 21 * Math.sqrt(z.n / mx), color:c, weight:2, fillColor:c, fillOpacity:.28}).addTo(zm).bindTooltip(`${int(z.n)} recherche${z.n > 1 ? 's' : ''}, commerce le plus proche : ${kmA(z.d)}`); });
  D.shops.filter(s => (s.status || 'active') === 'active' && s.lat != null).forEach(s => { if (!l.length) pts.push([s.lat, s.lng]); L.circleMarker([s.lat, s.lng], {radius:6, color:'#163c31', weight:2, fillColor:'#e56736', fillOpacity:1}).addTo(zm).bindTooltip(esc(s.name)); });
  if (pts.length) zm.fitBounds(pts, {padding:[40, 40], maxZoom:14});
}
/* Noms des quartiers : un à la fois, puis gardés */
async function zNames(l) {
  if (zBusy) return; zBusy = true;
  for (const z of l) { const k = zKey(z); if (ZN[k] || ui.tab !== 'zones') continue;
    try { const a = (await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&accept-language=fr&lat=${z.lat}&lon=${z.lng}`)).json()).address || {}, t = a.city || a.town || a.village || a.municipality || '', q = a.suburb || a.city_district || a.neighbourhood || a.quarter || ''; if (!t && !q) continue; ZN[k] = [q, t].filter((x, i, y) => x && y.indexOf(x) === i).join(', '); localStorage.setItem('voisidrop.zones', JSON.stringify(ZN)); if (ui.tab === 'zones') zones(); } catch (e) { break; }
    await new Promise(r => setTimeout(r, 1100)); }
  zBusy = false;
}

/* ---------- Réglages, notifications, équipe, sécurité ---------- */
async function backup(b) {
  b.disabled = true;
  try { const j = await NET.call('vd_backup'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(j)], {type:'application/json'})); a.download = `hopdurab-sauvegarde-${day()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Sauvegarde téléchargée.'); await NET.sync(true); settings(); }
  catch (e) { toast(e.message); b.disabled = false; }
}
const logHtml = l => l.length ? `<div class="rows lg">${l.map(x => `<div><span><b>${esc(x.what)}</b><small>${at(x.at)}, ${esc(x.who)}</small></span></div>`).join('')}</div>` : '<p class="m">Rien pour l\'instant.</p>';
const logList = () => { const q = ui.logq.toLowerCase(); return D.log.filter(l => !q || (l.what + ' ' + l.who).toLowerCase().includes(q)); };
/* Chaque réglage a sa page */
const SETS = {
  prix:['Prix et commission', s => `${num(s.commission * 100).replace(/,?0+$/, '')} %, Boost, Pro`, () => ''],
  message:['Envoyer une notification', () => 'Sur le téléphone des clients ou des commerces', () => ''],
  equipe:['Équipe', () => 'Qui peut ouvrir cette page', () => nb(D.users.filter(u => u.role === 'admin').length, 'personne', 'personnes')],
  securite:['Sécurité', () => 'Mot de passe et appareils', () => ''],
  sauvegarde:['Sauvegardes', () => 'Une copie chaque nuit', s => !NET.on ? '' : saveOld(s) ? 'À télécharger' : 'À jour'],
  historique:['Historique', () => 'Tout ce qui a été fait', () => ''],
  entreprise:['Entreprise', () => 'Ce qui est écrit sur les factures', () => SOC().siren ? 'Rempli' : 'À remplir']
};
const SOC = () => (window.VD_CONFIG || {}).societe || {};
/* Combien de personnes ont accepté les notifications : la base le compte (mise à jour 6.6) */
let reach = null; async function reachLoad() { if (!NET.on) { const c = D.users.filter(u => u.role === 'client' && u.status !== 'suspended').length, m = D.users.filter(u => u.role === 'merchant').length; reach = {client:Math.round(c * .6), merchant:Math.round(m * .8), ready:true}; } else try { reach = await NET.call('vd_reach'); } catch (e) { reach = {bad:true}; } if (ui.tab === 'settings' && ui.set === 'message') msgLook(); }
let devs = null; async function devsLoad() { try { devs = await NET.devs(); } catch (e) { devs = []; } if (ui.tab === 'settings' && ui.set === 'securite') settings(); }
const uaName = NET.uaName;
const nOf = r => D.users.filter(u => u.role !== 'admin' && u.status !== 'suspended' && (r === 'all' || u.role === r)).length;
function msgLook() {
  const t = $('#msgT'), p = $('#msgP'), b = $('#msgB'); if (!t || !p) return; const to = ui.to, v = t.value.trim(), n = nOf(to), k = reach && !reach.bad ? to === 'all' ? reach.client + reach.merchant : reach[to] : null, w = {client:['client', 'clients'], merchant:['commerçant', 'commerçants'], all:['personne', 'personnes']}[to];
  p.textContent = 'Hopdurab : ' + (v || 'Ton message apparaîtra ici.'); $('#msgN').textContent = `${v.length} sur 500`; b.textContent = `Envoyer à ${nb(n, ...w)}`; b.disabled = !can('message') || !n;
  $('#msgR').innerHTML = k === null ? reach ? 'Pour savoir combien de téléphones vont sonner, colle la mise à jour 6.6 dans Supabase.' : 'Je compte les téléphones…' : `<b>${nb(k, 'personne va', 'personnes vont')} recevoir la notification.</b> Les autres ne l'ont pas acceptée : elles liront le message dans l'app.`;
}
const roleOpt = v => Object.entries(TEAM).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t[0]}</option>`).join('');
const SETV = {
  prix(s) { const a = can('settings') ? '' : 'disabled', f = (id, l, v, u) => `<label for="${id}">${l}<span><input id="${id}" type="text" inputmode="decimal" maxlength="7" value="${String(v).replace('.', ',')}" ${a}><em>${u}</em></span></label>`; return head('Prix et commission', 'Un changement vaut pour les prochaines ventes, pas les anciennes.') + `<form class="f" id="setF">${f('sc', 'Commission', +(s.commission * 100).toFixed(2), '% de chaque vente')}${f('sb', 'Prix du Boost', s.boostPrice, '€ par mois')}${f('sp', 'Hopdurab Pro', s.proPrice ?? 14.99, '€ par mois')}${f('sm', 'Boost au maximum', s.maxBoost, 'commerces à la fois')}<div class="w"><button class="btn g" ${a}>Enregistrer</button></div></form>` + sec('Derniers changements', logHtml(D.log.filter(l => l.ref === 'settings').slice(0, 8))); },
  message() { return head('Envoyer une notification', 'Elle sonne sur les téléphones, même si l\'app est fermée.') + `<form id="msgF" class="msg"><div class="in"><h2 id="toL">À qui ?</h2><div class="chips" role="group" aria-labelledby="toL">${[['client', 'Tous les clients'], ['merchant', 'Tous les commerçants'], ['all', 'Tout le monde']].map(([k, l]) => `<button type="button" data-to="${k}" aria-pressed="${ui.to === k}">${l}</button>`).join('')}</div><h2><label for="msgT">Ton message</label></h2><textarea id="msgT" maxlength="500" placeholder="Exemple : aujourd\'hui, 23 paniers t'attendent à Cuers." ${can('message') ? '' : 'disabled'}></textarea><p class="m" id="msgN"></p></div><div class="ph" aria-label="Aperçu"><div class="nt"><img src="icons/icon-192.png" alt=""><div><b>Hopdurab</b><p id="msgP"></p></div></div></div><p class="note" id="msgR" role="status"></p><div><button class="btn g" id="msgB">Envoyer</button></div></form>` + sec('Déjà envoyées', logHtml(D.log.filter(l => l.ref === 'message').slice(0, 10))) + '<p class="m">Une seule personne ? Ouvre sa fiche dans Clients, puis « Écrire ». Les personnes qui ont choisi des heures calmes ne sont pas dérangées à ce moment-là : elles trouvent le message dans l\'app.</p>'; },
  equipe() { const no = can('team') ? '' : 'disabled', T0 = D.users.filter(u => u.role === 'admin'); return head('Équipe', 'Les personnes qui peuvent ouvrir cette administration.') + `<div class="rows">${T0.map(u => `<div><span><b>${esc(u.name)}</b><small>${esc(u.email)}</small></span>${u.id === D.session ? `<span class="m">${TEAM[u.team || 'owner'][0]}, toi</span>` : `<span class="row end"><select data-team="${esc(u.email)}" aria-label="Rôle de ${esc(u.name)}" ${no}>${roleOpt(u.team || 'owner')}</select><button class="btn r" data-teamoff="${esc(u.email)}" ${no}>Retirer</button></span>`}</div>`).join('')}</div>` + sec('Ajouter quelqu\'un', `<form class="f" id="teamF"><label for="tm">E-mail de son compte Hopdurab<input id="tm" type="email" autocomplete="off" required ${no}></label><label for="tr">Rôle<select id="tr" ${no}>${roleOpt('support')}</select></label><div class="w"><button class="btn g" ${no}>Ajouter à l'équipe</button></div></form>`) + facts('Qui peut faire quoi', Object.values(TEAM)); },
  securite() { return head('Sécurité', 'Ton compte et tes appareils.', '<a class="btn s" href="site/#/parametres/securite">Changer mon mot de passe</a>') + facts('Protection', [['Mot de passe', NET.on ? st(['Redemandé après deux heures', 'ok']) : 'Pas en démo'], ['Anti-robot', st((window.VD_CONFIG || {}).robot ? ['Actif dans l\'app', 'ok'] : ['Pas activé', 'wait'])]]) + sec('Appareils connectés à ton compte', devs === null ? '<p class="m">Chargement…</p>' : devs.length ? `<div class="rows">${devs.map(d => `<div><span><b>${esc(uaName(d.ua || ''))}</b><small>${d.here ? 'Cet appareil' : d.seen ? 'Vu le ' + at(d.seen) : ''}</small></span>${d.here ? '<button class="btn s" data-out>Se déconnecter</button>' : d.id ? `<button class="btn r" data-dev="${esc(d.id)}">Déconnecter</button>` : ''}</div>`).join('')}</div>${devs.length > 2 || devs.length > 1 && !devs[1].id ? '<p><button class="btn r" data-others>Déconnecter tous les autres</button></p>' : ''}` : '<p class="m">La liste n\'est pas disponible.</p>'); },
  sauvegarde(s) { const j = s.savedAt ? Math.floor((Date.now() - s.savedAt) / 864e5) : null; return head('Sauvegardes', 'La base garde une copie de chaque nuit, pendant 7 jours.', can('team') && NET.on && s.saves !== undefined ? '<button class="btn g" data-backup>Télécharger la sauvegarde</button>' : '') + (!NET.on ? none('Dans la démo, il n\'y a rien à sauvegarder.') : s.saves === undefined ? none('Il faut d\'abord mettre la base à jour en version 5.0.') : kp([['Copies gardées', int(s.saves)], ['Ton dernier fichier', j === null ? 'Jamais' : j ? `Il y a ${nb(j, 'jour', 'jours')}` : 'Aujourd\'hui']]) + '<p class="note">Télécharge le fichier une fois par semaine et garde-le pour toi : il contient les noms et les e-mails.</p>'); },
  historique() { return head('Historique', 'Qui a fait quoi, et quand.', '<button class="btn s" data-export="log">Exporter pour Excel</button>') + `<input type="search" id="lq" placeholder="Chercher un nom, une action" aria-label="Chercher dans l'historique" value="${esc(ui.logq)}"><div id="lbox">${logHtml(logList().slice(0, 100))}</div>`; },
  entreprise() { const c = SOC(), v = x => x ? esc(x) : st(['À remplir', 'wait']); return head('Entreprise', 'Ces informations sont écrites sur les factures.') + facts('', [['Nom', v(c.nom)], ['SIREN', v(c.siren)], ['Adresse', v(c.adresse)], ['E-mail', v(c.mail)], ['Factures', virs && virs.live ? st(['Réelles', 'ok']) : st(['Modèles, numéros TEST', 'wait'])]]) + '<p class="note">Elles se remplissent une seule fois, dans le fichier config.js, quand l\'entreprise est créée. En attendant, chaque facture porte la mention « Modèle ».</p>'; }
};
const saveOld = s => !s.savedAt || Date.now() - s.savedAt >= 7 * 864e5;
function settings() {
  const s = D.settings; virAsk(); if (!SETS[ui.set]) ui.set = 'prix'; if (ui.set === 'securite' && !devs) devsLoad(); if (ui.set === 'message' && !reach) reachLoad();
  const keep = $('#msgT') ? $('#msgT').value : ''; const fresh = frame(lhead('Réglages') + Object.entries(SETS).map(([k, [a, b, c]]) => { const r = c(s); return li(k, ui.set === k, a, b(s), r, /À /.test(r) && r !== 'À jour' ? 'wait' : r === 'À jour' || r === 'Rempli' ? 'ok' : ''); }).join(''), SETV[ui.set](s), ui.set);
  if (ui.set === 'message') { if (fresh && keep) $('#msgT').value = keep; msgLook(); }
}

/* ---------- Fiches ---------- */
let dm = null, pin = null, pos = null;
const hist = (ids, names) => D.log.filter(l => ids.includes(l.ref) || (!l.ref && names.some(n => n && l.what.includes(n)))).slice(0, 30);
const mini = (l, who) => l.length ? `<div class="rows">${l.map(r => `<button data-open="res" data-id="${esc(r.id)}"><span><b>${esc(r.code)}, ${eur(amt(r))}</b><small>${esc(who ? who(r) : r.title)}, ${dfr(r.date)}</small></span>${st(BST[r.status])}</button>`).join('')}</div>` : '<p class="m">Aucune commande.</p>';
const DR = {
  shop(s) {
    const t = stats(s.id), o = by('users', s.owner) || {}, S0 = s.status || 'active', no = can('shops') && !ours(s.id) ? '' : 'disabled', has = s.lat !== null && s.lat !== undefined, h = s.hours || Array(7).fill(null), bad = openIssues().filter(i => i.shopId === s.id).length;
    pos = has ? [s.lat, s.lng] : null; virAsk();
    const mine = D.res.filter(r => r.shopId === s.id), com = mine.reduce((x, r) => x + (paid(r) ? comOf(r) : 0), 0), ms = [...new Set(mine.filter(paid).map(r => r.date.slice(0, 7)))].sort().reverse().slice(0, 6), due = ms.filter(mBox).filter(m => virs && !virs.bad && !virOf(s.id, m)).reduce((x, m) => x + (payouts(m).l.find(y => y.id === s.id) || {net:0}).net, 0);
    const vir = m => { const p = payouts(m).l.find(y => y.id === s.id) || {vol:0, com:0, net:0}, v = virOf(s.id, m); return `<button data-gopay="${m}"><span><b>${mName(m)}</b><small>Ventes ${eur(p.vol)}, commission ${eur(p.com)}</small></span>${v ? st([`${eur(v.net)} versés`, 'ok']) : mBox(m) ? st([`${eur(p.net)} à verser`, 'wait']) : st(['Mois en cours', ''])}</button>`; };
    return head(s.name, `${CATS[s.cat] || ''}, ${st(SST[S0])}`, `${S0 === 'pending' || S0 === 'fix' ? `<button class="btn g" data-shop="active" ${no}>Valider</button>${S0 === 'pending' ? `<button class="btn s" data-shop="fix" ${no}>Demander une correction</button>` : ''}<button class="btn r" data-shop="refused" ${no}>Refuser</button>` : ''}${o.id ? `<button class="btn s" data-write="${esc(o.id)}" ${can('message') ? '' : 'disabled'}>Écrire</button>` : ''}${S0 === 'active' ? `<button class="btn s" data-boost="${s.boost ? 0 : 1}" ${no}>${s.boost ? 'Arrêter le Boost' : 'Activer le Boost'}</button><button class="btn r" data-shop="suspended" ${no}>Suspendre</button>` : S0 === 'pending' || S0 === 'fix' ? '' : `<button class="btn g" data-shop="active" ${no}>Réactiver</button>`}`) +
      oursNote(s.id) + (S0 === 'fix' && s.why ? `<p class="note"><b>Correction demandée :</b> ${esc(s.why)}</p>` : '') +
      kp([['Ventes en tout', eur(t.vol), nb(t.items, 'panier', 'paniers')], ['Ta commission', eur(com)], ['À lui verser', eur(due)], ['Problèmes ouverts', int(bad)]]) +
      duo(facts('Contact', [['Responsable', esc(o.name || '–')], ['E-mail', o.email ? `<a href="mailto:${esc(o.email)}">${esc(o.email)}</a>` : '–'], ['Adresse', esc(s.addr || '–')], ['Inscrit le', s.created ? dfr(key(new Date(s.created))) : '–'], ['Note', t.n ? `${num(t.avg).slice(0, -1)} sur 5, ${nb(t.n, 'avis', 'avis')}` : 'Pas encore d\'avis']]),
        facts('Papiers et paiement', [['SIRET', esc(s.siret || '–')], ['IBAN', s.ibanEnd ? 'Se termine par ' + esc(s.ibanEnd) : st(['Pas encore donné', 'wait'])], ['Formule', o.pro && o.pro.until > Date.now() ? 'Hopdurab Pro' : 'Gratuite'], ['Boost', s.boost ? 'Actif' : 'Non']])) +
      `<div class="fa" id="reg">${regHtml(s)}</div>` + (ms.length ? sec('Virements et factures', `<div class="rows">${ms.map(vir).join('')}</div>`) : '') + sec('Dernières réservations', mini(mine.sort((a, b) => b.created - a.created).slice(0, 6), r => userN(r.userId) + ', ' + r.title)) +
      `<details class="ed" ${S0 === 'pending' && !has ? 'open' : ''}><summary>Modifier la fiche, l'adresse et les horaires</summary><form class="f" id="shopF"><label for="xn">Nom<input id="xn" maxlength="50" value="${esc(s.name)}" required ${no}></label><label for="xc">Catégorie<select id="xc" ${no}>${Object.entries(CATS).map(([k, l]) => `<option value="${k}" ${k === s.cat ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="w" for="xa">Adresse<input id="xa" maxlength="120" value="${esc(s.addr)}" required ${no}></label><label class="w" for="xo">Consigne de retrait<input id="xo" maxlength="200" value="${esc(s.note || '')}" ${no}></label>
        <div class="w"><div class="row sb"><span class="m">${has ? 'Position sur la carte' : 'Pas encore placé sur la carte : obligatoire pour valider.'}</span><button class="btn s" type="button" data-geo ${no}>Trouver l'adresse</button></div><div id="dmap"></div></div>
        <div class="w hrs">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" data-hd="${d}" ${h[d] ? 'checked' : ''} ${no}>${DAYL[d]}</label><input type="time" data-ha="${d}" aria-label="${DAYL[d]}, ouverture" value="${esc((h[d] || ['09:00'])[0])}" ${no}><input type="time" data-hb="${d}" aria-label="${DAYL[d]}, fermeture" value="${esc((h[d] || [0, '19:00'])[1])}" ${no}>`).join('')}</div>
        <div class="w"><button class="btn g" ${no}>Enregistrer la fiche</button><p class="err" id="shopErr"></p></div></form></details>` + sec('Historique', logHtml(hist([s.id], [s.name])));
  },
  user(u) {
    const x = ust(u.id), off = u.status === 'suspended', no = can('users') && !oursU(u) ? '' : 'disabled', L = D.res.filter(r => r.userId === u.id).sort((a, b) => b.created - a.created), own = D.shops.filter(s => s.owner === u.id), lost = L.filter(r => r.status === 'noshow').length;
    return head(u.name, `${ROLE[u.role]}, ${st(off ? SST.suspended : SST.active)}`, `<button class="btn s" data-write="${esc(u.id)}" ${can('message') ? '' : 'disabled'}>Écrire</button><button class="btn ${off ? 'g' : 'r'}" data-user="${off ? 'active' : 'suspended'}" ${no}>${off ? 'Réactiver' : 'Suspendre'}</button>`) +
      kp([['Réservations', int(x.n)], ['Dépensé', eur(x.sum)], ['Remboursé', eur(x.back)], ['Paniers oubliés', int(lost)]]) +
      duo(facts('Compte', [['E-mail', u.email ? `<a href="mailto:${esc(u.email)}">${esc(u.email)}</a>` : '–'], ['Quartier', esc(u.quarter || '–')], ['Inscrit le', u.created ? dfr(key(new Date(u.created))) : '–'], u.seen && ['Dernière visite', at(u.seen)]]), facts('Suivi', [['Charte acceptée', '<span id="accord">–</span>'], ['Problèmes', int(D.issues.filter(i => i.userId === u.id).length)], own.length && ['Ses commerces', own.map(s => `<button class="lk" data-open="shop" data-id="${esc(s.id)}">${esc(s.name)}</button>`).join(', ')]])) +
      sec('Dernières réservations', mini(L.slice(0, 20), r => shopN(r.shopId) + ', ' + r.title)) + sec('Historique', logHtml(hist([u.id], [u.email])));
  },
  offer(o) {
    const rs = D.res.filter(r => r.offerId === o.id), ph = o.photo && D.photos[o.photo], sold = Math.max(0, (o.qty0 || 0) - o.qty), pc = o.old > 0 ? Math.round((1 - o.price / o.old) * 100) : 0;
    return head(o.title, `${esc(shopN(o.shopId))}, à retirer le ${dfr(o.date)} de ${esc(o.from)} à ${esc(o.to)}`, `<button class="btn s" data-open="shop" data-id="${esc(o.shopId)}">Voir le commerce</button><button class="btn r" data-offdel ${can('shops') && !ours(o.shopId) ? '' : 'disabled'}>Retirer l'offre</button>`) + oursNote(o.shopId) +
      kp([['Prix', eur(o.price), `au lieu de ${eur(o.old)}`], ['Au départ', nb(o.qty0, 'panier', 'paniers')], ['Vendus', int(sold)], ['Restants', int(o.qty)]]) + (ph ? `<img class="ph0" src="${esc(ph)}" alt="Photo de l'offre">` : '') +
      duo(facts('Ce qui est écrit', [['Contenu', esc(o.desc || 'Rien de précisé')], ['Allergènes', esc((o.allerg || []).join(', ') || 'Aucun déclaré')], ['Publiée', at(o.created)]]), facts('Contrôles', [['À consommer', VDFRAIS.html(o, 'fr-FR', day())], ['Remise', st(pc >= 30 ? [`${pc} % moins cher`, 'ok'] : [`${pc} % moins cher`, 'wait'])], ['Allergènes', st((o.allerg || []).length ? ['Déclarés', 'ok'] : ['Aucun déclaré', 'wait'])]])) + sec('Commandes de cette offre', mini(rs, r => userN(r.userId)));
  },
  res(r) {
    const p = r.pay || {}, pend = r.status === 'pending', ok = pend || p.status === 'captured', i = D.issues.find(x => x.resId === r.id), c = comOf(r);
    const steps = [[r.created, 'Réservée, ' + eur(amt(r)) + (p.status === 'counter' ? ' à payer au comptoir' : ' bloqués')], [r.coming, 'Client en route'], [r.doneAt, 'Panier remis au client'], [i && i.at, 'Problème signalé : ' + (i ? REASONS[i.reason] : '')], [p.refundedAt, 'Remboursée']].filter(x => x[0]).sort((a, b) => a[0] - b[0]);
    const who = {me:'le client', shop:'le commerce', admin:'Hopdurab'}[r.cancelledBy];
    return head(`Réservation ${r.code}`, `${esc(userN(r.userId))}, ${r.qty} × ${esc(r.title)}`, `${r.userId ? `<button class="btn s" data-write="${esc(r.userId)}" ${can('message') ? '' : 'disabled'}>Écrire au client</button>` : ''}<button class="btn r" data-refund ${can('refund') && ok && !ours(r.shopId) ? '' : 'disabled'}>${pend ? 'Annuler et débloquer' : 'Rembourser'}</button>`) + oursNote(r.shopId) +
      kp([['Montant', eur(amt(r)), PST[p.status] ? PST[p.status] + ', simulé' : ''], ['Ta commission', paid(r) ? eur(c) : '–'], ['Pour le commerce', paid(r) ? eur(amt(r) - c) : '–'], ['État', st(BST[r.status]), who ? `par ${who}` : '']]) +
      sec('Ce qui s\'est passé', `<ol class="tl">${steps.map(([t, l]) => `<li><b>${esc(l)}</b><small>${at(t)}</small></li>`).join('')}</ol>`) +
      duo(facts('Client', [['Prénom', r.userId ? `<button class="lk" data-open="user" data-id="${esc(r.userId)}">${esc(userN(r.userId))}</button>` : 'Compte supprimé'], ['Réservations', int(ust(r.userId).n)]]), facts('Commerce', [['Nom', `<button class="lk" data-open="shop" data-id="${esc(r.shopId)}">${esc(shopN(r.shopId))}</button>`], ['Retrait', `${dfr(r.date)}, ${esc(r.from || '')} à ${esc(r.to || '')}`]])) + (i ? `<p class="note">Un problème a été signalé. <button class="lk" data-godis="i:${esc(i.id)}">Ouvrir le problème</button></p>` : '') + sec('Historique', logHtml(hist([r.id], [r.code])));
  }
};
/* Comparaison avec le registre officiel : une aide, la décision reste à l'équipe */
const REG = {}, wordsOf = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !/^(les|des|rue|avenue|place|boulevard|sarl|sas|eurl)$/.test(w));
const meters = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
function regHtml(s) {
  const r = REG[s.siret], T0 = '<h2>Registre officiel des entreprises</h2>'; if (!s.siret) return T0 + '<p class="m" style="margin:0">Pas de SIRET sur cette fiche.</p>';
  if (r === undefined || r === 0) return T0 + '<p class="m" style="margin:0">Vérification du SIRET…</p>'; if (r === null) return T0 + st(['SIRET introuvable', 'bad']) + '<p class="m" style="margin:8px 0 0">Demande une preuve au commerçant, par exemple son Kbis.</p>'; if (r.err) return T0 + `<p class="m" style="margin:0">${esc(r.err)}</p>`;
  const common = (a, b) => { const x = new Set(wordsOf(b)); return wordsOf(a).some(w => x.has(w)); }, n = common(s.name, r.name + ' ' + r.firm), d = r.pos && s.lat != null ? meters(r.pos, [s.lat, s.lng]) : null, a = d !== null ? d < 300 : common(s.addr, r.addr);
  const line = (l, ok, y, z, v) => `<dt>${l}</dt><dd>${st(ok ? [y, 'ok'] : [z, 'bad'])} <span class="m">${esc(v)}</span></dd>`;
  return T0 + `<dl>${line('Activité', r.open, 'En activité', 'Fermé', '')}${line('Nom', n, 'Correspond', 'Différent', r.name + (r.firm && r.firm !== r.name ? ' (' + r.firm + ')' : ''))}${line('Adresse', a, 'Correspond', 'Différente', r.addr + (d !== null && d >= 300 ? `, à ${d > 999 ? num(d / 1000).slice(0, -1) + ' km' : Math.round(d) + ' m'} du repère` : ''))}</dl>${NET.on || src !== 'ex' ? '' : '<p class="m" style="margin:8px 0 0">Exemple : ces réponses sont inventées.</p>'}`;
}
async function regLook(s) {
  if (!s.siret || REG[s.siret] !== undefined) return; REG[s.siret] = 0;
  if (!NET.on && src === 'ex') REG[s.siret] = {name:s.name, firm:s.name.toUpperCase(), addr:s.status === 'pending' ? '140 Rue de Vaugirard 75015 Paris' : s.addr, pos:s.status === 'pending' ? [48.8443, 2.3166] : [s.lat, s.lng], open:true};
  else try { REG[s.siret] = await VDSIRET(s.siret); } catch (e) { const k = s.siret; REG[k] = {err:e.message}; setTimeout(() => { if (REG[k] && REG[k].err) delete REG[k]; }, 20000); }
  if (ui.open && ui.open[0] === 'shop' && ui.open[1] === s.id) { if ($('#reg')) $('#reg').innerHTML = regHtml(s); }
}
/* Ouvrir une fiche depuis une autre page : on garde le chemin du retour */
function openD(kind, id) { if (!by(LIST[kind], id)) { toast('Cette fiche n\'existe plus.'); return; } nav(TABOF[kind], id, [ui.tab, ui.tab === 'settings' ? ui.set : ui.tab === 'payouts' ? ui.pm : ui.sel[ui.tab]]); }
/* La preuve d'acceptation des conditions, gardée par la base */
const accs = {}; async function accordLook(id) { const put0 = () => { const e = $('#accord'); if (e && ui.open && ui.open[1] === id && accs[id]) e.textContent = accs[id]; }; put0(); if (accs[id] || !NET.on) return; try { const p = await NET.call('vd_accord', {who:id}); accs[id] = p ? `${at(Date.parse(p.at))}, version du ${dfr(p.version)}` : 'Compte créé avant la charte'; } catch (e) { accs[id] = ''; } put0(); }
function closeD() { ui.open = null; if (dm) { dm.remove(); dm = null; } }
let leaf; const leaflet = () => leaf = leaf || new Promise((ok, ko) => { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; c.integrity = 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H'; c.crossOrigin = 'anonymous'; document.head.append(c); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'; s.integrity = 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH'; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { leaf = null; ko(); }; document.head.append(s); });
async function mapD() {
  try { await leaflet(); } catch (e) { const b = $('#dmap'); if (b) b.innerHTML = '<p class="empty">La carte a besoin d\'une connexion internet.</p>'; return; }
  if (!$('#dmap') || dm) return; const L = window.L, c = pos || [48.8566, 2.3522]; dm = L.map('dmap', {scrollWheelZoom:false}).setView(c, pos ? 16 : 11);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(dm); pin = null; const put = p => { pos = p; if (pin) pin.setLatLng(p); else { pin = L.circleMarker(p, {radius:10, color:'#163c31', weight:3, fillColor:'#e56736', fillOpacity:1}).addTo(dm); } };
  if (pos) put(pos); if (can('shops') && !$('#xn').disabled) dm.on('click', e => put([e.latlng.lat, e.latlng.lng])); dm.put = p => { put(p); dm.setView(p, 17); };
}

/* ---------- Assistance ---------- (aide.js, la même discussion que chez le client) */
const waits = t => t.status !== 'done' && (!!t.ask || !(t.msgs.at(-1) || {}).team), HQ = ['Je regarde avec le commerce.', 'C\'est remboursé.', 'Tu peux m\'envoyer une photo ?'];
const HST = {todo:['À répondre', waits], wait:['En attente', t => t.status !== 'done' && !waits(t)], done:['Terminées', t => t.status === 'done']};
const hDay = t => { const n = Math.floor((new Date(day() + 'T00:00') - new Date(key(new Date(t)) + 'T00:00')) / 864e5); return n < 1 ? 'Aujourd\'hui' : n === 1 ? 'Hier' : new Date(t).toLocaleDateString('fr-FR', {day:'numeric', month:'long'}); }, hHour = t => new Date(t).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});
const teamT = () => (D.tickets || []).filter(t => t.userId !== D.session), tName = t => t.title || AIDE.SUBJ[t.subj][0];
if (window.AIDE) AIDE.start({me:meU, ready:() => true, at:() => ui.sel.help || '', url:() => '#help', go:() => {}, list:() => D.tickets || [], photo:id => (D.photos || {})[id], bookings:() => [], booking:id => { const x = by('res', id); return x && {id, title:x.title, sub:`${shopN(x.shopId)}, ${dfr(x.date)}`}; }, merchant:() => false, time:t => hDay(t) + ', ' + hHour(t), day:hDay, hour:hHour, toast, login:() => {},
  act:async o => { if (NET.on) return NET.act(o); load(); local(o); store(); if (o.o === 'help_seen') paint(); }, refresh:() => { const dp = $('#dp'); if (dp) dp._h = null; paint(); },
  zoom:s => { const g = $('#dlg'); g.innerHTML = `<img src="${esc(s)}" alt="Photo jointe"><form method="dialog" style="margin-top:12px;text-align:right"><button class="btn s">Fermer</button></form>`; g.showModal(); },
  shrink:f => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { const k = Math.min(1, 900 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .72)); }; i.onerror = no; i.src = u; })});
function help() {
  if (!can('help')) return frame(lhead('Assistance'), none('Ton rôle ne permet pas de lire les demandes.'));
  const F = ui.hf || 'todo', all = teamT().filter(HST[F][1]).sort((a, b) => F === 'todo' ? a.upd - b.upd : b.upd - a.upd), t = teamT().find(x => x.id === ui.sel.help) || (mob() && !ui.det ? null : all[0]), n = k => teamT().filter(HST[k][1]).length;
  const L = lhead('Assistance') + `<div class="chips">${Object.entries(HST).map(([k, [l]]) => `<button data-hf="${k}" aria-pressed="${F === k}">${l}${k === 'todo' && n(k) ? ` (${n(k)})` : ''}</button>`).join('')}</div>` + (all.map(x => li(x.id, t && t.id === x.id, userN(x.userId), `${tName(x)}, ${hDay(x.upd) === 'Aujourd\'hui' ? hHour(x.upd) : hDay(x.upd).toLowerCase()}`, x.ask ? 'À clôturer' : waits(x) && x.msgs.some(m => !m.team && m.at > (x.tseen || 0)) ? 'Nouveau' : '', 'wait')).join('') || none({todo:'Tout le monde a sa réponse.', wait:'Personne n\'attend.', done:'Rien de terminé pour l\'instant.'}[F]));
  if (!t) return frame(L, none('Aucune demande à lire.'));
  if (!ui.sel.help) ui.sel.help = t.id; const r = t.resId && by('res', t.resId), u = by('users', t.userId) || {}, done = t.status === 'done';
  const sd = `<aside class="hs">${r ? facts('La réservation', [['Code', `<button class="lk" data-open="res" data-id="${esc(r.id)}">${esc(r.code)}</button>`], ['Commerce', esc(shopN(r.shopId))], ['Montant', eur(amt(r))], ['État', st(BST[r.status])], ['Paiement', PST[(r.pay || {}).status] || '–']], can('refund') && !ours(r.shopId) && /captured|authorized/.test((r.pay || {}).status) ? `<p style="margin:14px 0 0"><button class="btn s" data-hrefund="${esc(r.id)}">Rembourser ${eur(amt(r))}</button></p>` : '') : ''}${facts(u.role === 'merchant' ? 'Le commerçant' : 'Le client', [['Prénom', `<button class="lk" data-open="user" data-id="${esc(t.userId)}">${esc(userN(t.userId))}</button>`], ['E-mail', esc(u.email || '–')], ['Réservations', int(ust(t.userId).n)], ['Demandes', int(teamT().filter(x => x.userId === t.userId).length)], ['Problèmes', int(D.issues.filter(i => i.userId === t.userId).length)]])}</aside>`;
  frame(L, head(esc(userN(t.userId)), `${AIDE.SUBJ[t.subj][0]}${t.title ? ` : ${esc(t.title)}` : ''}`, `<button class="btn ${t.ask ? '' : 's'}" data-hzdone="${esc(t.id)}" data-on="${done ? 0 : 1}">${done ? 'Rouvrir' : 'Clôturer'}</button>`) + `<div class="hh"><section class="hzpanel team">${AIDE.panel(t, true, 'Ta réponse', done ? '' : AIDE.quick(HQ))}</section>${sd}</div>`, t.id);
  if (!mob() || ui.det) { AIDE.live(true); AIDE.after(true); }
}

/* ---------- Écran ---------- */
const NAVN = () => ({shops:D.shops.filter(s => s.status === 'pending').length, disputes:openIssues().length + flagged().length, help:can('help') ? teamT().filter(waits).length : 0});
const BOT = ['dash', 'shops', 'res', 'payouts'];
function plus() { const n = NAVN(); frame(lhead('Plus') + Object.entries(TABS).filter(([k]) => !BOT.includes(k) && k !== 'plus').map(([k, [l]]) => li('go:' + k + ':', false, l, {users:nb(D.users.filter(u => u.role === 'client').length, 'inscrit', 'inscrits'), offers:nb(D.offers.filter(o => o.date === day() && !o.hist).length, 'offre aujourd\'hui', 'offres aujourd\'hui'), disputes:'Remboursements et avis', help:'Les messages des clients', zones:'Où démarcher', settings:'Prix, notifications, équipe'}[k], n[k] ? n[k] + ' à traiter' : '', 'bad')).join('') + `<div class="out">${outs()}</div>`, ''); }
const outs = () => `<a href="site/">Ouvrir le site</a><a href="index.html?app">Ouvrir l'app</a>${NET.on ? '<button data-out>Se déconnecter</button>' : ''}`;
const VIEW = {dash, help, payouts:payoutView, zones, disputes, settings, plus, shops:() => tableView('shops'), users:() => tableView('users'), offers:() => tableView('offers'), res:() => tableView('res')};
function paint() {
  caches(); const n = NAVN(); if (ui.tab === 'plus' && !mob()) ui.tab = 'dash'; if (!KIND[ui.tab]) ui.open = null;
  const y = $('#side').scrollTop, b = ([k, [l, i]]) => `<button data-tab="${k}" ${ui.tab === k ? 'aria-current="page"' : ''}>${i}<span>${l}</span>${n[k] ? `<i class="n" aria-label="${n[k]} à traiter">${n[k]}</i>` : ''}</button>`, T0 = Object.entries(TABS);
  if (put($('#side'), `<div class="brand"><img src="img/logo-clair.webp" alt="Hopdurab" width="1000" height="372"></div>${T0.filter(([k]) => k !== 'plus').map(b).join('')}<div class="sp"></div>${outs()}<div id="who">${NET.on ? `${esc(meU().name)}, ${esc((TEAM[team()] || [''])[0]).toLowerCase()}` : 'Mode démo'}<span class="live"></span></div>`)) $('#side').scrollTop = y;
  const m = BOT.includes(ui.tab) ? ui.tab : 'plus', rest = (n.disputes || 0) + (n.help || 0); put($('#bot'), [...BOT, 'plus'].map(k => `<button data-tab="${k}" ${m === k ? 'aria-current="page"' : ''}>${TABS[k][1]}<span>${TABS[k][0]}</span>${k === 'plus' ? rest ? `<i class="n" aria-label="${rest} à traiter">${rest}</i>` : '' : n[k] ? `<i class="n" aria-label="${n[k]} à traiter">${n[k]}</i>` : ''}</button>`).join(''));
  document.title = `${TABS[ui.tab][0]}, Hopdurab Admin`; live();
  put($('#demo'), NET.on ? '' : `<div class="demo"><span>${src === 'ex' ? '<b>Données d\'exemple.</b> Tout est inventé pour te montrer l\'admin.' : '<b>Données de l\'app dans ce navigateur.</b> Ce que tu changes ici change aussi dans l\'app.'}</span><button class="btn s" data-src="${src === 'ex' ? 'app' : 'ex'}">${src === 'ex' ? 'Voir les données de l\'app' : 'Voir les exemples'}</button>${NET.demo ? '<button class="btn s" data-real>Quitter la démo</button>' : ''}</div>`);
  VIEW[ui.tab]();
}
function live() { const off = NET.on && NET.state().offline; $$('.live').forEach(l => { l.textContent = !NET.on ? 'Rien n\'est envoyé' : off ? 'Hors connexion' : 'En direct'; l.style.setProperty('--c', !NET.on ? '#ffc07a' : off ? '#ff9a90' : '#86d8a0'); }); }
/* L'adresse dit où on est : la touche retour du téléphone revient à la liste */
const spot = () => '#' + ui.tab + (ui.det || ui.tab === 'settings' && ui.set !== 'prix' ? '/' + encodeURIComponent(ui.tab === 'settings' ? ui.set : ui.tab === 'payouts' ? ui.pm : ui.sel[ui.tab] || '') : '');
function read0() { let [t, s = ''] = location.hash.slice(1).split('/'); if (t === 'security') { t = 'settings'; s = 'equipe'; } try { s = decodeURIComponent(s); } catch (e) { s = ''; } if (!TABS[t]) t = 'dash'; ui.tab = t; ui.det = !!s; if (s) pickS(t, s); }
function pickS(t, s) { if (t === 'settings') ui.set = s; else if (t === 'payouts') { ui.pm = s; ui.payBad = []; } else { if (t === 'disputes') ui.dsp = D.issues.some(i => 'i:' + i.id === s && i.status !== 'open') ? 'done' : ui.dsp; ui.sel[t] = s; } }
function nav(t, s, from = null) {
  if (ui.dirty && !confirm0()) return; ui.tab = t; ui.from = from; ui.det = !!s; ui.dirty = null; if (s) pickS(t, s); if (t === 'payouts' && NET.on && virs) virLoad();
  if (location.hash !== spot()) history.pushState(null, '', spot()); paint(); scrollTo(0, 0); if (s && mob()) { const d = $('#dp'); if (d) d.focus({preventScroll:true}); }
}
const confirm0 = () => { toast('Ce que tu avais commencé à écrire n\'a pas été gardé.'); return true; };
const go = t => nav(t);
addEventListener('popstate', () => { ui.from = null; ui.dirty = null; read0(); if (!$('#app').hidden) { paint(); scrollTo(0, 0); } });
let wasM = mob(); addEventListener('resize', () => { if (wasM !== mob()) { wasM = mob(); if (!$('#app').hidden) paint(); } });

document.addEventListener('click', async e => {
  const b = e.target.closest('button,[data-zoom]'); if (!b) return; const d = b.dataset, [, id] = ui.open || [], x = ui.open && by(LIST[ui.open[0]], id);
  if ('see' in d) { const i = $('#lpw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Cacher' : 'Voir'; b.setAttribute('aria-pressed', on); return i.focus(); }
  if (d.tab) { if (d.tab === 'settings') ui.set = 'prix'; return go(d.tab); }
  if (d.sel) { if (!d.sel.startsWith('go:')) return nav(ui.tab, d.sel); const [, t, ...s] = d.sel.split(':'); if (t === 'disputes') ui.dsp = 'open'; if (t === 'shops' && !s.join(':')) { tst('shops').f.status = 'pending'; ui.sel.shops = null; } return nav(t, s.join(':') || null); }
  if ('bk' in d) return ui.from ? nav(...ui.from) : go(ui.tab);
  if ('more' in d) { ui.more = !ui.more; return dash(); }
  if (d.gopay) return nav('payouts', d.gopay, ['shops', id]);
  if (d.godis) return nav('disputes', d.godis, ['res', id]);
  if (d.chip !== undefined) { const s = tst(ui.tab); s.f[T[ui.tab].filters[0][0]] = d.chip; s.page = 0; ui.sel[ui.tab] = null; return tableView(ui.tab); }
  if (d.to) { ui.to = d.to; return settings(); }
  if (d.dev) { const v = devs.find(q => q.id === d.dev), w = await ask(`Déconnecter ${uaName(v.ua)} ?`, 'Cet appareil devra se reconnecter avec le mot de passe. Les autres restent ouverts.', {ok:'Déconnecter'}); if (w !== null) try { await NET.outDev(d.dev); devs = null; toast('Appareil déconnecté.'); settings(); } catch (z) { toast(z.message); } return; }
  if ('others' in d) { const w = await ask('Déconnecter les autres appareils ?', 'Ils devront se reconnecter avec le mot de passe. Celui-ci reste ouvert.', {ok:'Déconnecter'}); if (w !== null) try { await NET.outOthers(); devs = null; toast('Les autres appareils sont déconnectés.'); settings(); } catch (z) { toast(z.message); } return; }
  if (d.open) return openD(d.open, d.id);
  if (d.zoom) { const g = $('#dlg'); g.innerHTML = `<img src="${esc(D.photos[d.zoom])}" alt="Photo envoyée par le client"><form method="dialog" style="margin-top:12px;text-align:right"><button class="btn s">Fermer</button></form>`; return g.showModal(); }
  if (d.per) { ui.per = +d.per; ui.gran = ui.per > 90 ? 'month' : ui.per > 30 ? 'week' : 'day'; return dash(); }
  if (d.met) { ui.metric = d.met; return dash(); } if (d.gran) { ui.gran = d.gran; return dash(); } if ('table' in d) { ui.table = !ui.table; return dash(); }
  if (d.hf) { ui.hf = d.hf; ui.sel.help = null; ui.det = false; return help(); }
  if (d.hrefund) { const q = by('res', d.hrefund), p = q.status === 'pending', w = await ask(p ? 'Annuler cette réservation ?' : 'Rembourser ce client ?', `${eur(amt(q))} pour la réservation ${q.code}. Le paiement est simulé. Cette action ne s'annule pas.`, {ok:p ? 'Annuler la réservation' : 'Rembourser'}); if (w !== null) act({o:p ? 'adm_void' : 'adm_refund', id:q.id}, 'C\'est fait, le client est prévenu.'); return; }
  if (d.dsp) { ui.dsp = d.dsp; ui.sel.disputes = null; ui.det = false; return disputes(); }
  if (d.page) { tst(ui.tab).page += +d.page; tableView(ui.tab); $('#lp').scrollTop = 0; return scrollTo(0, 0); }
  if ('backup' in d) return backup(b);
  if (d.papier) { b.disabled = true; const v = virs.l.find(x => x.id === d.papier); return (NET.on ? VDVIR.get(v.id) : VDPAPIER(VDVIR.doc(v))).catch(e => toast(e.message)).finally(() => { b.disabled = false; }); }
  if (d.pay) return pay([d.pay]);
  if ('payall' in d) return pay(payouts(ui.pm).l.filter(x => !virOf(x.id, ui.pm)).map(x => x.id));
  if (d.export === 'payouts') return exportCsv('virements-' + ui.pm, ['Commerce', 'Fin de l\'IBAN', 'Paniers', 'Ventes (€)', 'Commission (€)', 'À verser (€)', 'Date du virement'], payouts(ui.pm).l.map(x => [shopN(x.id), (D.shops.find(s => s.id === x.id) || {}).ibanEnd || '', x.n, num(x.vol), num(x.com), num(x.net), payDay(ui.pm)]));
  if (d.export === 'log') return exportCsv('journal', ['Quand', 'Qui', 'Action'], logList().map(l => [at(l.at), l.who, l.what]));
  if (d.export) { const c = T[d.export]; return exportCsv({shops:'commerces', users:'comptes', offers:'offres', res:'reservations'}[d.export], c.cols.map(h => h[0]), list(d.export).map(r => c.cols.map(([h, v]) => { const y = v(r); return /^(Inscrit|Réservé) le$/.test(h) ? at(y) : typeof y === 'number' ? String(y).replace('.', ',') : y; }))); }
  if (d.src) { src = d.src; if (src === 'app' && !read('localdrop.v1')) { src = 'ex'; return toast('Ouvre d\'abord l\'app dans ce navigateur : elle créera ses données.'); } localStorage.setItem('voisidrop.admin.src', JSON.stringify(src)); Z = null; virs = null; reach = null; ui.sel = {}; ui.from = null; closeD(); load(); $('#view').innerHTML = ''; return paint(); }
  if ('real' in d) return NET.mode('real');
  if ('out' in d) { await NET.signOut(); D = blank(); closeD(); return login(); }
  if (d.shop) {
    const [t, m, ok] = {active:['Valider ce commerce ?', 'Il devient visible par les clients.', /pending|fix/.test(x.status) ? 'Valider' : 'Réactiver'], refused:['Refuser ce commerce ?', 'Le commerçant est prévenu.', 'Refuser'], fix:['Demander une correction ?', 'Le commerçant est prévenu. Il corrige sa fiche et la renvoie, sans tout recommencer.', 'Envoyer la demande'], suspended:['Suspendre ce commerce ?', 'Ses offres sont cachées tout de suite. Les réservations déjà faites restent valables.', 'Suspendre']}[d.shop];
    const w = await ask(t, m, {ok, field:d.shop === 'active' ? '' : d.shop === 'fix' ? 'Ce qu\'il faut corriger, envoyé au commerçant' : 'Raison envoyée au commerçant', danger:!/active|fix/.test(d.shop), need:d.shop === 'fix'}); if (w !== null) act({o:'adm_shop', id, status:d.shop, why:w}, 'C\'est fait, le commerçant est prévenu.'); return;
  }
  if (d.boost) return act({o:'adm_boost', id, on:d.boost === '1'}, d.boost === '1' ? 'Boost activé.' : 'Boost arrêté.');
  if (d.user) { const w = await ask(d.user === 'suspended' ? 'Suspendre ce compte ?' : 'Réactiver ce compte ?', d.user === 'suspended' ? `${x.name} ne pourra plus utiliser Hopdurab.` : `${x.name} pourra de nouveau se connecter.`, {danger:d.user === 'suspended'}); if (w !== null) act({o:'adm_user', id, status:d.user}, 'Compte mis à jour.'); return; }
  if ('refund' in d) { const p = x.status === 'pending', w = await ask(p ? 'Annuler cette réservation ?' : 'Rembourser ce client ?', `${eur(amt(x))} pour la réservation ${x.code}. Le paiement est simulé. Cette action ne s'annule pas.`, {ok:p ? 'Annuler la réservation' : 'Rembourser'}); if (w !== null) act({o:p ? 'adm_void' : 'adm_refund', id}, 'C\'est fait, le client est prévenu.'); return; }
  if ('offdel' in d) { const w = await ask('Retirer cette offre ?', 'Les clients ne la verront plus. Les réservations déjà faites restent valables.', {ok:'Retirer'}); if (w !== null && await act({o:'adm_offer_del', id}, 'Offre retirée.')) go('offers'); return; }
  if (d.write) { const w = await ask(`Écrire à ${userN(d.write)}`, 'Une notification sonne sur son téléphone si elle est acceptée. Le message reste aussi dans l\'app.', {ok:'Envoyer', field:'Message', danger:false}); if (w) act({o:'adm_message', to:d.write, text:w}, 'Message envoyé.'); return; }
  if (d.iss) { const ok = d.iss === '1', ans = ui.drafts[d.id] || '', w = await ask(ok ? 'Rembourser ce client ?' : 'Refuser cette demande ?', 'Le client reçoit la décision' + (ans.trim() ? ' et ta réponse.' : '.'), {ok:ok ? 'Rembourser' : 'Refuser', danger:!ok}); if (w !== null) act({o:'adm_issue', id:d.id, ok, answer:ans}, 'Décision envoyée au client.'); return; }
  if (d.rev) return act({o:'adm_review', id:d.id, hidden:d.rev === '1'}, d.rev === '1' ? 'Avis masqué.' : 'Avis visible.');
  if (d.teamoff) { const w = await ask('Retirer cette personne de l\'équipe ?', 'Son compte redevient un compte client.', {ok:'Retirer'}); if (w !== null) act({o:'adm_team', email:d.teamoff, team:'none'}, 'Équipe mise à jour.'); return; }
  if ('geo' in d) {
    const a = $('#xa').value.trim(); if (!a) return; $('#shopErr').textContent = '';
    try { const r = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(a))).json(); if (!r.length) { $('#shopErr').textContent = 'Adresse introuvable : ajoute la ville, ou clique sur la carte.'; return; } await leaflet(); dm.put([+r[0].lat, +r[0].lon]); toast('Position trouvée. Vérifie-la puis enregistre.'); } catch (z) { $('#shopErr').textContent = 'Recherche impossible : clique sur la carte.'; }
  }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('img[data-zoom]')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('input', e => {
  const t = e.target, f = t.closest('#shopF,#setF,#teamF'); if (f) ui.dirty = $('#dp').dataset.k;
  if (t.id === 'tq') { const s = tst(ui.tab); s.q = t.value; s.page = 0; ui.sel[ui.tab] = null; tableView(ui.tab); }
  if (t.id === 'lq') { ui.logq = t.value; $('#lbox').innerHTML = logHtml(logList().slice(0, 100)); }
  if (t.dataset.ans) ui.drafts[t.dataset.ans] = t.value; if (t.id === 'msgT') msgLook();
});
document.addEventListener('toggle', e => { const t = e.target; if (t.matches('.flt')) ui.flt = t.open; if (t.matches('.ed') && t.open) { if (dm) { dm.remove(); dm = null; } mapD(); } }, true);
document.addEventListener('change', async e => {
  const d = e.target.dataset; if (d.f) { const s = tst(ui.tab); s.f[d.f] = e.target.value; s.page = 0; ui.sel[ui.tab] = null; tableView(ui.tab); const q = $(`[data-f="${d.f}"]`); if (q) q.focus(); }
  if ('tri' in d) { const s = tst(ui.tab); s.sort = e.target.value.split(',').map(Number); s.page = 0; ui.sel[ui.tab] = null; tableView(ui.tab); const q = $('[data-tri]'); if (q) q.focus(); }
  if (d.team) { const v = e.target.value, w = await ask('Changer ce rôle ?', `${TEAM[v][0]} : ${TEAM[v][1].toLowerCase()}.`, {danger:false}); if (w === null || !await act({o:'adm_team', email:d.team, team:v}, 'Rôle mis à jour.')) { $('#view').innerHTML = ''; paint(); } }
});
document.addEventListener('submit', async e => {
  const f = e.target; if (f.method === 'dialog') return; e.preventDefault();
  if (f.id === 'setF') { const v0 = i => { const x = $(i).value.trim().replace(',', '.'); return x === '' ? NaN : +x; }, c = v0('#sc'), b = v0('#sb'), m = v0('#sm'), pp = v0('#sp'); if (!(pp >= 0 && pp <= 200)) return toast('Le prix du Pro doit être entre 0 et 200 €.'); if (!(c >= 0 && c <= 50 && b >= 0 && b <= 100 && m >= 0 && m <= 20)) return toast('Valeurs possibles : commission 0 à 50 %, Boost 0 à 100 €, 0 à 20 places.'); const w = await ask('Enregistrer ces réglages ?', `Commission ${num(c)} %, Boost ${eur(b)} par mois, ${m} places, Pro ${eur(pp)} par mois. Ils s'appliquent tout de suite.`, {ok:'Enregistrer', danger:false}); if (w !== null) { document.activeElement.blur(); ui.dirty = null; act({o:'adm_settings', p:{commission:c / 100, boostPrice:b, maxBoost:Math.round(m), proPrice:pp}}, 'Réglages enregistrés.'); } }
  if (f.id === 'msgF') { const t = $('#msgT').value.trim(), n = nOf(ui.to); if (!t) { $('#msgT').focus(); return toast('Écris ton message.'); } const w = await ask(`Envoyer à ${nb(n, ...{client:['client', 'clients'], merchant:['commerçant', 'commerçants'], all:['personne', 'personnes']}[ui.to])} ?`, 'La notification part tout de suite. On ne peut pas la reprendre.', {ok:'Envoyer', danger:false}); if (w !== null && await act({o:'adm_message', to:ui.to, text:t}, 'Notification envoyée.')) { $('#msgT').value = ''; msgLook(); } }
  if (f.id === 'teamF') { const m = $('#tm').value, r = $('#tr').value, w = await ask('Ajouter à l\'équipe ?', `${m} deviendra « ${TEAM[r][0]} ».`, {ok:'Ajouter', danger:false}); if (w !== null) { document.activeElement.blur(); ui.dirty = null; if (await act({o:'adm_team', email:m, team:r}, 'Équipe mise à jour.')) { $('#view').innerHTML = ''; paint(); } } }
  if (f.id === 'shopF') {
    const h = DAYL.map((_, i) => $(`[data-hd="${i}"]`).checked ? [$(`[data-ha="${i}"]`).value, $(`[data-hb="${i}"]`).value] : null), bad = h.findIndex(q => q && !(q[0] && q[1] && q[0] < q[1])); if (bad >= 0) { $('#shopErr').textContent = `${DAYL[bad]} : la fermeture doit être après l'ouverture.`; return; }
    document.activeElement.blur(); ui.dirty = null; act({o:'adm_shop_edit', id:ui.open[1], p:{name:$('#xn').value.trim(), cat:$('#xc').value, addr:$('#xa').value.trim(), note:$('#xo').value.trim(), hours:h, ...(pos ? {lat:pos[0], lng:pos[1]} : {})}}, 'Fiche enregistrée.');
  }
  if (f.id === 'loginF') {
    const b = f.querySelector('.btn'); b.disabled = true; $('#lErr').textContent = '';
    try { const m = $('#lm').value.trim().toLowerCase(); if (NET.user && meU().email === m) await NET.relog($('#lpw').value); else await NET.signIn(m, $('#lpw').value); await NET.sync(true); gate(); if (b.isConnected) b.disabled = false; } catch (z) { const q = $('#lErr'); if (q) q.textContent = z.message; b.disabled = false; }
  }
});

/* ---------- Entrée ---------- */
function login(note, mail) {
  $('#app').hidden = true; $('#login').hidden = false;
  $('#login').innerHTML = `<img src="img/logo-clair.webp" alt="Hopdurab" width="1000" height="372"><h1>Administration</h1><form class="card" id="loginF"><label class="m" for="lm">E-mail</label><input id="lm" type="email" autocomplete="username" required value="${esc(mail || '')}"><label class="m" for="lpw">Mot de passe</label><div class="pw"><input id="lpw" type="password" autocomplete="current-password" required><button type="button" data-see aria-pressed="false">Voir</button></div><button class="btn">Se connecter</button><p class="err" id="lErr" role="alert">${esc(note || '')}</p></form><p class="m" style="text-align:center"><a href="site/" style="color:inherit">Retour à l'app</a></p>`;
}
function gate() {
  if (!NET.user || !meU().id) return;
  if (meU().role !== 'admin') return login('Ce compte n\'a pas accès à l\'administration.');
  if (D.sure === false) { const e = meU().email; if ($('#app').hidden && $('#lpw')) return; closeD(); return login('Redonne ton mot de passe pour entrer dans l\'administration.', e); }
  if ($('#app').hidden) { $('#login').hidden = true; $('#login').innerHTML = ''; $('#app').hidden = false; } paint();
}
read0();
if (NET.on) {
  if (!NET.user) login(); else { $('#login').hidden = false; $('#login').innerHTML = '<p class="m" style="text-align:center">Chargement…</p>'; }
  NET.start({state:() => D, applied:gate, refused:l => toast(l[0].msg), status:live, out:m => { D = blank(); closeD(); login(m); }});
} else {
  load(); $('#app').hidden = false; paint();
  addEventListener('storage', e => { if (e.key === (src === 'app' ? 'localdrop.v1' : DK) && e.newValue) { load(); paint(); } });
}
}
if (GLISSE.EMB) GLISSE.start();
