/* Hopdurab, la carotte du logo devient la mascotte, et le potager de Mon impact. Commun au site et à l'app. */
window.CAROTTE = (() => {
  const L = '#1f7a47', O = '#f07a2c', K = '#123a2a';
  /* Humeurs : ok, joie (elle saute sur son point), dodo (elle dort), pro (toque de commerçant) */
  const FACE = {
    ok:'<g class="cy"><circle cx="89" cy="84" r="5"/><circle cx="112" cy="84" r="5"/></g><path d="M93 95q7 7 14 0" class="cl"/>',
    joie:'<path d="M83 86q6-9 12 0M106 86q6-9 12 0" class="cl"/><path d="M90 95h21q-2 13-10.5 13T90 95z" fill="#123a2a"/><path d="M95 104q5-4 11 0-2 4-5.5 4t-5.5-4z" fill="#ffb9c8"/>',
    dodo:'<path d="M83 84q6 6 12 0M106 84q6 6 12 0" class="cl"/><circle cx="100" cy="97" r="4" fill="#123a2a"/>'
  };
  FACE.pro = FACE.ok;
  const TOQUE = '<path d="M72 60h57l-3-15a15 15 0 0 0 0-29 20 20 0 0 0-36-6 17 17 0 0 0-19 14 15 15 0 0 0 4 21z" fill="#fbfdf6" stroke="#123a2a" stroke-width="5" stroke-linejoin="round"/><path d="M74 51h53" stroke="#123a2a" stroke-width="4"/>';
  const FANES = `<g class="cf"><path d="M100 54C84 36 82 22 88 10M100 54C99 34 102 18 112 8M100 54C108 40 118 32 130 30" stroke-width="12" stroke-linecap="round" fill="none"/></g>`;
  const corps = m => `<g transform="rotate(${m === 'dodo' ? 0 : 7} 100 100)">${m === 'pro' ? '' : FANES}${m === 'joie' ? '<g class="ca"><path d="M71 92Q54 84 50 66M129 92Q146 84 150 66" stroke-width="8" stroke-linecap="round" fill="none"/></g>' : ''}<path d="M70 66C70 48 84 44 100 44S130 48 130 66C130 92 118 124 109 138Q100 150 91 138C82 124 70 92 70 66z" fill="${O}"/><path d="M82 116h15M118 108h-13M90 128h10" stroke="#c95d17" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="95" r="5" fill="#ffb9c8" opacity=".9"/><circle cx="121" cy="95" r="5" fill="#ffb9c8" opacity=".9"/>${FACE[m]}${m === 'pro' ? TOQUE : ''}</g>`;
  const inner = m => m === 'dodo'
    ? `<ellipse cx="100" cy="176" rx="74" ry="8" fill="#000" opacity=".08"/><g class="cb"><g transform="translate(-6 34) rotate(-72 100 100)">${corps(m)}</g></g><g class="cz" fill="${L}"><path d="M128 74h18l-18 20h18" /><path d="M154 44h13l-13 15h13"/><path d="M176 20h9l-9 11h9"/></g>`
    : `<ellipse cx="100" cy="193" rx="34" ry="5" fill="#000" opacity=".09" class="co"/><g class="cj">${corps(m)}</g><circle cx="103" cy="174" r="15" fill="${O}" class="cp"/>`;
  const svg = (m = 'ok', cls = '') => `<svg class="crt c-${m} ${cls}" viewBox="0 0 200 200" aria-hidden="true">${inner(m)}</svg>`;

  /* ---------- Potager : une plante par panier, selon le commerce ---------- */
  const tige = (x, y, h) => `<path d="M${x} ${y}V${y - h}" stroke="${L}" stroke-width="4" stroke-linecap="round"/>`;
  const f = (x, y, r, s = 1) => `<ellipse cx="${x}" cy="${y}" rx="${13 * s}" ry="${6 * s}" transform="rotate(${r} ${x} ${y})" fill="#4f9a3a"/>`;
  const PL = {
    boul:[-12, 0, 12].map((x, i) => `<path d="M0 0Q${x * .3} -30 ${x} ${-52 - (i === 1 ? 12 : 0)}" stroke="#c99a3a" stroke-width="3" fill="none"/>` + [0, 9, 18].map(k => `<ellipse cx="${x - 4}" cy="${-54 - k - (i === 1 ? 12 : 0)}" rx="3.6" ry="6.5" transform="rotate(-24 ${x - 4} ${-54 - k})" fill="#eab64a"/><ellipse cx="${x + 4}" cy="${-54 - k - (i === 1 ? 12 : 0)}" rx="3.6" ry="6.5" transform="rotate(24 ${x + 4} ${-54 - k})" fill="#dba032"/>`).join('')).join(''),
    patis:f(-14, -14, 24, 1.2) + f(14, -14, -24, 1.2) + f(0, -24, 90, 1.1) + [[-15, -8], [14, -7], [1, -14]].map(([x, y]) => `<path d="M${x - 8} ${y - 6}q8-5 16 0 0 11-8 16-8-5-8-16z" fill="#e0405a"/><path d="M${x - 6} ${y - 7}l6 4 6-4-6-3z" fill="${L}"/>`).join(''),
    pizza:tige(0, 0, 66) + f(-13, -26, 20) + f(13, -40, -20) + f(-12, -56, 24, .9) + '<circle cx="12" cy="-22" r="9" fill="#d93a26"/><circle cx="-12" cy="-40" r="9" fill="#e5533c"/><circle cx="9" cy="-60" r="7.5" fill="#d93a26"/>',
    trait:f(-26, -22, 40, 1.3) + '<ellipse cx="0" cy="-16" rx="26" ry="18" fill="#f39c2b"/><ellipse cx="0" cy="-16" rx="13" ry="18" fill="#f6b04d"/><path d="M0 -33q0-8 7-10" stroke="#4f9a3a" stroke-width="5" stroke-linecap="round" fill="none"/>',
    fruit:`<path d="M0 -10C-14 -26 -16 -40 -12 -54M0 -10C-1 -30 2 -44 8 -58M0 -10C8 -22 16 -32 26 -36" stroke="${L}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M-12 0q-2-15 12-15T12 0z" fill="${O}"/><path d="M-6 -6h7" stroke="#c95d17" stroke-width="2.5" stroke-linecap="round"/>`,
    p0:tige(0, 0, 14) + f(-7, -16, 24, .6) + f(7, -16, -24, .6)
  };
  const ROW = [[196, .62, 118, 74], [262, .82, 84, 92], [336, 1, 50, 108]];
  /* l : commerces des paniers, du plus ancien au plus récent ; niv : 0 à 4, la mascotte grandit */
  function potager(l, niv = 0, w = 1000, h = 380) {
    const N = 24, cut = l.slice(-N), P = []; let i = 0;
    ROW.forEach(([y, s, x0, dx], q) => { i = (2 - q) * 8; /* la rangée de devant se remplit d'abord */ P.push(`<path d="M${x0 - 46} ${y + 6}q${(dx * 7 + 92) / 2} -${22 * s} ${dx * 7 + 92} 0q-4 ${20 * s} -26 ${20 * s}H${x0 - 20}q-22 0 -26 -${20 * s}z" fill="#8a5a34"/><path d="M${x0 - 30} ${y + 14 * s}H${x0 + dx * 7 + 30}" stroke="#6f4526" stroke-width="${3 * s}" stroke-linecap="round" stroke-dasharray="14 18"/>`);
      for (let k = 0; k < 8; k++, i++) { const x = x0 + dx * k, c = cut[i], age = cut.length - 1 - i; P.push(c ? `<g transform="translate(${x} ${y - 3 * s}) scale(${(s * (age === 0 ? 1 : age === 1 ? .62 : age === 2 ? .82 : 1)).toFixed(2)})"><g class="pg" style="animation-delay:${Math.min(i, 23) * 45}ms">${age === 0 ? PL.p0 : PL[c] || PL.fruit}</g></g>` : ''); } });
    const z = [.62, .74, .88, 1, 1.14][Math.min(4, niv)], S = 200 * z;
    return `<svg class="ptg" viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect width="${w}" height="${h}" fill="#dff0d0"/><circle cx="800" cy="78" r="42" fill="#ffd45c"/><path d="M0 170q150-76 330-22t330-20 340 26v230H0z" fill="#bcd996"/><path d="M0 206q240-50 520-10t480-20v210H0z" fill="#a4c979"/>${P.join('')}<svg x="${895 - S / 2}" y="${352 - S}" width="${S}" height="${S}" viewBox="0 0 200 200" class="crt c-${l.length ? 'joie' : 'ok'}" fill="none">${inner(l.length ? 'joie' : 'ok').replace(/<g class="cf">/, `<g stroke="${K}">`).replace(/class="ca"/, `stroke="${O}"`).replace(/class="cl"/g, `stroke="${K}" stroke-width="4.5" stroke-linecap="round" fill="none"`).replace(/class="cy"/, `fill="${K}"`)}</svg></svg>`;
  }
  /* Le ticket sort d'une fente, la carotte saute de joie au-dessus */
  const ticket = html => `<div class="prt"><div class="prc">${svg('joie')}</div><div class="prs" aria-hidden="true"></div><div class="prw"><div class="prp">${html}</div></div></div>`;
  const vibre = () => { try { navigator.vibrate && navigator.vibrate([14, 60, 14, 60, 14, 60, 40]); } catch (e) {} };
  /* La mascotte sans feuille de style, posée dans un autre dessin */
  const pose = (m, x, y, S) => `<svg x="${x - S / 2}" y="${y - S * .965}" width="${S}" height="${S}" viewBox="0 0 200 200" class="crt c-${m}" fill="none">${inner(m).replace(/<g class="cf">/, `<g stroke="${K}">`).replace(/class="ca"/, `stroke="${O}"`).replace(/class="cl"/g, `stroke="${K}" stroke-width="4.5" stroke-linecap="round" fill="none"`).replace(/class="cy"/, `fill="${K}"`).replace(/class="cz" fill="[^"]*"/, 'class="cz"')}</svg>`;
  return {svg, potager, ticket, vibre, pose, PL};
})();
