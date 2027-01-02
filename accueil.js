/* Hopdurab : la page d'accueil au choix. Classique (les offres) ou améliorée (le fil de ses commerces).
   Montré une fois après l'inscription, puis dans les Paramètres. Commun au site et à l'app.
   La page qui l'utilise donne ses outils avec ACCUEIL.start({...}) : ce fichier n'enregistre rien lui-même. */
window.ACCUEIL = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const L = [['offres', 'Accueil classique', 'Toutes les offres du soir, à parcourir et à trier.'], ['fil', 'Accueil amélioré', 'Les paniers de tes commerces, en grandes photos.']];
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const IN = [['g', 'M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 7.500a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600z', 'Trouve un panier', 'Chaque soir, les commerces d\'à côté vendent leurs invendus moins cher.'],
    ['p', 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 8v8', 'Réserve-le', 'Le montant est bloqué. Il est débité seulement au retrait.'],
    ['r', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z', 'Montre ton code', 'Le commerçant le scanne et te donne ton panier.']];
  let H = null, box = null, pick = 'offres', step = 0, seen = '', busy = false;
  const T = s => esc(H.tr(s)), now = () => H.now() === 'fil' ? 'fil' : 'offres';
  /* La photo de l'écran suit le thème et la taille : téléphone ou ordinateur */
  const dark = () => { const p = document.createElement('i'); p.style.color = 'light-dark(#fff,#000)'; document.body.append(p); const d = getComputedStyle(p).color === 'rgb(0, 0, 0)'; p.remove(); return d; };
  const cards = cur => { const k = (innerWidth >= 1000 ? 'pc' : 'tel') + (dark() ? '-sombre' : ''); return `<div class="ac-c" role="radiogroup" aria-label="${T('Page d\'accueil')}">${L.map(([v, t, d]) => `<button type="button" role="radio" aria-checked="${cur === v}" data-hm="${v}" data-nt><span class="ac-p"><img src="${H.base}img/accueil-${v}-${k}.webp" alt="" loading="lazy"></span><span class="ac-t"><b>${T(t)}</b><small>${T(d)}</small></span><i aria-hidden="true">${ic('M5 12l5 5 9-10')}</i></button>`).join('')}</div>`; };
  function draw(force) {
    const h = html(); if (!force && h === seen) return; seen = h; box.innerHTML = h;
    box.setAttribute('aria-label', H.tr(step ? 'Choisis ton accueil' : 'Bienvenue')); if (force) { box.scrollTop = 0; box.querySelector('h2').focus({preventScroll:true}); }
  }
  const html = () => `<div class="ac-b" data-nt>${step ? `<h2 tabindex="-1">${T('Choisis ton accueil')}</h2><p class="ac-s">${T('Tu pourras changer quand tu veux dans les Paramètres.')}</p>${cards(pick)}<button type="button" class="ac-go" data-ac="ok">${T('C\'est parti')}</button>`
      : `<h2 tabindex="-1">${T('Bienvenue')} ${esc(H.name())}</h2><p class="ac-s">${T('Hopdurab en trois gestes.')}</p><ol>${IN.map(([c, d, t, p]) => `<li><i class="c-${c}">${ic(d)}</i><span><b>${T(t)}</b><small>${T(p)}</small></span></li>`).join('')}</ol><button type="button" class="ac-go" data-ac="suite">${T('Continuer')}</button>`}</div>`;
  async function done() { if (busy) return; busy = true; const b = box.querySelector('.ac-go'); if (b) b.disabled = true; const ok = await H.set(pick, true); busy = false; if (ok === false) { if (b) b.disabled = false; return; } box.close(); }
  function open() {
    if (!box) { box = document.createElement('dialog'); box.className = 'ac'; document.body.append(box); box.addEventListener('cancel', e => { e.preventDefault(); if (step) done(); else { step = 1; draw(true); } }); }
    if (box.open) return; pick = now(); step = 0; box.showModal(); draw(true);
  }
  document.addEventListener('click', e => {
    const b = H && e.target.closest && e.target.closest('[data-hm],[data-ac]'); if (!b) return;
    if (b.dataset.ac === 'suite') { step = 1; return draw(true); } if (b.dataset.ac === 'ok') return done();
    const v = b.dataset.hm, mark = x => b.parentNode.querySelectorAll('[data-hm]').forEach(y => y.setAttribute('aria-checked', String(y.dataset.hm === x)));
    if (box && box.contains(b)) { pick = v; return mark(v); }
    if (v !== now()) { mark(v); H.set(v, false); }
  });
  return {start(h) { H = h; }, cards:() => cards(now()), open, now, check() { if (box && box.open) draw(); else if (H && H.due()) open(); } /* la langue peut arriver après l'ouverture */, get on() { return !!(box && box.open); }};
})();
