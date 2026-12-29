/* Hopdurab : le panier du logo, mascotte du site et de l'app, et le potager de Mon impact. */
window.CAROTTE = (() => {
  const L = '#1f7a47', O = '#e56736';
  /* Les deux paniers du logo, tels quels : le foncé sur fond clair, le clair sur fond foncé (choix fait dans carotte.css) */
  const base = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, ''), IMGS = [base + 'img/panier-fonce.webp', base + 'img/panier-clair.webp'];
  /* Humeurs : ok (il se balance), joie (il saute), dodo (il attend), pro */
  const svg = (m = 'ok', cls = '') => `<span class="crt c-${m} ${cls}" aria-hidden="true"><span class="cj"><img class="hl" src="${IMGS[0]}" alt="" width="600" height="508" draggable="false"><img class="hd" src="${IMGS[1]}" alt="" width="600" height="524" draggable="false"></span></span>`;

  /* ---------- Potager : une plante par panier, selon le commerce ---------- */
  const tige = (x, y, h) => `<path d="M${x} ${y}V${y - h}" stroke="${L}" stroke-width="4" stroke-linecap="round"/>`;
  const f = (x, y, r, s = 1) => `<ellipse cx="${x}" cy="${y}" rx="${13 * s}" ry="${6 * s}" transform="rotate(${r} ${x} ${y})" fill="#4f9a3a"/>`;
  const PL = {
    boul:[-12, 0, 12].map((x, i) => `<path d="M0 0Q${x * .3} -30 ${x} ${-52 - (i === 1 ? 12 : 0)}" stroke="#c99a3a" stroke-width="3" fill="none"/>` + [0, 9, 18].map(k => `<ellipse cx="${x - 4}" cy="${-54 - k - (i === 1 ? 12 : 0)}" rx="3.6" ry="6.5" transform="rotate(-24 ${x - 4} ${-54 - k})" fill="#eab64a"/><ellipse cx="${x + 4}" cy="${-54 - k - (i === 1 ? 12 : 0)}" rx="3.6" ry="6.5" transform="rotate(24 ${x + 4} ${-54 - k})" fill="#dba032"/>`).join('')).join(''),
    patis:f(-14, -14, 24, 1.2) + f(14, -14, -24, 1.2) + f(0, -24, 90, 1.1) + [[-15, -8], [14, -7], [1, -14]].map(([x, y]) => `<path d="M${x - 8} ${y - 6}q8-5 16 0 0 11-8 16-8-5-8-16z" fill="#e0405a"/><path d="M${x - 6} ${y - 7}l6 4 6-4-6-3z" fill="${L}"/>`).join(''),
    pizza:tige(0, 0, 66) + f(-13, -26, 20) + f(13, -40, -20) + f(-12, -56, 24, .9) + '<circle cx="12" cy="-22" r="9" fill="#d93a26"/><circle cx="-12" cy="-40" r="9" fill="#e5533c"/><circle cx="9" cy="-60" r="7.5" fill="#d93a26"/>',
    trait:f(-26, -22, 40, 1.3) + '<ellipse cx="0" cy="-16" rx="26" ry="18" fill="#f39c2b"/><ellipse cx="0" cy="-16" rx="13" ry="18" fill="#f6b04d"/><path d="M0 -33q0-8 7-10" stroke="#4f9a3a" stroke-width="5" stroke-linecap="round" fill="none"/>',
    fruit:`<path d="M0 -10C-14 -26 -16 -40 -12 -54M0 -10C-1 -30 2 -44 8 -58M0 -10C8 -22 16 -32 26 -36" stroke="${L}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M-12 0q-2-15 12-15T12 0z" fill="${O}"/><path d="M-6 -6h7" stroke="#c95d17" stroke-width="2.5" stroke-linecap="round"/>`,
    fleur:tige(0, 0, 46) + f(-9, -18, 24, .9) + f(9, -26, -24, .9) + '<g fill="#e2496b">' + [0, 72, 144, 216, 288].map(a => `<circle cx="${(11 * Math.sin(a * Math.PI / 180)).toFixed(1)}" cy="${(-54 - 11 * Math.cos(a * Math.PI / 180)).toFixed(1)}" r="8"/>`).join('') + '</g><circle cy="-54" r="6.5" fill="#ffd45c"/>',
    p0:tige(0, 0, 14) + f(-7, -16, 24, .6) + f(7, -16, -24, .6)
  };
  const ROW = [[196, .62, 118, 74], [262, .82, 84, 92], [336, 1, 50, 108]];
  /* l : commerces des paniers, du plus ancien au plus récent ; niv : 0 à 4, la mascotte grandit */
  function potager(l, niv = 0, w = 1000, h = 380) {
    const N = 24, cut = l.slice(-N), P = []; let i = 0;
    ROW.forEach(([y, s, x0, dx], q) => { i = (2 - q) * 8; /* la rangée de devant se remplit d'abord */ P.push(`<path d="M${x0 - 46} ${y + 6}q${(dx * 7 + 92) / 2} -${22 * s} ${dx * 7 + 92} 0q-4 ${20 * s} -26 ${20 * s}H${x0 - 20}q-22 0 -26 -${20 * s}z" fill="#8a5a34"/><path d="M${x0 - 30} ${y + 14 * s}H${x0 + dx * 7 + 30}" stroke="#6f4526" stroke-width="${3 * s}" stroke-linecap="round" stroke-dasharray="14 18"/>`);
      for (let k = 0; k < 8; k++, i++) { const x = x0 + dx * k, c = cut[i], age = cut.length - 1 - i; P.push(c ? `<g transform="translate(${x} ${y - 3 * s}) scale(${(s * (age === 0 ? 1 : age === 1 ? .62 : age === 2 ? .82 : 1)).toFixed(2)})"><g class="pg" style="animation-delay:${Math.min(i, 23) * 45}ms">${age === 0 ? PL.p0 : PL[c] || PL.fruit}</g></g>` : ''); } });
    const z = [.62, .74, .88, 1, 1.14][Math.min(4, niv)], S = 200 * z;
    return `<svg class="ptg" viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect width="${w}" height="${h}" fill="#dff0d0"/><circle cx="800" cy="78" r="42" fill="#ffd45c"/><path d="M0 170q150-76 330-22t330-20 340 26v230H0z" fill="#bcd996"/><path d="M0 206q240-50 520-10t480-20v210H0z" fill="#a4c979"/>${P.join('')}${pose(l.length ? 'joie' : 'ok', 895, 352, S)}</svg>`;
  }
  /* Le ticket sort d'une fente, le panier saute de joie au-dessus */
  const ticket = html => `<div class="prt"><div class="prc">${svg('joie')}</div><div class="prs" aria-hidden="true"></div><div class="prw"><div class="prp">${html}</div></div></div>`;
  const vibre = () => { try { navigator.vibrate && navigator.vibrate([14, 60, 14, 60, 14, 60, 40]); } catch (e) {} };
  /* Le panier posé dans un autre dessin, toujours le foncé : les jardins sont clairs. Hauteur S, pieds en (x, y) */
  const pose = (m, x, y, S) => `<svg x="${x - S * .59}" y="${y - S}" width="${S * 1.18}" height="${S}" viewBox="0 0 600 508" class="crt c-${m}"><g class="cj"><image href="${IMGS[0]}" width="600" height="508"/></g></svg>`;
  /* Un dessin enregistré comme image ne va pas chercher ses fichiers : on glisse le panier dedans */
  const dedans = async s => { const b = await (await fetch(IMGS[0])).blob(), d = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); return s.split(IMGS[0]).join(d); };
  return {svg, potager, ticket, vibre, pose, dedans, PL};
})();
