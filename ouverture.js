/* L'ouverture de Hopdurab, dans l'app et sur le site.
   La goutte saute trois fois : « Hop », « du », « rab ». Chaque rebond fait jaillir une syllabe et un invendu,
   la goutte les attrape au vol, la maison s'allume.
   App : on entre par la porte de la maison. Site : le logo va se poser dans l'en-tête et le rideau se lève.
   Tout est dessiné par draw(t), t en millisecondes : la même image à chaque fois, quel que soit l'appareil. */
window.Ouverture = (() => {
  const K = '#123a2a', P = '#dcebc4', Y = '#ffb9c8', NIGHT = '#0d211a', FONT = 'Urbanist,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,system-ui,sans-serif';
  const FOOD = [
    '<path d="M-17 7c2-9 9-14 17-14s15 5 17 14c-4-3-7-3-10-2-2-4-4-6-7-6s-5 2-7 6c-3-1-6-1-10 2z" fill="#e0922f"/><path d="M-7 4c1-4 4-6 7-6s6 2 7 6" fill="none" stroke="#a9651f" stroke-width="2" stroke-linecap="round"/>',
    '<path d="M0-16L14 12Q0 17-14 12z" fill="#f2c25a"/><path d="M-14 12Q0 17 14 12l-1.6-3.4Q0 13-12.4 8.6z" fill="#c9752a"/><circle cy="-3" r="2.7" fill="#c8372d"/><circle cx="-4" cy="6" r="2.7" fill="#c8372d"/><circle cx="5" cy="7" r="2.3" fill="#c8372d"/>',
    '<circle cx="-4" cy="3" r="11" fill="#e34b3a"/><circle cx="4" cy="3" r="11" fill="#d43d2e"/><path d="M0-7q1-6 6-8" stroke="#6b4423" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M2-11q6-4 10 1-6 3-10-1z" fill="#4f9a3a"/>'
  ].map(s => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -22 44 44" width="264" height="264">' + s + '</svg>'); return i; });
  /* Le logo, dans son carré de 96 : la goutte va de y=12.6 à y=83, la porte est en (48, 66) */
  const DROP = new Path2D('M45.6 15.2Q48 11.6 50.4 15.2L66 38Q73 49 73 58A25 25 0 0 1 23 58Q23 49 30 38Z'), SHINE = new Path2D('M33 36q-4 6-5 12');
  const ROOF = new Path2D('M34.5 55L47.9 43.2 61.3 55z'), DOOR = new Path2D('M45 70.2V65.2a3 3 0 0 1 6 0V70.2z');
  const HOUSE = new Path2D('M53.4 44.6h3.6v7h-3.6zM39 59.2h18a1.2 1.2 0 0 1 1.2 1.2v8.4a1.2 1.2 0 0 1-1.2 1.2h-18a1.2 1.2 0 0 1-1.2-1.2v-8.4a1.2 1.2 0 0 1 1.2-1.2z');
  [37.4, 42.6, 47.9, 53.2, 58.4].forEach(x => { const c = new Path2D(); c.arc(x, 55.2, 2.9, 0, 7); HOUSE.addPath(c); });
  const DH = 70.4;

  const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, p) => a + (b - a) * p, seg = (t, a, d) => cl((t - a) / d);
  const out3 = p => 1 - (1 - p) ** 3, out5 = p => 1 - (1 - p) ** 5, io = p => p < .5 ? 16 * p ** 5 : 1 - (-2 * p + 2) ** 5 / 2;
  /* Ressort amorti : part de 0, dépasse un peu 1, se pose */
  const spring = (ms, f = 11, d = 7) => ms <= 0 ? 0 : 1 - Math.exp(-d * ms / 1000) * Math.cos(f * ms / 1000 * 1.6);
  const rnd = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const shade = (a, b, p) => { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], p))).join()})`; };

  /* Le temps de chaque moment */
  const T1 = 380, T2 = 690, T3 = 1000, T4 = 1580, HOLD = 2120, HOPS = [T1, T2, T3], WORD = 'Hopdurab', SYL = [[0, 3], [3, 5], [5, 8]];

  function scene(cv, kind, o) {
    const g = cv.getContext('2d'), site = kind === 'site', END = HOLD + (site ? 980 : 760);
    const dark = o.dark, bg0 = dark ? NIGHT : P, col0 = dark ? P : K;
    let W, H, R, fs, LX, base, word, small, big, home, brand = null;

    function size() {
      W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
      R = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H)));
      cv.width = Math.round(W * R); cv.height = Math.round(H * R);
      fs = site ? Math.min(W * .17, H * .27, 200) : Math.min(W * .195, H * .16, 118);
      g.font = `600 ${fs}px ${FONT}`;
      /* Une position par lettre, avec le crénage de la police */
      LX = [...WORD].map((c, i) => g.measureText(WORD.slice(0, i + 1)).width - g.measureText(c).width - i * fs * .02);
      word = LX[7] + g.measureText('b').width; small = fs * .66;
      if (site) {
        big = fs * 1.02; base = H * .5 + fs * .36;
        home = {x:W / 2 - (word + fs * .24 + big * 50 / DH) / 2 + big * 25 / DH, y:base + fs * .06};
      } else {
        big = Math.min(W * .4, H * .24, 210);
        const top = (H - big - fs * 1.12) / 2; base = top + big + fs * 1.0; home = {x:W / 2, y:top + big};
      }
    }
    const sylX = k => { const [a, b] = SYL[k], r = b < 8 ? LX[b] : word; return W / 2 - word / 2 + (LX[a] + r) / 2; };
    /* Le mot se pousse à droite quand la goutte vient se poser à gauche (site) */
    const wordX = t => W / 2 - word / 2 + (site ? (big * 50 / DH + fs * .24) / 2 * spring(t - T4 + 330, 6, 7) : 0);

    /* Où est la goutte, sa taille, et sa vitesse pour l'étirer */
    function drop(t) {
      if (t < T1) { const p = seg(t, 40, T1 - 40); return {x:sylX(0), y:mix(-fs * .3, base, p * p), h:small, v:p * 1.5, r:0}; }
      for (let k = 0; k < 2; k++) if (t < HOPS[k + 1]) {
        const p = seg(t, HOPS[k], HOPS[k + 1] - HOPS[k]);
        return {x:mix(sylX(k), sylX(k + 1), p), y:base - Math.min(fs * 1.75, base - small * 1.4) * 4 * p * (1 - p), h:small, v:Math.abs(1 - 2 * p), r:(p < .5 ? 1 : -1) * Math.abs(1 - 2 * p) * .2};
      }
      if (t < T4) {
        const p = seg(t, T3, T4 - T3), up = site ? Math.min(fs * 2.1, base - big * 1.3) : fs * 1.1, x0 = sylX(2);
        return {x:mix(x0, home.x, site ? 1 - (1 - p) ** 1.9 : out3(p)), y:mix(base, home.y, p) - up * 4 * p * (1 - p) * (site ? 1 : 1.15), h:mix(small, big, out3(p)), v:Math.abs(1 - 2 * p), r:(site ? -1 : -.8) * Math.sin(p * Math.PI * 2) * (site ? .3 : .22)};
      }
      return {x:home.x, y:home.y, h:big, v:0, r:0};
    }
    /* Écrasée à l'impact, puis elle vibre */
    const squash = t => { let s = 0; for (const [a, k] of [[T1, .5], [T2, .42], [T3, .5], [T4, .34]]) if (t >= a) { const m = t - a; s = k * Math.exp(-m / (a === T4 ? 150 : 62)) * Math.cos(m / (a === T4 ? 48 : 40)); } if (t < T3 && t > T3 - 40) s = 0; return s; };
    const MEET = [T3 + 210, T3 + 320, T3 + 430];

    function logo(d, sx, sy, col, inner, hp, door, hole) {
      const s = d.h / DH;
      g.save(); g.translate(d.x, d.y); g.rotate(d.r || 0); g.scale(s * sx, s * sy); g.translate(-48, -83);
      g.fillStyle = col; g.fill(DROP);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.lineCap = 'round'; g.stroke(SHINE);
      if (hp > 0) {
        g.translate(48, 70); g.scale(hp, hp); g.translate(-48, -70);
        g.fillStyle = g.strokeStyle = inner; g.lineWidth = 2; g.lineJoin = 'round'; g.fill(ROOF); g.stroke(ROOF); g.fill(HOUSE);
        if (hole > 0) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = hole; g.fill(DOOR); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - hole; }
        g.fillStyle = shade(P, Y, door); if (hole < 1) g.fill(DOOR);
      }
      g.restore();
    }

    /* L'éclaboussure : deux vagues, rose puis vert profond, qui partent du premier rebond */
    function flood(t) {
      const cx = sylX(0), cy = base, far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.16;
      [[Y, 0, 560], [K, 75, 600]].forEach(([c, d, len], i) => {
        const p = seg(t, T1 + d, len); if (!p) return;
        g.fillStyle = c; if (p === 1) { g.fillRect(0, 0, W, H); return; }
        const r = far * (1 - (1 - p) ** 2.6), w = (1 - p) * .16; g.beginPath();
        for (let a = 0; a <= 72; a++) { const u = a / 72 * Math.PI * 2, q = r * (1 + w * (Math.sin(u * 5 + i * 2 + p * 5) * .5 + Math.sin(u * 3 - p * 7 + i) * .5)); g.lineTo(cx + Math.cos(u) * q, cy + Math.sin(u) * q); }
        g.closePath(); g.fill();
      });
    }

    function letters(t, col) {
      const x0 = wordX(t);
      g.font = `600 ${fs}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = col;
      SYL.forEach(([a, b], k) => {
        const mid = (a + b - 1) / 2;
        for (let i = a; i < b; i++) {
          const m = t - HOPS[k] - 35 - Math.abs(i - mid) * 34; if (m <= 0) continue;
          let y = (1 - spring(m, 10, 8.5)) * fs * 1.12, st = 1 + .22 * Math.exp(-m / 110) * Math.sin(m / 45);
          /* Les lettres déjà sorties sentent les rebonds suivants */
          for (const q of [T2, T3]) if (q > HOPS[k]) { const n = t - q - Math.abs(sylX(HOPS.indexOf(q)) - x0 - LX[i]) / fs * 34; if (n > 0) y -= fs * .11 * Math.exp(-n / 120) * Math.sin(n / 48); }
          if (t > T4) { const n = t - T4 - (site ? i * 30 : Math.abs(i - 3.5) * 26); if (n > 0) y += (site ? -1 : 1) * fs * .09 * Math.exp(-n / 130) * Math.sin(n / 50); }
          const grow = fs * 1.12 - y, w = LX[i];
          g.save();
          /* Chaque lettre sort de sa fente dans le sol */
          if (m < 260) { g.beginPath(); g.rect(x0 + w - fs * .2, base - fs * 2, fs * 1.2, fs * 2 + fs * .24); g.clip(); }
          if (grow > 0) { g.translate(x0 + w, base + y); g.scale(1, st); g.fillText(WORD[i], 0, 0); }
          g.restore();
        }
      });
    }

    /* Ronds dans l'eau et gouttelettes à chaque rebond */
    function splash(t) {
      [...HOPS, T4].forEach((a, k) => {
        const m = t - a; if (m < 0 || m > 760) return;
        const x = k < 3 ? sylX(k) : home.x, y = k < 3 ? base : home.y, big2 = k === 3 ? 1.5 : 1;
        for (let j = 0; j < 2; j++) {
          const p = seg(m, j * 90, 560); if (!p || p === 1) continue;
          g.globalAlpha = (1 - p) * .55; g.strokeStyle = j ? Y : P; g.lineWidth = Math.max(1, fs * .035 * (1 - p));
          g.beginPath(); g.ellipse(x, y + fs * .03, fs * big2 * mix(.2, 1.25 + j * .3, out3(p)), fs * big2 * mix(.04, .2, out3(p)), 0, 0, 7); g.stroke();
        }
        g.globalAlpha = 1;
        for (let j = 0; j < 11; j++) {
          const s = k * 20 + j, life = 380 + rnd(s) * 300, p = m / life; if (p >= 1) continue;
          const vx = (rnd(s + .3) - .5) * fs * 3.6 * big2, vy = -(1.6 + rnd(s + .6) * 2.2) * fs * big2, q = m / 1000 * 2.1;
          g.fillStyle = j % 3 ? P : Y; g.beginPath(); g.arc(x + vx * q, y + vy * q + fs * 3.4 * q * q, fs * (.022 + rnd(s + .9) * .05) * (1 - p) * big2, 0, 7); g.fill();
        }
      });
    }

    /* Un invendu saute de chaque syllabe, la goutte l'attrape en plein vol */
    function foods(t) {
      FOOD.forEach((im, k) => {
        const a = HOPS[k] + (k === 2 ? 20 : 70), b = MEET[k], p = seg(t, a, b - a); if (p <= 0 || p >= 1 || !im.complete || !im.naturalWidth) return;
        const d = drop(b), ty = d.y - d.h * .42, sx = sylX(k) + (k - 1) * fs * .1, sy = base - fs * .35, q = out3(p) * .55 + p * .45;
        const side = [-1, .25, 1][k] * fs * (site ? .5 : .75), cx = mix(sx, d.x, .35) + side, cy = Math.max(Math.min(sy, ty) - fs * (site ? 1.15 : 1.5), -fs * .2);
        const u = 1 - q, x = u * u * sx + 2 * u * q * cx + q * q * d.x, y = u * u * sy + 2 * u * q * cy + q * q * ty;
        const sc = fs * 1.02 * (spring(t - a, 9, 9)) * (p > .82 ? mix(1, .12, (p - .82) / .18) : 1);
        g.save(); g.translate(x, y); g.rotate((k % 2 ? -1 : 1) * p * 5.2); g.drawImage(im, -sc / 2, -sc / 2, sc, sc); g.restore();
      });
    }

    function stage(t, hole) {
      const d = drop(t), q = squash(t), v = t < T4 ? d.v * .2 : 0;
      let gulp = 0; MEET.forEach(m => { const n = t - m; if (n > 0) gulp += .15 * Math.exp(-n / 90) * Math.cos(n / 55); });
      const sy = (1 + v) * (1 - q) * (1 + gulp), sx = 1 / (1 + v) * (1 + q * .85) * (1 + gulp);
      const lit = seg(t, T4 + 190, 260), glow = lit * (site ? 1 - seg(t, HOLD - 240, 230) : 1), hp = t < T4 - 60 ? 0 : spring(t - T4 + 60, 9, 8.5);
      if (glow) { const c = {x:d.x, y:d.y - d.h * 17 / DH}, r = d.h * mix(.3, 1.5, out3(lit)), gr = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, r); gr.addColorStop(0, `rgba(74,150,108,${0.5 * glow})`); gr.addColorStop(1, 'rgba(74,150,108,0)'); g.fillStyle = gr; g.fillRect(c.x - r, c.y - r, r * 2, r * 2); }
      letters(t, P); splash(t); foods(t);
      logo(d, sx, sy, t < T1 ? col0 : P, K, hp, lit, hole);
    }

    /* App : la caméra plonge dans la porte, l'app est derrière */
    function dive(t) {
      const p = seg(t, HOLD, END - HOLD), s = big / DH, dx = home.x, dy = home.y - 16.6 * s;
      const back = Math.sin(seg(p, 0, .24) * Math.PI) * .06, z = seg(p, .14, .86), cam = z ** 1.75, max = Math.max(W / (4.6 * s), H / (5.4 * s)) * 1.25;
      const S = Math.exp(Math.log(max) * cam) * (1 - back), go = out3(cl(z * 1.25));
      g.fillStyle = K; g.fillRect(0, 0, W, H);
      g.save(); g.translate(mix(dx, W / 2, go), mix(dy, H / 2, go)); g.scale(S, S); g.translate(-dx, -dy);
      stage(t, seg(p, .1, .34)); g.restore();
    }

    /* Site : le logo rejoint l'en-tête, le rideau se lève comme une vague */
    function edge(p, amp, ph) {
      const y = mix(H * 1.12, -H * .16, p), b = Math.sin(p * Math.PI) * amp;
      const c = new Path2D(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, y);
      for (let i = 24; i >= 0; i--) { const u = i / 24; c.lineTo(u * W, y - b * Math.sin(u * Math.PI) + b * .16 * Math.sin(u * 9 + ph + p * 6)); }
      c.closePath(); return c;
    }
    function lockup(p, col) {
      const f = io(p), s0 = big / DH, br = brand || {ix:W / 2 - 20, iy:-80, iw:40, tx:W / 2, ty:-60, fs:25}, k = br.iw / 96;
      /* L'icône : le carré clair du logo apparaît derrière la goutte pendant le vol */
      const s = mix(s0, k, f), x = mix(home.x - 48 * s0, br.ix, f), y = mix(home.y - 83 * s0, br.iy, f), sq = seg(p, .3, .45);
      const d = {x:x + 48 * s, y:y + 83 * s, h:DH * s};
      if (sq < 1) logo(d, 1, 1, P, K, 1, 1, 0);
      if (sq) {
        /* Les couleurs s'inversent dans un cercle qui part de la maison */
        g.save(); g.beginPath(); g.arc(x + 48 * s, y + 58 * s, 78 * s * out3(sq), 0, 7); g.clip();
        g.translate(x, y); g.scale(s, s); g.fillStyle = P; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 96, 96, 24) : g.rect(0, 0, 96, 96); g.fill();
        g.fillStyle = K; g.fill(DROP); g.fillStyle = g.strokeStyle = P; g.lineWidth = 2; g.lineJoin = 'round'; g.fill(ROOF); g.stroke(ROOF); g.fill(HOUSE); g.fillStyle = K; g.fill(DOOR);
        g.restore();
      }
      const z = mix(fs, br.fs, f) / fs; g.save(); g.translate(mix(wordX(9e3), br.tx, f) + Math.sin(f * Math.PI) * fs * z * .34, mix(base, br.ty, f)); g.scale(z, z);
      g.font = `600 ${fs}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = col; [...WORD].forEach((c, i) => g.fillText(c, LX[i], 0)); g.restore();
    }
    function lift(t) {
      const p = seg(t, HOLD, 860), a = io(seg(t, HOLD + 130, 760)), b = io(seg(t, HOLD + 220, 760)), under = edge(b, H * .2, 1), top = edge(a, H * .26, 0);
      g.clearRect(0, 0, W, H);
      g.fillStyle = Y; g.fill(under); g.fillStyle = K; g.fill(top);
      /* Clair sur le rideau, vert sur la page : la couleur change là où passe la vague */
      g.save(); const rest = new Path2D(); rest.rect(0, 0, W, H); rest.addPath(top); g.clip(rest, 'evenodd'); lockup(p, o.ink || K); g.restore();
      g.save(); g.clip(top); lockup(p, P); g.restore();
    }

    size();
    return {END, size, brand:b => { brand = b; }, draw(t) {
      g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
      if (t >= HOLD) return site ? lift(t) : dive(t);
      g.fillStyle = bg0; g.fillRect(0, 0, W, H); flood(t); stage(t, 0);
    }};
  }

  /* Où est le logo dans l'en-tête du site */
  function brandBox() {
    const a = document.getElementById('brand'), s = a && a.querySelector('svg'), n = s && s.nextSibling; if (!n) return null;
    const r = document.createRange(); r.selectNodeContents(n); const i = s.getBoundingClientRect(), x = r.getBoundingClientRect(), f = parseFloat(getComputedStyle(a).fontSize);
    if (i.bottom < 0 || !i.width) return null;
    const g = document.createElement('canvas').getContext('2d'); g.font = `600 ${f}px ${FONT}`; const m = g.measureText('H');
    return {ix:i.left, iy:i.top, iw:i.width, tx:x.left, fs:f, ty:x.top + (x.height + (m.fontBoundingBoxAscent || f * .95) - (m.fontBoundingBoxDescent || f * .25)) / 2};
  }

  /* Joue l'ouverture dans box. from : pour repartir au milieu (retour dans l'app). */
  function play(box, kind, {from = 0, done = () => {}, leave = () => {}} = {}) {
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; box.replaceChildren(cv);
    /* L'app part du vert de son écran de démarrage, le site suit le mode sombre */
    const dark = kind === 'site' && matchMedia('(prefers-color-scheme: dark)').matches;
    let sc, t = from, last = 0, raf = 0, over = false, left = false, wide = cv.clientWidth;
    const quit = () => { if (over) return; over = true; cancelAnimationFrame(raf); clearTimeout(guard); removeEventListener('resize', fit); done(); };
    const fit = () => { if (sc) { sc.size(); sc.draw(t); } };
    /* Si le téléphone fige la page, l'ouverture ne reste jamais bloquée */
    const guard = setTimeout(quit, 8000);
    function tick(now) {
      if (over) return;
      /* Un à-coup pendant le chargement ralentit l'animation au lieu de la faire sauter */
      t += last ? Math.min(now - last, 34) : 0; last = now;
      if (t >= HOLD && !left) { left = true; leave(); }
      /* La page peut encore bouger pendant la sortie : on vise le logo là où il est vraiment */
      if (left && kind === 'site') { const b = brandBox(), z = cv.getBoundingClientRect(); if (b) { b.ix -= z.left; b.tx -= z.left; b.iy -= z.top; b.ty -= z.top; sc.brand(b); } }
      if (t >= sc.END) return quit();
      /* La barre de défilement qui apparaît change la largeur sans prévenir */
      if (cv.clientWidth !== wide) { wide = cv.clientWidth; sc.size(); }
      sc.draw(t); raf = requestAnimationFrame(tick);
    }
    const go = () => { if (over || sc) return; sc = scene(cv, kind, {dark, ink:kind === 'site' ? getComputedStyle(document.body).color : K}); addEventListener('resize', fit); raf = requestAnimationFrame(tick); };
    /* La police d'abord, sans attendre plus d'une demi-seconde */
    const f = document.fonts && document.fonts.load ? document.fonts.load(`600 80px Urbanist`, WORD).catch(() => {}) : null;
    Promise.race([f, new Promise(ok => setTimeout(ok, 500))]).then(go);
    return {quit, /* Toucher l'écran : on passe directement à la sortie */ skip() { if (t < HOLD) t = HOLD; }};
  }
  return {play, scene, brandBox, HOLD, BACK:T3 - 60};
})();
