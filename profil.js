/* Hopdurab : la page Profil, commune au site et à l'app.
   La carte du client, son prochain retrait, puis ses réglages rangés en groupes.
   Les textes sont en français : le site et l'app les traduisent eux-mêmes. Ce qui vient des gens porte data-nt. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const P = {
    user:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0', bell:'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', tune:'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
    gift:'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-4 0-5-4-2.5-4S12 7 12 7zM12 7c4 0 5-4 2.5-4S12 7 12 7z', lock:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', out:'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
    help:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 .900-1 1.700M12 16.500v.1', mail:'M4 6h16v12H4zM4 7l8 6 8-6', shop:'M5 11v9h14v-9M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0',
    home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z', leaf:'M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 12c0-4 2-6 7-6 0 4-2 6-7 6z', tag:'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 7.500a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600z', go:'M9 6l6 6-6 6'};
  const ic = (k, z) => `<svg class="pfi" viewBox="0 0 24 24" width="${z}" height="${z}" stroke-width="2" aria-hidden="true"><path d="${P[k]}"/></svg>`;
  /* Ce que chacun choisit est gardé dans son compte : g.av « couleur|dessin », g.carte « couleur|motif|chiffres cachés » */
  const AVC = ['#e56736', '#deeac5', '#ffd98a', '#b9dcf2', '#d9c8f5', '#f7c3a0'], AVN = ['Orange', 'Tilleul', 'Jaune', 'Bleu', 'Lilas', 'Pêche'], AVK = ['', 'boul', 'patis', 'pizza', 'trait', 'fruit', 'bouch', 'epic', 'fleur', 'autre'];
  const COL = ['Vert', 'Orange', 'Crème', 'Rose', 'Tilleul', 'Prune'], MOT = ['Cercle', 'Uni', 'Rayures', 'Graines'], CH = [['n', 'Paniers sauvés'], ['e', 'Argent économisé'], ['s', 'Commerces']];
  const avOf = g => { const [c, k] = String((g || {}).av || '0|').split('|'); return {c:AVC[+c] ? +c : 0, k:AVK.includes(k) ? k : ''}; };
  const caOf = g => { const [c, m, h] = String((g || {}).carte || '0|0|').split('|'); return {c:COL[+c] ? +c : 0, m:MOT[+m] ? +m : 0, h:String(h || '').replace(/[^nes]/g, '')}; };
  let art = () => ''; /* les dessins viennent du site ou de l'app */
  const ini = n => esc((String(n || '').trim()[0] || '?').toUpperCase());
  const face = (a, n) => `<span class="pfa" style="--c:${AVC[a.c]}" aria-hidden="true" data-nt>${a.k ? art(a.k) : ini(n)}</span>`;
  const under = (q, since, loc) => `${q ? `<span data-nt>${esc(q)}</span>${since ? ' · ' : ''}` : ''}${since ? `<span>Membre depuis</span> <span data-nt>${esc(new Date(since).toLocaleDateString(loc, {month:'long', year:'numeric'}))}</span>` : ''}`;
  const stat = (k, n, t, h) => `<div data-ch="${k}" ${h.includes(k) ? 'hidden' : ''}><strong data-nt>${esc(n)}</strong><span>${t}</span></div>`;
  /* n paniers sauvés, eur déjà écrit en euros, shops commerces différents, base : dossier des images */
  const card = ({name, quarter, g, since, n, eur, shops, loc, base = ''}, h = 'h1') => { const c = caOf(g); return `<section class="pfc pfk pfm${c.m}" data-c="${c.c}" aria-label="Ma carte Hopdurab"><div class="pfh">${face(avOf(g), name)}<${h} class="pfnm" data-nt>${esc(name)}</${h}><img class="lc" src="${esc(base)}img/logo-clair.webp" alt="Hopdurab" width="1000" height="460"><img class="lf" src="${esc(base)}img/logo-fonce.webp" alt="" width="1000" height="460"></div><p class="pfu">${under(quarter, since, loc)}</p><div class="pfs">${stat('n', n, n > 1 ? 'paniers sauvés' : 'panier sauvé', c.h)}${stat('e', eur, 'économisés', c.h)}${stat('s', shops, shops > 1 ? 'commerces' : 'commerce', c.h)}</div></section>`; };
  /* Paramètres, Profil : les réglages de la carte. L'aperçu change tout de suite ; rien n'est gardé avant « Enregistrer ». more : ce que l'app ajoute */
  const dot = (k, i, l, c, on) => `<button type="button" class="pfo" data-pf="${k}" data-v="${i}" aria-pressed="${on}" aria-label="${l}" style="--c:${c}"></button>`;
  const edit = (o, more = '') => { const a = avOf(o.g), c = caOf(o.g), q = o.quarter || ''; return `<div class="pf pfe pfk" data-c="${c.c}" data-since="${esc(o.since || '')}" data-loc="${esc(o.loc || '')}"><div class="pfe-i">${card(o, 'div')}<div class="pfe-g">
    <div><section class="pfb1"><h2>Couleur de ma carte</h2><div class="pfd">${COL.map((l, i) => dot('c', i, l, ['#163c31', '#e56736', '#fce0b8', '#f8cdc0', '#deeac5', '#3c2b4f'][i], i === c.c)).join('')}</div><h2>Motif</h2><div class="pfm">${MOT.map((l, i) => `<button type="button" data-pf="m" data-v="${i}" aria-pressed="${i === c.m}"><i class="pfm${i}"></i><span>${l}</span></button>`).join('')}</div></section>
      <section class="pfb1"><h2>Mon avatar</h2><div class="pfd">${AVC.map((x, i) => dot('ac', i, AVN[i], x, i === a.c)).join('')}</div><div class="pfz2">${AVK.map(k => `<button type="button" data-pf="ak" data-v="${k}" aria-pressed="${k === a.k}" ${k ? 'aria-label="Dessin"' : 'aria-label="Initiale"'}>${k ? art(k) : `<b data-nt>${ini(o.name)}</b>`}</button>`).join('')}</div></section></div>
    <div><section class="pfb1 pfch"><h2>Ce que montre ma carte</h2>${CH.map(([k, l]) => `<label><span>${l}</span><input type="checkbox" role="switch" data-pf="h" data-v="${k}" ${c.h.includes(k) ? '' : 'checked'}><i></i></label>`).join('')}</section>
      <section class="pfb1 pfn2"><label>Prénom<input id="p-name" value="${esc(o.name)}" maxlength="40" required autocomplete="given-name"></label><label>Quartier<input id="p-quarter" value="${esc(q)}" maxlength="60"></label><p>Les commerces voient seulement ton prénom.</p></section>${more}<button type="submit" class="pfok">Enregistrer</button></div></div></div></div>`; };
  const val = (r, k) => { const b = r.querySelector(`[data-pf="${k}"][aria-pressed=true]`); return b ? b.dataset.v : ''; };
  const read = r => ({name:r.querySelector('#p-name').value.trim(), quarter:r.querySelector('#p-quarter').value.trim(), av:`${val(r, 'ac') || 0}|${val(r, 'ak')}`, carte:`${val(r, 'c') || 0}|${val(r, 'm') || 0}|${[...r.querySelectorAll('[data-pf=h]')].filter(x => !x.checked).map(x => x.dataset.v).join('')}`});
  /* L'aperçu : on ne touche qu'à ce qui change, pour garder le doigt et le clavier où ils sont */
  const look = r => { const v = read(r), c = caOf(v), K = r.querySelector('.pfc'); r.dataset.c = K.dataset.c = c.c; K.className = `pfc pfk pfm${c.m}`; K.querySelector('.pfa').outerHTML = face(avOf(v), v.name); K.querySelector('.pfnm').textContent = v.name || '…'; r.querySelector('[data-pf=ak] b').textContent = (v.name[0] || '?').toUpperCase();
    K.querySelector('.pfu').innerHTML = under(v.quarter, +r.dataset.since || 0, r.dataset.loc); K.querySelectorAll('[data-ch]').forEach(x => { x.hidden = c.h.includes(x.dataset.ch); }); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button[data-pf]'), r = b && b.closest('.pfe'); if (!r) return; r.querySelectorAll(`[data-pf="${b.dataset.pf}"]`).forEach(x => x.setAttribute('aria-pressed', String(x === b))); look(r); r.dispatchEvent(new Event('change', {bubbles:true})); });
  document.addEventListener('input', e => { const r = e.target.closest && e.target.closest('.pfe'); if (r) look(r); });
  /* Le prochain retrait. at : ce que fait l'appui ; rien : une invitation à regarder les offres */
  const next = ({at, tag = 'a', when, pic, title, shop, more, offers}) => at ? `<${tag} class="pfn" ${at}><span class="pfp">${pic}</span><span class="pft"><small class="pfw">${when}</small><b data-nt>${esc(title)}</b><small data-nt>${esc(shop)}</small></span><span class="pfb">${more || 'Voir mon code'}</span>${ic('go', 20)}</${tag}>`
    : `<${tag} class="pfn vide" ${offers}><span class="pft"><b>Rien à retirer</b><small>Les paniers du jour sont dans les offres.</small></span><span class="pfb">Voir les offres</span>${ic('go', 20)}</${tag}>`;
  const row = ({at, tag = 'a', i, l, s, n}, c) => `<${tag} class="pfr" ${at}><i class="c-${c}">${ic(i, 20)}</i><span><b>${l}</b>${s ? `<small>${s}</small>` : ''}</span>${n ? `<em data-nt>${n}</em>` : ''}${ic('go', 18)}</${tag}>`;
  const group = (t, c, rows) => `<div class="pfg">${t ? `<h2>${t}</h2>` : ''}<div>${rows.filter(Boolean).map(r => row(r, r.c || c)).join('')}</div></div>`;
  window.PROFIL = {card, next, group, edit, read, set art(f) { art = f; }};
})();
