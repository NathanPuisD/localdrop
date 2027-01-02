/* Hopdurab, l'aide et l'assistance : les réponses, et la discussion avec l'équipe. Commun au site, à l'app et à l'administration.
   La page qui l'utilise donne ses outils avec AIDE.start({...}). Le français écrit ici est traduit par chaque page ; ce que les gens écrivent porte data-nt. */
window.AIDE = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const I = (p, z = 24, w = 2) => `<svg class="hzi" viewBox="0 0 24 24" width="${z}" height="${z}" stroke-width="${w}" aria-hidden="true"><path d="${p}"/></svg>`;
  const IC = {resa:'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10', paie:'M3 6h18v12H3zM3 10h18M7 15h4', compte:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0', commerce:'M5 11v9h14v-9M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0', autre:'M4 5h16v11H9l-5 4z',
    find:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5L21 21', cam:'M4 7h4l2-2h4l2 2h4v12H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', send:'M12 19V5M6 11l6-6 6 6', back:'M15 6l-6 6 6 6', plus:'M12 5v14M5 12h14', x:'M6 6l12 12M18 6L6 18', ok:'M5 12l5 5 9-11'};
  /* Sujet d'une demande : son nom, et sa couleur (la même que la carte de la page Aide) */
  const SUBJ = {resa:['Une réservation', 'g'], paie:['Un paiement', 'p'], compte:['Mon compte', 'r'], commerce:['Mon commerce', 'w'], autre:['Autre chose', 'w']};
  const YES = [['Combien de temps ça prend ?', 'Publier un panier se fait en une photo et deux prix. Avec le planning, tes paniers habituels sortent tout seuls les jours choisis.'], ['Et si le client ne vient pas ?', 'Le panier était réservé pour lui : il est payé quand même, sauf s\'il signale un problème.'], ['Quand mon commerce est-il visible ?', 'Après vérification de ton inscription par l\'équipe Hopdurab.'], ['Quand suis-je payé ?', 'Une fois par mois : toutes tes ventes du mois arrivent en un seul virement, le 5 du mois suivant.'], ['Est-ce que Hopdurab Pro est obligatoire ?', 'Non. Publier, vendre, planifier ta semaine et suivre tes ventes restent gratuits. Le Pro ajoute des outils pour faire revenir tes clients et jeter moins. Tu peux l\'arrêter quand tu veux.'], ['Est-ce que je peux déjà vendre pour de vrai ?', 'Hopdurab est en test : le paiement est simulé et aucun argent réel ne circule pour l\'instant.']];
  const ANN = 'Je peux annuler ?', RET = 'Et si j\'arrive en retard ?', PB = 'Mon panier a un problème', ALL = 'Où voir les allergènes ?', REC = 'Où sont mes reçus ?', HOT = [ANN, RET, PB, ALL, REC];
  /* {site:…, app:…} : la réponse n'est pas la même sur le site et dans l'app */
  const CAT = {
    resa:['Réserver et retirer', 'g', [['Comment ça marche ?', 'Tu choisis un panier, tu le réserves, puis tu passes le chercher à l\'heure indiquée. Au comptoir, tu montres ton QR code ou ton code à 4 caractères.'], ['Pourquoi je ne vois pas toutes les offres ?', {site:'On montre seulement les offres près de chez toi. Change le rayon dans la page Offres pour voir plus loin.'}], [ANN, {site:'Oui, jusqu\'au début du retrait, depuis Mes réservations. Rien n\'est débité.', app:'Oui, jusqu\'au début du retrait, depuis Réservations. Rien n\'est débité.'}], ['Comment marche une commande ?', 'Le commerce prépare pour un autre jour, au prix normal. Tu commandes et tu peux annuler jusqu\'à 21 h la veille.'], ['Qu\'est-ce que le panier de la semaine ?', 'Un panier réservé d\'office le jour que tu choisis. Tu paies 4 semaines d\'avance, et tu l\'arrêtes quand tu veux : les semaines non livrées te sont rendues.'],
      [RET, 'Après l\'heure de fin, le panier est perdu et il est payé quand même. Préviens le commerce si tu es en route.'], [PB, 'Signale-le depuis ta réservation, sur le site ou dans l\'app, avec une photo si possible. Le commerce ou l\'équipe Hopdurab te répond.'], [ALL, 'Sur la page du panier et avant de confirmer. En cas de doute, demande au commerce.']]],
    paie:['Paiement et reçus', 'p', [['Est-ce que je paie pour de vrai ?', 'Non. Hopdurab est en test : le paiement est simulé et aucun argent réel ne circule.'], [REC, {site:'Dans Mes réservations, ouvre la fiche du panier. Tu peux les télécharger en PDF.', app:'Sur le site Hopdurab, dans Réservations, avec le même compte. Tu peux les télécharger en PDF.'}]]],
    compte:['Mon compte', 'r', [['Le compte marche aussi dans l\'app ?', {site:'Oui, c\'est le même compte sur le site et dans l\'app.'}], ['Le compte marche aussi sur le site ?', {app:'Oui, c\'est le même compte sur le site et dans l\'app.'}], ['Comment déconnecter un appareil perdu ?', {site:'Dans Paramètres, ouvre Compte et données. Chaque appareil connecté a son bouton « Déconnecter ».', app:'Dans Profil, Paramètres, ouvre Appareils connectés. Chaque appareil a son bouton « Déconnecter ».'}], ['Comment supprimer mon compte ?', {site:'Dans Paramètres, ouvre Compte et données puis touche « Supprimer ». C\'est aussi possible dans l\'app.', app:'Dans Profil, Paramètres, ouvre Compte puis touche « Supprimer mon compte ».'}]]],
    commerce:['Mon commerce', 'w', YES]
  };
  let H = null, cat = '', q = '', auto = ''; const N = {subj:'', res:'', drafts:{}, pics:{}}, seen = {};
  const says = a => typeof a === 'string' ? a : a[H.app ? 'app' : 'site'] || '';
  const faq = l => l.map(x => [x[0], says(x[1])]).filter(x => x[1]).map(x => `<details><summary>${x[0]}</summary><p>${x[1]}</p></details>`).join('');
  const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const mine = () => (H.list() || []).slice().sort((a, b) => b.upd - a.upd), one = id => (H.list() || []).find(t => t.id === id);
  const fresh = t => t.msgs.some(m => m.team && m.at > (t.seen || 0)), unread = () => H && H.me() ? mine().filter(fresh).length : 0;
  const name = t => t.title ? `<span data-nt>${esc(t.title)}</span>` : SUBJ[t.subj][0];

  /* ---------- La page Aide ---------- */
  const card = t => `<a href="${H.url(t.id)}" class="hzt" data-hz="${esc(t.id)}"><span><b>${name(t)}</b><small data-nt>${esc(H.time(t.upd))}</small></span>${fresh(t) ? '<em class="on">Nouvelle réponse</em>' : t.status === 'done' ? '<em>Terminée</em>' : t.ask ? '<em>Clôture demandée</em>' : '<em>En cours</em>'}</a>`;
  function results() {
    const all = Object.values(CAT).flatMap(c => c[2]), w = plain(q).split(/\s+/).filter(Boolean), tr = H.tr || (x => x);
    if (w.length) { const l = all.filter(x => says(x[1])).filter(x => { const s = plain(`${x[0]} ${says(x[1])} ${tr(x[0])} ${tr(says(x[1]))}`); return w.every(y => s.includes(y)); }); return `<h2>Réponses</h2>${l.length ? faq(l) : '<p class="hzm">Aucune réponse à ce mot. Écris-nous, on te répond.</p>'}`; }
    if (cat) return `<h2>${CAT[cat][0]}</h2>${faq(CAT[cat][2])}`;
    return `<h2>Souvent demandé</h2>${faq(HOT.map(k => all.find(x => x[0] === k)))}`;
  }
  function home() {
    const u = H.me(), l = u ? mine() : [];
    return `<div class="hz hzh">${H.app ? '' : '<h1>Comment on peut t\'aider ?</h1>'}
      <label class="hzs">${I(IC.find)}<input type="search" id="hzq" value="${esc(q)}" placeholder="Annuler, reçu, allergènes…" aria-label="Chercher dans l'aide" autocomplete="off"></label>
      <div class="hzk">${Object.entries(CAT).map(([k, c]) => `<button type="button" class="c-${c[1]}" data-hzc="${k}" aria-pressed="${cat === k}">${I(IC[k], 28)}<span>${c[0]}</span></button>`).join('')}</div>
      <div class="hzg"><section id="hzr" aria-live="polite">${results()}</section>
      <aside class="${l.length ? 'has' : ''}"><div class="hzn"><h2>Pas trouvé ?</h2><p>${u ? 'Écris-nous, une personne de l\'équipe te répond ici.' : 'Connecte-toi pour nous écrire. La réponse arrive ici.'}</p>${u ? `<a class="hzb" href="${H.url('new')}" data-hz="new">Écrire à l'équipe</a>` : '<button type="button" class="hzb" data-hzin>Se connecter</button>'}</div>
      ${l.length ? `<div class="hzl"><h2>Mes demandes</h2>${l.slice(0, 4).map(card).join('')}${l.length > 4 ? `<a class="hzm" href="${H.url(l[0].id)}" data-hz="${esc(l[0].id)}">Voir toutes mes demandes</a>` : ''}</div>` : ''}</aside></div></div>`;
  }

  /* ---------- La discussion ---------- */
  function bubbles(t, team) {
    let day = ''; const last = t.msgs.map(m => !!m.team === team).lastIndexOf(true), other = team ? t.seen : t.tseen;
    return t.msgs.map((m, i) => {
      const me = !!m.team === team, d = H.day(m.at), sep = d !== day ? `<p class="hzd" data-nt>${esc(d)}</p>` : ''; day = d; const src = m.photo && H.photo(m.photo);
      return `${sep}<div class="hzx ${me ? 'me' : ''}">${me ? '' : `<span class="hzw"><b data-nt>${esc(m.who || '')}</b>${team ? '' : '<span>, équipe Hopdurab</span>'}</span>`}<div>${m.photo ? src ? `<img src="${esc(src)}" alt="Photo jointe" data-hzzoom>` : '<i class="hzp">Photo</i>' : ''}${m.txt ? `<p data-nt>${esc(m.txt)}</p>` : ''}</div><small><span data-nt>${esc(H.hour(m.at))}</span>${me && i === last ? `<span>, </span><span>${other >= m.at ? 'lu' : 'envoyé'}</span>` : ''}</small></div>`;
    }).join('') + (t.status === 'done' ? '<p class="hzd">Demande terminée. Un message la rouvre.</p>' : t.ask ? team ? `<p class="hzd ask">${esc(t.msgs[0].who || 'Le client')} demande à clôturer.</p>` : '<p class="hzd">Clôture demandée. L\'équipe va s\'en occuper.</p>' : '');
  }
  /* La ligne pour écrire : une seule ligne, qui grandit avec le texte */
  const composer = (id, team, ph) => { const pic = N.pics[id]; return `<form class="hzc" data-hzf="${esc(id)}">${pic ? `<span class="hzv"><img src="${esc(pic)}" alt="Photo à envoyer"><button type="button" data-hznp="${esc(id)}" aria-label="Enlever la photo">${I(IC.x, 16, 2.6)}</button></span>` : ''}<label class="hzcam" title="Ajouter une photo">${I(IC.cam)}<input type="file" accept="image/*" data-hzpic="${esc(id)}" aria-label="Ajouter une photo"></label><textarea rows="1" maxlength="1000" data-hzt="${esc(id)}" placeholder="${ph}" aria-label="${ph}">${esc(N.drafts[id] || '')}</textarea><button class="hzsend" aria-label="Envoyer">${I(IC.send, 22, 2.4)}</button></form>`; };
  const BK = () => `<a class="hzbk1" href="${H.url('')}" data-hz="" aria-label="Retour">${I(IC.back, 24, 2.4)}</a>`; /* au téléphone */
  const band = (t, bt = '') => { const r = t.resId && H.booking(t.resId); return `<header class="hzband c-${SUBJ[t.subj][1]}">${BK()}<span class="hzic">${I(IC[t.subj], 26)}</span><div><h2>${name(t)}</h2>${t.title ? `<p>${r ? `<span data-nt>${esc(r.sub)}</span>` : SUBJ[t.subj][0]}</p>` : ''}</div>${bt}</header>`; };
  const quick = l => `<div class="hzqk">${l.map(x => `<button type="button" data-hzq>${x}</button>`).join('')}</div>`;
  const panel = (t, team, ph, plus = '') => `<div class="hzms" data-hzms="${esc(t.id)}" tabindex="0" role="log" aria-label="Messages">${bubbles(t, team)}</div>${plus}${composer(t.id, team, ph)}`;
  function fresh1() {
    const u = H.me(), l = H.bookings(), sc = N.subj === 'resa' && l.length;
    return `<header class="hzband c-${N.subj ? SUBJ[N.subj][1] : 'g'}">${BK()}<span class="hzic">${I(IC[N.subj || 'autre'], 26)}</span><div><h2>Nouvelle demande</h2></div></header>
      <div class="hzms" data-hzms="new"><div class="hzx"><span class="hzw"><b data-nt>Hopdurab</b></span><div><p>${`Bonjour <span data-nt>${esc(u.name)}</span>`}</p><p>C'est à propos de quoi ?</p></div></div>
      <div class="hzch" role="group" aria-label="Sujet">${Object.entries(SUBJ).filter(([k]) => k !== 'commerce' || H.merchant()).map(([k, s]) => `<button type="button" data-hzs="${k}" aria-pressed="${N.subj === k}">${s[0]}</button>`).join('')}</div>
      ${sc ? `<div class="hzx"><div><p>Quelle réservation ?</p></div></div><div class="hzbk" role="group" aria-label="Réservation">${(N.res ? l.filter(r => r.id === N.res) : l.slice(0, 5)).map(r => `<button type="button" data-hzres="${esc(r.id)}" aria-pressed="${N.res === r.id}"><b data-nt>${esc(r.title)}</b><small data-nt>${esc(r.sub)}</small></button>`).join('')}</div>` : ''}
      ${N.subj && (!sc || N.res) ? '<div class="hzx"><div><p>Explique-nous en une ou deux phrases. Une photo aide souvent.</p></div></div>' : ''}</div>${composer('new', false, 'Ton message')}`;
  }
  function chat(id) {
    const t = id === 'new' ? null : one(id), l = mine(); if (id !== 'new' && !t) return home();
    /* Le client demande, seule l'équipe clôture. Sans « ask », la base n'est pas à jour : pas de bouton */
    const done = t && t.status !== 'done' && !t.ask && 'ask' in t ? `<button type="button" class="hzok" data-hzdone="${esc(t.id)}" data-ask title="Demander la clôture" aria-label="Demander la clôture">${I(IC.ok, 20, 2.4)}<span>Demander la clôture</span></button>` : '';
    return `<div class="hz hzchat">${H.app ? '' : `<a class="hzback" href="${H.url('')}" data-hz="">${I(IC.back, 20)}Aide</a>`}<div class="hzcols"><aside class="hzside"><h2>Mes demandes</h2><a class="hzb" href="${H.url('new')}" data-hz="new" ${t ? '' : 'aria-current="true"'}>${I(IC.plus, 20)}Nouvelle demande</a>${l.map(x => card(x).replace('class="hzt"', `class="hzt" ${t && x.id === t.id ? 'aria-current="true"' : ''}`)).join('')}</aside><section class="hzpanel">${t ? band(t, done) + panel(t, false, 'Ton message') : fresh1()}</section></div></div>`;
  }
  const page = () => { const id = H.at(); return id && H.me() ? chat(id) : home(); };

  /* ---------- Après l'affichage ---------- */
  const box = () => document.querySelector('.hzms'), grow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 132) + 'px'; };
  const down = () => { const b = box(); if (!b) return; if (b.scrollHeight > b.clientHeight + 4) b.scrollTop = b.scrollHeight; else if (H.app || matchMedia('(max-width:999px)').matches) { const f = document.querySelector('.hzc'); if (f && b.dataset.hzms !== 'new') scrollTo(0, document.documentElement.scrollHeight); } };
  function after(team) {
    document.querySelectorAll('.hzc textarea').forEach(grow); const b = box(); if (!b) { auto = ''; return; } if (auto !== b.dataset.hzms) { auto = b.dataset.hzms; down(); setTimeout(down, 60); setTimeout(down, 420); /* une fois la page en place */ }
    const t = one(b.dataset.hzms); if (!t) return; const ls = t.msgs.filter(m => !!m.team !== !!team).at(-1);
    if (ls && ls.at > ((team ? t.tseen : t.seen) || 0) && seen[t.id] !== ls.at && !document.hidden) { seen[t.id] = ls.at; H.act({o:'help_seen', id:t.id}).catch(() => { delete seen[t.id]; }); }
  }
  /* Un message arrive pendant qu'on écrit : seule la discussion change, pas ce qui est en train d'être écrit */
  function live(team = false) {
    const b = box(); if (!b || !H) return false; const t = one(b.dataset.hzms); if (!t) return false;
    const k = document.querySelector('[data-ask]'); if (k && (t.ask || t.status === 'done')) k.remove();
    const h = bubbles(t, team); if (b._h !== h) { const was = b._h; b._h = h; if (was !== undefined || b.innerHTML !== h) { const low = b.scrollHeight - b.scrollTop - b.clientHeight < 80; b.innerHTML = h; if (low) down(); } } after(team); return true;
  }

  /* ---------- Ce que font les boutons ---------- */
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  async function send(f) {
    const id = f.dataset.hzf, a = f.querySelector('textarea'), b = f.querySelector('.hzsend'), txt = a.value.trim(), pic = N.pics[id]; if (!txt && !pic) return a.focus(); if (b.disabled) return; b.disabled = true;
    const pid = pic ? uid('ph') : null, n = uid('h'), op = id === 'new' ? {o:'help_new', id:n, p:{subj:N.subj || 'autre', res:N.res || null, text:txt, ...(pid ? {photo:pid} : {})}, ...(pid ? {photo:pic} : {})} : {o:'help_msg', id, text:txt, ...(pid ? {pid, photo:pic} : {})};
    try {
      if (!H.ready()) { await H.act({o:'contact', p:{text:`${SUBJ[N.subj || 'autre'][0]} : ${txt}`}}); delete N.drafts[id]; H.toast('Message envoyé.'); a.blur(); H.go(''); return; }
      await H.act(op); delete N.drafts[id]; delete N.pics[id]; auto = ''; a.value = ''; a.blur();
      if (id === 'new') { N.subj = N.res = ''; H.toast('Message envoyé.'); H.go(n); } else { H.refresh(); if (matchMedia('(pointer:fine)').matches) { const z = document.querySelector('.hzc textarea'); if (z) z.focus(); } }
    } catch (e) { H.toast(e.message); } finally { if (b.isConnected) b.disabled = false; }
  }
  addEventListener('click', e => {
    const t = e.target.closest('[data-hz],[data-hzc],[data-hzs],[data-hzres],[data-hznp],[data-hzdone],[data-hzin],[data-hzq],[data-hzzoom]'); if (!t || !H) return; const d = t.dataset;
    if ('hz' in d) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); auto = ''; return H.go(d.hz); }
    if ('hzc' in d) { cat = cat === d.hzc ? '' : d.hzc; q = ''; const i = document.getElementById('hzq'); if (i) i.value = ''; document.querySelectorAll('[data-hzc]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hzc === cat)); const r = document.getElementById('hzr'); r.innerHTML = results(); const y = r.getBoundingClientRect(); if (y.top > innerHeight - 160) r.scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); return; }
    if ('hzs' in d) { N.subj = d.hzs; if (d.hzs !== 'resa') N.res = ''; return H.refresh(); }
    if ('hzres' in d) { N.res = N.res === d.hzres ? '' : d.hzres; return H.refresh(); }
    if ('hznp' in d) { delete N.pics[d.hznp]; return H.refresh(); }
    if ('hzin' in d) return H.login();
    if ('hzzoom' in d) return H.zoom ? H.zoom(t.src) : t.classList.toggle('big');
    if ('hzq' in d) { const a = document.querySelector('.hzc textarea'); a.value = t.textContent; N.drafts[a.dataset.hzt] = a.value; grow(a); return a.focus(); }
    if ('hzdone' in d) { t.disabled = true; H.act({o:'help_done', id:d.hzdone, on:d.on !== '0'}).then(() => { if (!('ask' in d)) H.toast(d.on === '0' ? 'Demande rouverte.' : 'Demande terminée.'); H.refresh(); }, x => { H.toast(x.message); t.disabled = false; }); }
  });
  addEventListener('input', e => { const t = e.target; if (t.dataset && 'hzt' in t.dataset) { N.drafts[t.dataset.hzt] = t.value; grow(t); } else if (t.id === 'hzq') { q = t.value; if (q) { cat = ''; document.querySelectorAll('[data-hzc]').forEach(b => b.setAttribute('aria-pressed', false)); } document.getElementById('hzr').innerHTML = results(); } });
  addEventListener('change', e => { const t = e.target; if (!t.dataset || !('hzpic' in t.dataset) || !t.files[0]) return; H.shrink(t.files[0]).then(u => { N.pics[t.dataset.hzpic] = u; H.refresh(); }, () => H.toast('Cette photo n\'a pas pu être lue, essaie une autre.')); });
  /* Entrée envoie sur un ordinateur ; sur un téléphone, elle va à la ligne */
  addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && t.dataset && 'hzt' in t.dataset && matchMedia('(pointer:fine)').matches) { e.preventDefault(); send(t.form); } });
  addEventListener('submit', e => { if (e.target.matches && e.target.matches('.hzc')) { e.preventDefault(); e.stopPropagation(); send(e.target); } }, true);

  /* ---------- La démo : les mêmes règles que la base, en plus court ---------- */
  function local(D, u, o, team) {
    D.tickets = D.tickets || []; D.photos = D.photos || {}; const n = Date.now(), p = o.p || {}, no = m => { throw new Error(m); }, w = String(u.name || '').split(' ')[0];
    if (o.o === 'help_new') { const t = String(p.text || '').trim(); if (!t && !p.photo) no('Écris ton message.'); if (p.photo) D.photos[p.photo] = o.photo; const r = (D.res || []).find(x => x.id === p.res); D.tickets.unshift({id:o.id, userId:u.id, subj:p.subj, resId:r ? r.id : null, title:r ? r.title : '', status:'open', ask:null, msgs:[{team:false, who:w, txt:t, at:n, ...(p.photo ? {photo:p.photo} : {})}], seen:n, tseen:0, created:n, upd:n}); return; }
    const t = D.tickets.find(x => x.id === o.id); if (!t) no('Demande introuvable.');
    if (o.o === 'help_seen') t[team ? 'tseen' : 'seen'] = n;
    else if (o.o === 'help_done') { if (!team) { if (t.status === 'done') return; t.ask = n; } else { t.status = o.on ? 'done' : 'open'; t.ask = null; } t.upd = n; }
    else { if (o.pid) D.photos[o.pid] = o.photo; t.msgs.push({team:!!team, who:w, txt:o.text || '', at:n, ...(o.pid ? {photo:o.pid} : {})}); t.status = 'open'; if (!team) t.ask = null; t.upd = n; t[team ? 'tseen' : 'seen'] = n; }
  }
  /* Une demande d'exemple, pour montrer à quoi ça ressemble */
  const sample = (userId, who, r) => { const n = Date.now(), h = 36e5; return {id:'hdemo1', userId, subj:'resa', resId:r ? r.id : null, title:r ? r.title : '', status:'open', ask:null, seen:n - 20 * h, tseen:n - 19 * h, created:n - 22 * h, upd:n - 19 * h, msgs:[{team:false, who, txt:'Bonjour, il manquait quelque chose dans mon sac.', at:n - 22 * h}, {team:true, who:'Alex', txt:`Bonjour ${who}, désolé pour ça. Le commerce est d'accord pour te rembourser une partie.`, at:n - 19 * h}]}; };
  return {start:h => { H = h; }, ask(subj, txt) { N.subj = subj; N.res = ''; if (!N.drafts.new) N.drafts.new = txt; auto = ''; H.go('new'); }, /* une demande déjà commencée, depuis une autre page */
     page, after, live, unread, local, sample, panel, band, quick, bubbles, name, YES, SUBJ, open:id => { auto = ''; return id; }};
})();
