/* Démo du site : commerces, clients et ventes inventés, gardés dans ce navigateur.
   demoAct fait ici ce que la base fait en vrai, pour les actions dont le site a besoin. */
const DEMO_KEY = 'voisidrop.site.demo';
function demoData() {
  let x = 20261219; const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648, pick = a => a[Math.floor(rnd() * a.length)];
  const now = Date.now(), p2 = n => String(n).padStart(2, '0'), dt = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; }, day = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const cur = new Date().getHours() * 60 + new Date().getMinutes(), hm = m => { m = Math.max(0, Math.min(1439, Math.round(m / 5) * 5)); return p2(Math.floor(m / 60)) + ':' + p2(m % 60); };
  const D = {shops:[], offers:[], res:[], reviews:[], issues:[], scheds:[], users:[], photos:{}, log:[], settings:{commission:.15, boostPrice:4.99, maxBoost:3}, session:null};
  [['s1', 'Boulangerie du Marché', 'boul', '12 place du Marché', 48.8571, 2.3561], ['s2', 'Pizza Nonna', 'pizza', '4 rue des Lilas', 48.8592, 2.3489], ['s3', 'Le Panier Frais', 'fruit', '27 avenue Jean-Jaurès', 48.8541, 2.3472],
    ['s4', 'Chez Sam Traiteur', 'trait', '8 rue de la Gare', 48.8524, 2.3588], ['s5', 'Douceurs & Co', 'patis', '3 rue Victor-Hugo', 48.8609, 2.3577], ['s6', 'Fournil des Lilas', 'boul', '31 rue des Lilas', 48.8618, 2.3421]].forEach(([id, name, cat, addr, lat, lng], i) => D.shops.push({id, name, cat, addr, lat, lng, fixed:true, win:60, note:id === 's1' ? 'Entrée par la place, sonne si le rideau est à moitié baissé.' : '', vac:null, close1:null,
    hours:[0, 1, 2, 3, 4, 5, 6].map(d => d ? ['07:30', '20:00'] : i % 2 ? null : ['08:00', '13:00']), boost:i === 1, boostUntil:null, status:'active', created:now - (90 - i) * 864e5, owner:id === 's1' ? 'd-pro' : 'd-x', siret:'12345678900012', ibanEnd:'0012'}));
  const F = ['Lucas', 'Inès', 'Noé', 'Sarah', 'Hugo', 'Léa', 'Yanis', 'Manon', 'Chloé', 'Tom'];
  D.users.push({id:'d-cli', role:'client', name:'Camille', code:'CAMK7P2', goal:4, email:'camille@exemple.test', quarter:'Centre-ville', status:'active', favs:['s1', 's5'], inbox:[], created:now - 80 * 864e5, shopIds:[]},
    {id:'d-pro', role:'merchant', name:'Karim', g:{fiche:true}, email:'karim@exemple.test', quarter:'', status:'active', favs:[], inbox:[], created:now - 90 * 864e5, shopIds:['s1']}, ...F.map((name, i) => ({id:'d-' + i, role:'client', name, email:'', favs:[], inbox:[], created:now})));
  const O = [['s1', 'boul', '6 croissants au beurre', 'Cuits ce matin, parfaits réchauffés 3 minutes au four.', 7.2, 3.5, 4, ['vege'], ['gluten', 'lait', 'oeuf'], '1623334044303-241021148842'], ['s1', 'boul', '2 baguettes tradition', 'De la dernière fournée.', 2.6, 1.2, 6, ['vegan'], ['gluten'], '1554475659-9fd915c8f156'],
    ['s2', 'pizza', 'Pizza margherita entière', 'Pâte maison, à réchauffer.', 11, 5, 3, ['vege'], ['gluten', 'lait'], '1598023696416-0193a0bcd302'], ['s3', 'fruit', 'Panier fruits et légumes 3 kg', 'Un peu abîmés mais délicieux : pommes, tomates, courgettes.', 9, 3.9, 5, ['vegan', 'sg'], [], '1635774855717-0aec182f92cc'],
    ['s4', 'trait', '2 parts de lasagnes', 'Faites maison aujourd\'hui.', 12, 5.5, 2, [], ['gluten', 'lait', 'oeuf', 'celeri'], '1574894709920-11b28e7367e3'], ['s5', 'patis', 'Box 4 pâtisseries', 'Éclairs et tartelettes, selon ce qu\'il reste.', 14, 6, 3, ['vege'], ['gluten', 'lait', 'oeuf', 'coque'], '1711513335836-d6a138f7a340'],
    ['s4', 'trait', 'Salade composée', 'Quinoa, feta, crudités.', 6.5, 2.9, 1, ['vege', 'sg'], ['lait'], '1505576633757-0ac1084af824']];
  O.forEach(([shopId, cat, title, desc, old, price, qty, tags, allerg, img], i) => D.offers.push({id:'do' + i, shopId, cat, title, desc, old, price, qty, qty0:qty + i % 3, tags, allerg, photo:null, img, date:day(dt(0)), from:hm(Math.min(cur + [-20, 15, 40, -10, 60, 25, 5][i], 1370)), to:hm(Math.min(cur + 150 + i * 10, 1439)), created:now - i * 7e5}));
  const code = () => Array.from({length:4}, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(rnd() * 32)]).join('');
  const R = (o, u, n, st, qty = 1) => { const cr = dt(-n); if (n) cr.setHours(16, Math.floor(rnd() * 59)); const t = n ? cr.getTime() : now - 36e5; D.res.push({id:'dr' + D.res.length, userId:u, shopId:o.shopId, offerId:o.id, title:o.title, price:o.price, old:o.old, qty, code:code(), date:day(cr), from:o.from, to:o.to, status:st, created:t, doneAt:st === 'done' ? t + 54e5 : null, com:.15,
    pay:{status:{pending:'authorized', done:'captured', cancelled:'released', noshow:'captured'}[st], method:'card', amount:o.price * qty, at:t}}); return D.res.at(-1); };
  for (let n = 59; n > 0; n--) {
    if (!dt(-n).getDay()) continue;
    O.slice(0, 2).forEach((o, i) => { const q = 3 + Math.floor(rnd() * 4), of = {id:`h${n}-${i}`, shopId:'s1', cat:'boul', title:o[2], desc:'', old:o[4], price:o[5], qty:q, qty0:q, tags:[], allerg:o[8], photo:null, date:day(dt(-n)), from:'18:30', to:'19:30', created:dt(-n).getTime()}; D.offers.push(of);
      while (of.qty && rnd() < .55 + (60 - n) / 250) { of.qty--; R(of, 'd-' + Math.floor(rnd() * 10), n, rnd() < .06 ? 'noshow' : 'done'); } });
    if (n % 6 === 2) { const o = pick(D.offers.slice(0, 7)); const r = R({...o, from:'18:30', to:'19:30'}, 'd-cli', n, 'done'); r.rated = n > 3; }
  }
  R(D.offers[0], 'd-cli', 0, 'pending'); R(D.offers[0], 'd-3', 0, 'pending'); R(D.offers[1], 'd-5', 0, 'pending', 2); R(D.offers[1], 'd-1', 0, 'done');
  [[5, 'Très bon et généreux.', 's1', 2], [4, 'Parfait pour le petit-déjeuner.', 's1', 6], [5, 'Accueil sympa, je reviendrai.', 's5', 4], [3, 'Un peu sec mais bon prix.', 's1', 11], [5, 'La pizza était encore tiède !', 's2', 3]].forEach(([stars, text, shopId, n], i) => D.reviews.push({id:'dv' + i, shopId, resId:'x' + i, stars, tags:[], text, name:F[i], reply:i === 1 ? 'Merci, à très vite !' : null, at:now - n * 864e5}));
  { const y = dt(dt(-1).getDay() ? -1 : -2); D.offers.push({id:'h1-x', shopId:'s1', cat:'boul', title:'4 pains au chocolat', desc:'', old:6, price:2.8, qty:0, qty0:4, tags:['vege'], allerg:['gluten', 'lait', 'oeuf'], photo:null, date:day(y), from:'18:30', to:'19:30', created:y.getTime()}); }
  { const r = D.res.at(-1); D.issues.push({id:'di1', resId:r.id, shopId:'s1', userId:r.userId, reason:'wrong', text:'Il n\'y avait qu\'une baguette dans le sac.', photo:null, at:now - 6e5, status:'open'}); }
  D.scheds.push({id:'dc1', shopId:'s1', days:[1, 2, 3, 4, 5], at:'17:30', on:true, last:'', tpl:{cat:'boul', title:'6 croissants au beurre', desc:'', old:7.2, price:3.5, qty:4, from:'18:30', to:'19:45', tags:['vege'], allerg:['gluten', 'lait', 'oeuf']}},
    {id:'dc2', shopId:'s1', days:[5, 6], at:'18:00', on:true, last:'', tpl:{cat:'boul', title:'Panier surprise du week-end', desc:'', old:12, price:5, qty:6, from:'18:30', to:'20:00', tags:[], allerg:['gluten', 'lait', 'oeuf', 'coque']}});
  return D;
}
function demoAct(D, op) {
  const u = D.users.find(x => x.id === D.session), by = (k, id) => D[k].find(x => x.id === id), no = m => { throw new Error(m); }, p = op.p || {}, r = by('res', op.id), n = Date.now();
  const p2 = v => String(v).padStart(2, '0'), d = new Date(), today = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, hm = p2(d.getHours()) + ':' + p2(d.getMinutes());
  const add = (id, q, sh) => { const t = sh.tpl || sh; D.offers.push({desc:'', tags:[], allerg:[], photo:null, ...t, id, shopId:sh.shopId, qty0:t.qty, date:today, created:n}); if (op.photo && t.photo) D.photos[t.photo] = op.photo;
    const o = D.offers.at(-1), s = by('shops', o.shopId); D.users.filter(x => (x.alerts || []).some(w => w === s.id || aread(w) && wants(aread(w), o, s))).forEach(x => x.inbox.unshift({id:'n' + n + x.id, at:n, txt:`${s.name} vient de publier : ${o.title}`, read:false})); };
  ({
    me: () => Object.assign(u, p), contact: () => {}, read: () => u.inbox.forEach(m => { m.read = true; }),
    book: () => { const j = joinable(D.res, u.id, op.lines.map(l => by('offers', l.offer)).filter(Boolean)); if (j) { j.grp = j.grp || j.id; op.grp = j.grp; op.code = j.code; op.from = j.from; op.to = j.to; } op.lines.forEach(l => { const o = by('offers', l.offer); if (!o || o.qty < l.qty || o.to <= hm) no('Cette offre n\'est plus disponible.'); o.qty -= l.qty;
      D.res.push({id:l.id, userId:u.id, shopId:o.shopId, offerId:o.id, title:o.title, price:o.price, old:o.old, qty:l.qty, code:op.code, ...(op.grp ? {grp:op.grp} : {}), date:today, from:op.from || o.from, to:op.to || o.to, status:'pending', created:n, com:.15, pay:{status:'authorized', method:op.method, amount:o.price * l.qty, at:n}}); }); },
    cancel: () => { if (hm >= r.from) no('Le créneau a commencé : cette réservation ne peut plus être annulée.'); r.status = 'cancelled'; r.pay.status = 'released'; const o = by('offers', r.offerId); if (o) o.qty += r.qty; },
    coming: () => { r.coming = op.on ? n : null; },
    issue: () => { const b = by('res', p.resId); if (D.issues.some(i => i.resId === b.id)) return; if (op.photo) D.photos[p.photo] = op.photo; D.issues.push({id:op.id, ...p, shopId:b.shopId, userId:u.id, at:n, status:'open'}); },
    issue_ok: () => { const i = by('issues', op.id), b = by('res', i.resId); i.status = 'refunded'; b.pay.status = b.pay.status === 'captured' ? 'refunded' : 'released'; if (b.status === 'pending') b.status = 'cancelled'; const c = by('users', b.userId); if (c) c.inbox.unshift({id:'n' + n, at:n, txt:'Ta demande est acceptée : tu es remboursé.', read:false}); },
    ref: () => { const x = D.users.find(y => y.code === op.code); if (!x) no('Code de parrainage introuvable.'); if (x.id === u.id) no('C\'est ton propre code.'); u.refBy = x.id; },
    delete: () => { D.res.forEach(b => { if (b.userId !== u.id) return; if (b.status === 'pending') { b.status = 'cancelled'; b.pay.status = 'released'; const o = by('offers', b.offerId); if (o) o.qty += b.qty; } b.userId = null; }); D.shops.forEach(s => { if (s.owner === u.id) s.status = 'suspended'; }); D.users = D.users.filter(x => x !== u); D.session = null; },
    review: () => { const b = by('res', p.resId); D.reviews.push({id:op.id, shopId:b.shopId, resId:b.id, userId:u.id, name:u.name, stars:p.stars, tags:p.tags || [], text:p.text, at:n, reply:null}); },
    done: () => { r.status = 'done'; r.doneAt = n; r.pay.status = 'captured'; }, mcancel: () => { r.status = 'cancelled'; r.cancelledBy = 'shop'; r.pay.status = 'released'; },
    offer_new: () => { if (p.to <= hm) no('Ce créneau est déjà passé : choisis une heure de fin plus tard.'); add(op.id, 0, p); }, offer_qty: () => { const o = by('offers', op.id); o.qty = Math.max(0, Math.min(99, o.qty + op.dq)); }, offer_del: () => { D.offers = D.offers.filter(o => o.id !== op.id); },
    sched_new: () => { D.scheds.push({last:'', ...p, id:op.id}); if (op.photo) D.photos[p.tpl.photo] = op.photo; }, sched_set: () => { by('scheds', op.id).on = op.on; }, sched_del: () => { D.scheds = D.scheds.filter(c => c.id !== op.id); },
    reply: () => { Object.assign(by('reviews', op.id), {reply:op.text || null, replyAt:n}); }, report: () => { by('reviews', op.id).reported = true; },
    boost: () => { by('shops', op.id).boost = op.on; }, shop_set: () => Object.assign(by('shops', op.id), p),
    shop_new: () => { D.shops.push({hours:null, win:60, note:'', vac:null, close1:null, boost:false, ...p, id:op.id, fixed:true, status:'pending', owner:u.id, created:n}); u.shopIds.push(op.id); },
    shop_fix: () => { const s = by('shops', op.id); if (!s || s.status !== 'fix') no('Cette fiche n\'attend pas de correction.'); Object.assign(s, p, {status:'pending', why:''}); }
  }[op.o] || (() => no('Action inconnue.')))();
}
