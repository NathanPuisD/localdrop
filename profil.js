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
  const stat = (n, t) => `<div><strong data-nt>${esc(n)}</strong><span>${t}</span></div>`;
  /* n paniers sauvés, eur déjà écrit en euros, shops commerces différents */
  const card = ({name, since, n, eur, shops, loc, img}) => `<section class="pfc" aria-label="Ma carte Hopdurab"><div class="pfh"><div><h1 data-nt>${esc(name)}</h1></div><img src="${esc(img)}" alt="Hopdurab" width="1000" height="460"></div>${since ? `<p class="pfu"><span>Membre depuis</span> <span data-nt>${esc(new Date(since).toLocaleDateString(loc, {month:'long', year:'numeric'}))}</span></p>` : ''}<div class="pfs">${stat(n, n > 1 ? 'paniers sauvés' : 'panier sauvé')}${stat(eur, 'économisés')}${stat(shops, shops > 1 ? 'commerces' : 'commerce')}</div></section>`;
  /* Le prochain retrait. at : ce que fait l'appui ; rien : une invitation à regarder les offres */
  const next = ({at, tag = 'a', when, pic, title, shop, more, offers}) => at ? `<${tag} class="pfn" ${at}><span class="pfp">${pic}</span><span class="pft"><small class="pfw">${when}</small><b data-nt>${esc(title)}</b><small data-nt>${esc(shop)}</small></span><span class="pfb">${more || 'Voir mon code'}</span>${ic('go', 20)}</${tag}>`
    : `<${tag} class="pfn vide" ${offers}><span class="pft"><b>Rien à retirer</b><small>Les paniers du soir sont dans les offres.</small></span><span class="pfb">Voir les offres</span>${ic('go', 20)}</${tag}>`;
  const row = ({at, tag = 'a', i, l, s, n}, c) => `<${tag} class="pfr" ${at}><i class="c-${c}">${ic(i, 20)}</i><span><b>${l}</b>${s ? `<small>${s}</small>` : ''}</span>${n ? `<em data-nt>${n}</em>` : ''}${ic('go', 18)}</${tag}>`;
  const group = (t, c, rows) => `<div class="pfg">${t ? `<h2>${t}</h2>` : ''}<div>${rows.filter(Boolean).map(r => row(r, r.c || c)).join('')}</div></div>`;
  window.PROFIL = {card, next, group};
})();
