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
  /* Le ticket d'une réservation. head : ce qu'on a pris, le commerce ; when : l'heure, en grand ; body : le QR code et le code */
  const ticket = ({head, when, art, tint, body}) => `<div class="tkt"><div class="tkt-k"><div class="tkt-a"><div class="tkt-h">${head}</div><span class="tkt-p" style="--c:${tint}">${art}</span><strong>${when}</strong></div><div class="tkt-q">${body}</div></div><canvas aria-hidden="true"></canvas></div>`;
  /* Il est livré en courant : le panier arrive, le ticket flotte derrière lui, il freine, le ticket passe devant, il saute s'asseoir dessus.
     Un doigt sur le ticket passe l'animation. La suite de la page (rest) apparaît quand il est assis. */
  function livre(box, rest = [], {still = false} = {}) {
    const O = window.Ouverture, card = box && box.querySelector('.tkt-k'), cv = box && box.querySelector('canvas'); if (!O || !card || !cv.getContext) return;
    const g = cv.getContext('2d'), ink = getComputedStyle(cv).color, FIN = 2.75; let food = null, t0 = 0, from = 0, rung = false;
    O.getFood().then(i => { food = i; });
    const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, p) => a + (b - a) * p, so = p => p * p * (3 - 2 * p), pop = (p, s) => p <= 0 ? 0 : p >= 1 ? 1 : 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
    const wob = (t, a, f, d) => t < a ? 0 : Math.sin((t - a) * f) * Math.exp(-(t - a) * d), rnd = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, TC = ['#e56736', ink, '#8fb86a', '#ffc861', '#e2496b'];
    const burst = (t, a, x, y, n, v) => { const m = t - a; if (m <= 0 || m > 1.5) return; for (let i = 0; i < n; i++) { const r = rnd(i + a * 9), an = mix(-2.7, -.45, rnd(i + 31)), s = v * mix(.45, 1, r), d = (1 - Math.exp(-m * 3.4)) / 3.4, p = m / mix(.7, 1.4, rnd(i + 7)); if (p >= 1) continue; g.save(); g.globalAlpha = 1 - so(seg(p, .6, 1)); g.translate(x + Math.cos(an) * s * d, y + Math.sin(an) * s * d + 240 * m * m); g.rotate(m * 8 * (r - .5) + i); const z = mix(4, 9, rnd(i + 77)) * pop(cl(p * 6), 1.7); g.fillStyle = g.strokeStyle = TC[i % 5]; g.beginPath(); if (i % 3) { g.rect(-z / 2, -z / 2, z, z * (i % 2 ? 1 : .55)); g.fill(); } else { g.lineWidth = 2; g.arc(0, 0, z * .62, 0, 7); g.stroke(); } g.restore(); } };
    let W = 0, H = 0, X = 0, Y = 0, w = 0, h = 0;
    const size = () => { const r = Math.min(devicePixelRatio || 1, 3); W = cv.clientWidth; H = cv.clientHeight; X = card.offsetLeft + card.offsetWidth / 2; Y = card.offsetTop; w = card.offsetWidth; h = card.offsetHeight; cv.width = Math.round(W * r); cv.height = Math.round(H * r); g.setTransform(r, 0, 0, r, 0, 0); };
    function draw(t) {
      g.clearRect(0, 0, W, H); const sol = Y + Math.min(h - 60, 234), stop = X + 55, k0 = 112 / w;
      const x = mix(-170, stop, 1 - (1 - seg(t, 0, 1.02)) ** 1.35), r = O.stride(t), br = seg(t, .9, 1.12), fl = seg(t, 1.08, 1.6), pas = 1 - br, gl = 18 * (1 - (1 - br) ** 3);
      if (t < 1.62) {
        g.save(); g.globalAlpha = .16; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x + gl, sol + 4, 62, 4.4, 0, 0, 7); g.fill(); g.restore();
        if (fl < .12) { const f = Math.sin(t * 17); g.save(); g.globalAlpha = 1 - fl / .12; g.strokeStyle = '#e56736'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 62, sol - 90); g.quadraticCurveTo(x - 80, sol - 80 + f * 6, x - 96, sol - 85 + f * 4); g.stroke(); g.restore(); }
        O.basket(g, x + gl, sol + r.dy * .5 * pas, .135, {ink, food, a1:mix(-.5, r.a1, pas), a2:mix(-.25, r.a2, pas), phi:r.phi * pas - .2 * Math.sin(br * Math.PI) + wob(t, 1, 14, 5) * .16, sy:r.sq * pas + br * (1 - .1 * Math.sin(seg(t, 1.3, 1.62) * Math.PI)), lines:t > .15 ? pas : 0});
      } else {
        const j = seg(t, 1.62, 2.12), l = wob(t, 2.12, 17, 6) * .22, calm = seg(t, 2.6, 3.2) * (1 - seg(t, 12, 14));
        O.basket(g, mix(stop + 18, X, so(j)), mix(sol, Y + 3, j) - 520 * j * (1 - j), mix(.135, .112, j), {ink, food, phi:j < 1 ? -.25 * Math.sin(j * Math.PI * 2) : Math.sin((t - 2.6) * 1.9) * .035 * calm, a1:.5 * Math.sin(j * Math.PI), a2:-.5 * Math.sin(j * Math.PI), sy:1 - l, sx:1 + l * .7});
      }
      burst(t, 1.02, stop + 50, sol - 5, 14, 260); burst(t, 2.12, X, Y, 24, 420);
      if (t >= FIN) { if (card.hasAttribute('style')) card.removeAttribute('style'); return; }
      const f = Math.sin(t * 17), p = pop(fl, 1.15), arc = Math.sin(fl * Math.PI);
      card.style.transform = `translate(${mix(x - 134 - X, 0, p)}px,${mix(sol - 85 - (Y + h / 2), 0, p) + (1 - fl) * f * 5 - arc * 60 + wob(t, 2.12, 16, 6) * 9}px) rotate(${mix(-8 + f * 7, 0, p) - arc * 14}deg) scale(${mix(k0, 1, p)})${fl < .05 ? ` skewY(${f * 7}deg)` : ''}`;
    }
    const calme = still || matchMedia('(prefers-reduced-motion:reduce)').matches, fades = [];
    size(); if (calme) from = FIN;
    else { card.style.transform = 'translateX(-200vw)'; rest.filter(Boolean).forEach(e => e.animate && fades.push(e.animate([{opacity:0, transform:'translateY(18px)'}, {opacity:1, transform:'none'}], {duration:380, delay:1750, easing:'cubic-bezier(.2,.8,.2,1)', fill:'backwards'}))); }
    box.addEventListener('pointerdown', () => { if (!t0 || from) return; const t = (performance.now() - t0) / 1000; if (t < FIN) { from = FIN - t; fades.forEach(a => a.finish()); } });
    const tick = now => {
      if (!box.isConnected) return; if (!t0) t0 = now; if (cv.clientWidth !== W || cv.clientHeight !== H) size();
      const t = Math.max(0, now - t0) / 1000 + from; draw(t);
      if (!rung && !calme && t > 2.12) { rung = true; try { navigator.vibrate && navigator.vibrate([18, 40, 30]); } catch (e) {} }
      if (t < 14.2 && !(calme && food && t > FIN + .5)) requestAnimationFrame(tick);
    };
    /* Le panneau finit d'abord de glisser à l'écran */
    setTimeout(() => requestAnimationFrame(tick), calme ? 0 : 180);
  }
  /* Le panier posé dans un autre dessin, toujours le foncé : les jardins sont clairs. Hauteur S, pieds en (x, y) */
  const pose = (m, x, y, S) => `<svg x="${x - S * .59}" y="${y - S}" width="${S * 1.18}" height="${S}" viewBox="0 0 600 508" class="crt c-${m}"><g class="cj"><image href="${IMGS[0]}" width="600" height="508"/></g></svg>`;
  /* Un dessin enregistré comme image ne va pas chercher ses fichiers : on glisse le panier dedans */
  const dedans = async s => { const b = await (await fetch(IMGS[0])).blob(), d = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); return s.split(IMGS[0]).join(d); };
  return {svg, potager, ticket, livre, pose, dedans, PL};
})();
