/* L'ouverture de Hopdurab, dans l'app et sur le site.
   La carotte saute trois fois : « Hop », « du », « rab ». Chaque rebond fait jaillir une syllabe et un invendu,
   puis elle se plante entre « hop » et « durab » : c'est le point d'exclamation.
   App : on entre par le point de la carotte. Site : le nom va se poser dans l'en-tête et le rideau se lève.
   Tout est dessiné par draw(t), t en millisecondes : la même image à chaque fois, quel que soit l'appareil. */
window.Ouverture = (() => {
  const K = '#123a2a', P = '#dcebc4', Y = '#ffb9c8', NIGHT = '#0d211a';
  const FOOD = [
    '<path d="M-17 7c2-9 9-14 17-14s15 5 17 14c-4-3-7-3-10-2-2-4-4-6-7-6s-5 2-7 6c-3-1-6-1-10 2z" fill="#e0922f"/><path d="M-7 4c1-4 4-6 7-6s6 2 7 6" fill="none" stroke="#a9651f" stroke-width="2" stroke-linecap="round"/>',
    '<path d="M0-16L14 12Q0 17-14 12z" fill="#f2c25a"/><path d="M-14 12Q0 17 14 12l-1.6-3.4Q0 13-12.4 8.6z" fill="#c9752a"/><circle cy="-3" r="2.7" fill="#c8372d"/><circle cx="-4" cy="6" r="2.7" fill="#c8372d"/><circle cx="5" cy="7" r="2.3" fill="#c8372d"/>',
    '<circle cx="-4" cy="3" r="11" fill="#e34b3a"/><circle cx="4" cy="3" r="11" fill="#d43d2e"/><path d="M0-7q1-6 6-8" stroke="#6b4423" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M2-11q6-4 10 1-6 3-10-1z" fill="#4f9a3a"/>'
  ].map(s => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -22 44 44" width="264" height="264">' + s + '</svg>'); return i; });
  /* La carotte, dans son carré de 200, penchée de 9 degrés : PX, PY est le bas de son point, DH sa hauteur */
  const O = '#f07a2c', BODY = new Path2D('M70 66C70 48 84 44 100 44S130 48 130 66C130 92 118 124 109 138Q100 150 91 138C82 124 70 92 70 66z'), LEAF = new Path2D('M100 52C84 34 82 20 88 8M100 52C99 32 102 16 112 6M100 52C108 38 118 30 130 28'), LINE = new Path2D('M71 74h22M128 88h-18M80 104h14'), TILT = Math.PI / 20, PX = 88.6, PY = 189.1, DOT = {x:88.6, y:172.1, r:17}, DH = 192;
  /* Les lettres en tracés (100 par cadratin) avec leur place, et le trou où vient la carotte. Mêmes mesures que MARK dans site/art.js. */
  const GL = [["M12.2 0Q7.8 0 5.2 -2.7Q2.7 -5.3 2.7 -9.2V-67.1Q2.7 -71.3 5.2 -74.2Q7.8 -77.1 12.5 -77.1Q17.1 -77.1 19.5 -74.2Q21.8 -71.3 21.8 -67V-37.1H23.6Q23.6 -42.8 25.7 -46.1Q27.7 -49.4 31 -50.9Q34.2 -52.3 37.6 -52.3Q43.6 -52.3 46.8 -49.4Q49.9 -46.4 51.1 -41.5Q52.2 -36.6 52.2 -30.8V-9.2Q52.2 -5.1 49.6 -2.6Q46.9 0 42.5 0Q38 0 35.4 -2.6Q32.8 -5.1 32.8 -9.2V-26.9Q32.8 -30.5 31.4 -32.5Q30 -34.5 27.3 -34.5Q24.6 -34.5 23.2 -32.3Q21.8 -30.1 21.8 -26.7V-9.2Q21.8 -5.3 19.2 -2.7Q16.7 0 12.2 0Z",0],["M27.9 0.2Q16.2 0.2 9.2 -6.8Q2.3 -13.7 2.3 -26.4Q2.3 -34.2 5.5 -40.1Q8.7 -46 14.5 -49.4Q20.2 -52.7 27.9 -52.7Q36.5 -52.7 42.2 -49.4Q47.9 -46 50.8 -40.1Q53.6 -34.2 53.6 -26.4Q53.6 -13.7 47.2 -6.8Q40.9 0.2 27.9 0.2ZM14.2 -28.1Q14.2 -25 17.3 -23.8Q20.4 -22.5 27.9 -22.5Q35.4 -22.5 38.5 -23.8Q41.6 -25 41.6 -28.1Q41.6 -31.1 38.5 -32.3Q35.4 -33.5 27.9 -33.5Q20.4 -33.5 17.3 -32.3Q14.2 -31.1 14.2 -28.1Z",54.7],["M38.1 0Q32.6 0 29 -3.4Q25.3 -6.8 24.3 -12.2H22.5V10.8Q22.5 14.9 20.2 17.8Q17.9 20.6 13.2 20.6Q8.7 20.6 6.3 17.8Q3.8 14.9 3.8 10.6V-26.8Q3.8 -31.8 3.5 -35.2Q3.1 -38.7 2.8 -41.5Q2.4 -45.7 4.5 -48.7Q6.6 -51.6 11.3 -52.2Q17.4 -53 20 -50Q22.5 -47.1 22.5 -40.9V-36.1L22.9 -36Q23.4 -39.9 25.2 -43.7Q27.1 -47.4 30.5 -49.9Q33.9 -52.3 39.1 -52.3Q47.8 -52.3 52.1 -45.4Q56.3 -38.4 56.3 -26.8Q56.3 0 38.1 0ZM22.1 -27Q22.1 -25.4 22.5 -24.5Q23.1 -22.6 25.1 -21.8Q27 -20.9 30.9 -20.9Q35.9 -20.9 37.8 -22.4Q39.6 -23.9 39.6 -27Q39.6 -30.2 37.8 -31.7Q36 -33.1 31 -33.1Q27 -33.1 25.1 -32.2Q23.1 -31.4 22.5 -29.5Q22.1 -28.6 22.1 -27Z",110.5],["M20.5 0Q2.3 0 2.3 -26.8Q2.3 -38.4 6.8 -45.4Q11.3 -52.3 20.3 -52.3Q25.2 -52.3 28.2 -50.3Q31.3 -48.3 33.1 -44.9Q34.8 -41.4 35.6 -36.9L35.9 -37V-67.3Q35.9 -71.4 38.4 -74.2Q40.8 -77.1 45.5 -77.1Q50.1 -77.1 52.4 -74.2Q54.6 -71.4 54.6 -67.1V-22.1Q54.6 -18.7 55.2 -15.8Q55.7 -13 56 -10.2Q56.3 -6.4 54.5 -3.7Q52.6 -0.9 47.9 -0.1Q41.8 0.9 38.9 -2.2Q35.9 -5.3 35.9 -11.4V-15.1H34Q34 -7.8 30.4 -3.9Q26.7 0 20.5 0ZM19 -27.7Q19 -24.6 20.9 -23.1Q22.8 -21.6 27.7 -21.6Q32.7 -21.6 34.6 -23.1Q36.5 -24.6 36.5 -27.7Q36.5 -30.9 34.7 -32.4Q32.8 -33.8 27.8 -33.8Q22.8 -33.8 20.9 -32.4Q19 -30.9 19 -27.7Z",169.1],["M18.7 0Q11.7 0 7.3 -5.3Q2.9 -10.6 2.8 -20.2L2.7 -43.3Q2.7 -47.6 5.3 -50Q8 -52.5 12.6 -52.5Q17 -52.5 19.7 -50Q22.4 -47.6 22.4 -43.3V-22.4Q22.4 -14.9 28.3 -14.9Q31.2 -14.9 32.2 -17.1Q33.2 -19.2 33.2 -22.6V-43.3Q33.2 -47.2 35.9 -49.9Q38.6 -52.5 42.9 -52.5Q47.4 -52.5 49.9 -49.9Q52.3 -47.2 52.3 -43.3V-10.5Q52.3 -5.7 50.2 -2.9Q48 0 43.2 0Q38.5 0 35.9 -2.9Q33.2 -5.7 33.2 -10.5V-12.2H31.4Q31.4 -6.4 28 -3.2Q24.5 0 18.7 0Z",227.2],["M12.6 0Q7.9 0 5.3 -2.7Q2.7 -5.4 2.7 -9.5V-42.3Q2.7 -46.6 5.3 -49.5Q7.9 -52.3 12.6 -52.3Q17.3 -52.3 19.8 -49.5Q22.3 -46.6 22.3 -42.5V-40.4H24.2Q24.6 -45.7 28.2 -49.1Q31.8 -52.5 36.7 -52.5Q41.6 -52.5 44.5 -49.5Q47.3 -46.5 47.3 -41.5Q47.3 -36.8 44.6 -33.7Q41.9 -30.6 37.7 -30.6Q34.2 -30.6 31.9 -32.2Q29.5 -33.9 28.4 -36.1Q25.2 -36.5 23.8 -35.5Q22.3 -34.4 22.3 -31.3V-9.5Q22.3 -5.4 19.8 -2.7Q17.3 0 12.6 0Z",282.0],["M17.5 0Q10.1 0 6 -4Q1.8 -8 1.8 -15.2Q1.8 -22.4 6.6 -25.7Q11.4 -28.9 18.9 -28.9Q23.3 -28.9 26.9 -28.3Q30.5 -27.7 33.4 -26.6H33.7V-28.1Q33.7 -30.4 32 -31.8Q30.3 -33.1 27.7 -33Q25.2 -33 23.5 -32.7Q21.7 -32.4 19.1 -31.7Q14.3 -30.5 10.8 -31.9Q7.3 -33.3 6 -37.4Q4.8 -41.7 6.6 -44.6Q8.3 -47.5 11.9 -49.1Q15 -50.6 18.9 -51.6Q22.7 -52.6 27.2 -52.6Q40.3 -52.6 46.5 -46.2Q52.6 -39.9 52.6 -25V-9.5Q52.6 -5.4 50.1 -2.7Q47.6 0 43.2 0Q38.4 0 36.1 -2.7Q33.7 -5.4 33.7 -9.3V-11.6H31.7Q31.7 -9 30.8 -6.3Q29.8 -3.6 26.9 -1.8Q23.9 0 17.5 0ZM18.5 -21.9Q18.5 -20.2 19.8 -19.5Q21 -18.8 25.2 -18.8Q29 -18.8 30.5 -19.5Q32 -20.2 32 -21.9Q32 -23.5 30.5 -24.1Q29 -24.8 25.2 -24.8Q21 -24.8 19.8 -24.1Q18.5 -23.5 18.5 -21.9Z",330.2],["M37.4 0Q32.4 0 29.4 -2.1Q26.3 -4.2 24.9 -7.7Q23.5 -11.1 23.3 -15.1H21.4V-9.5Q21.4 -5.4 18.9 -2.7Q16.4 0 12 0Q7.4 0 5.1 -2.7Q2.7 -5.4 2.7 -9.5V-67.1Q2.7 -71.4 5 -74.2Q7.3 -77.1 12 -77.1Q16.7 -77.1 19.1 -74.2Q21.4 -71.4 21.4 -67.3V-37L21.8 -36.9Q22.8 -41.1 24.4 -44.6Q25.9 -48.1 29 -50.2Q32.1 -52.3 37.6 -52.3Q46.1 -52.3 50.6 -45.4Q55.1 -38.4 55.1 -26.8Q55.1 -13.5 50.5 -6.8Q46 0 37.4 0ZM21.2 -27.6Q21.2 -27.1 21.2 -26.7Q21.3 -26.2 21.4 -25.7Q21.9 -23.6 23.9 -22.6Q25.8 -21.5 30 -21.5Q35 -21.5 36.9 -23Q38.7 -24.5 38.7 -27.6Q38.7 -30.8 36.9 -32.3Q35.1 -33.8 30.1 -33.8Q25.8 -33.8 23.9 -32.8Q21.9 -31.7 21.4 -29.5Q21.3 -29.1 21.2 -28.7Q21.2 -28.2 21.2 -27.6Z",385.3]].map(([d, x]) => ({p:new Path2D(d), x})), LEN = 442.20, HOPW = 169.1, GAP = 49.5, SC = 0.54167, VB = [-4, -106, 499.7, 132];

  const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, p) => a + (b - a) * p, seg = (t, a, d) => cl((t - a) / d);
  const out3 = p => 1 - (1 - p) ** 3, out5 = p => 1 - (1 - p) ** 5, io = p => p < .5 ? 16 * p ** 5 : 1 - (-2 * p + 2) ** 5 / 2;
  /* Ressort amorti : part de 0, dépasse un peu 1, se pose */
  const spring = (ms, f = 11, d = 7) => ms <= 0 ? 0 : 1 - Math.exp(-d * ms / 1000) * Math.cos(f * ms / 1000 * 1.6);
  const rnd = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const shade = (a, b, p) => { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], p))).join()})`; };

  /* Le temps de chaque moment */
  const T1 = 380, T2 = 690, T3 = 1000, T4 = 1580, HOLD = 2120, HOPS = [T1, T2, T3], SYL = [[0, 3], [3, 5], [5, 8]];

  function scene(cv, kind, o) {
    const g = cv.getContext('2d'), site = kind === 'site', END = HOLD + (site ? 980 : 760);
    const dark = o.dark, bg0 = dark ? NIGHT : P, col0 = dark ? P : K;
    let W, H, R, fs, LX, base, word, small, big, home, brand = null;

    function size() {
      W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
      R = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H)));
      cv.width = Math.round(W * R); cv.height = Math.round(H * R);
      fs = site ? Math.min(W * .16, H * .27, 190) : Math.min(W * .172, H * .16, 118);
      LX = GL.map(l => l.x * fs / 100); word = LEN * fs / 100; small = fs * .74; big = fs * 1.04; base = H * .5 + fs * .3;
      home = {x:W / 2 - (LEN + GAP) * fs / 200 + (HOPW + 1 + (PX - 62) * SC) * fs / 100, y:base + (1 + (PY - 192) * SC) * fs / 100};
    }
    const sylX = k => { const [a, b] = SYL[k], r = b < 8 ? LX[b] : word; return W / 2 - word / 2 + (LX[a] + r) / 2; };
    /* « hop » et « durab » s'écartent quand la carotte vient se planter entre les deux */
    const wordX = (t, i) => W / 2 - word / 2 + (i > 2 ? .5 : -.5) * GAP * fs / 100 * spring(t - T4 + 330, 6, 7);

    /* Où est la goutte, sa taille, et sa vitesse pour l'étirer */
    function drop(t) {
      if (t < T1) { const p = seg(t, 40, T1 - 40); return {x:sylX(0), y:mix(-fs * .3, base, p * p), h:small, v:p * 1.5, r:0}; }
      for (let k = 0; k < 2; k++) if (t < HOPS[k + 1]) {
        const p = seg(t, HOPS[k], HOPS[k + 1] - HOPS[k]);
        return {x:mix(sylX(k), sylX(k + 1), p), y:base - Math.min(fs * 1.75, base - small * 1.4) * 4 * p * (1 - p), h:small, v:Math.abs(1 - 2 * p), r:(p < .5 ? 1 : -1) * Math.abs(1 - 2 * p) * .2};
      }
      if (t < T4) {
        const p = seg(t, T3, T4 - T3), up = Math.min(fs * 2.1, base - big * 1.3), x0 = sylX(2);
        return {x:mix(x0, home.x, 1 - (1 - p) ** 1.9), y:mix(base, home.y, p) - up * 4 * p * (1 - p), h:mix(small, big, out3(p)), v:Math.abs(1 - 2 * p), r:-Math.PI * 2 * io(cl(p * 1.12))};
      }
      return {x:home.x, y:home.y, h:big, v:0, r:0};
    }
    /* Écrasée à l'impact, puis elle vibre */
    const squash = t => { let s = 0; for (const [a, k] of [[T1, .5], [T2, .42], [T3, .5], [T4, .34]]) if (t >= a) { const m = t - a; s = k * Math.exp(-m / (a === T4 ? 150 : 62)) * Math.cos(m / (a === T4 ? 48 : 40)); } if (t < T3 && t > T3 - 40) s = 0; return s; };
    const MEET = [T3 + 210, T3 + 320, T3 + 430];

    /* leaf : couleur des feuilles, line : couleur des stries, hole : le point devient un trou */
    function logo(d, sx, sy, leaf, line, hole) {
      const s = d.h / DH;
      g.save(); g.translate(d.x, d.y); g.scale(sx, sy);
      /* Elle tourne autour de son milieu, elle s'écrase sur son point */
      g.translate(0, -d.h / 2); g.rotate(d.r || 0); g.translate(0, d.h / 2);
      g.scale(s, s); g.translate(-PX, -PY); g.translate(100, 100); g.rotate(TILT); g.translate(-100, -100);
      g.lineCap = 'round'; g.lineWidth = 12; g.strokeStyle = leaf; g.stroke(LEAF);
      g.fillStyle = O; g.fill(BODY); g.lineWidth = 6.5; g.strokeStyle = line; g.stroke(LINE);
      g.beginPath(); g.arc(100, 173, 17, 0, 7);
      if (hole > 0) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = hole; g.fill(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - hole; }
      if (!(hole >= 1)) g.fill();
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
      g.fillStyle = col;
      SYL.forEach(([a, b], k) => {
        const mid = (a + b - 1) / 2;
        for (let i = a; i < b; i++) {
          const m = t - HOPS[k] - 35 - Math.abs(i - mid) * 34, x0 = wordX(t, i); if (m <= 0) continue;
          let y = (1 - spring(m, 10, 8.5)) * fs * 1.12, st = 1 + .22 * Math.exp(-m / 110) * Math.sin(m / 45);
          /* Les lettres déjà sorties sentent les rebonds suivants */
          for (const q of [T2, T3]) if (q > HOPS[k]) { const n = t - q - Math.abs(sylX(HOPS.indexOf(q)) - x0 - LX[i]) / fs * 34; if (n > 0) y -= fs * .11 * Math.exp(-n / 120) * Math.sin(n / 48); }
          if (t > T4) { const n = t - T4 - Math.abs(i - 2.5) * 28; if (n > 0) y -= fs * .09 * Math.exp(-n / 130) * Math.sin(n / 50); }
          const grow = fs * 1.12 - y, w = LX[i];
          g.save();
          /* Chaque lettre sort de sa fente dans le sol */
          if (m < 260) { g.beginPath(); g.rect(x0 + w - fs * .2, base - fs * 2, fs * 1.2, fs * 2 + fs * .27); g.clip(); }
          if (grow > 0) { g.translate(x0 + w, base + y); g.scale(fs / 100, st * fs / 100); g.fill(GL[i].p); }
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
          g.fillStyle = [P, Y, O][j % 3]; g.beginPath(); g.arc(x + vx * q, y + vy * q + fs * 3.4 * q * q, fs * (.022 + rnd(s + .9) * .05) * (1 - p) * big2, 0, 7); g.fill();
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
      const lit = seg(t, T4 + 190, 260), glow = lit * (site ? 1 - seg(t, HOLD - 240, 230) : 1), ground = t < T1 ? bg0 : K;
      if (glow) { const c = {x:d.x, y:d.y - d.h * .45}, r = d.h * mix(.3, 1.5, out3(lit)), gr = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, r); gr.addColorStop(0, `rgba(74,150,108,${0.5 * glow})`); gr.addColorStop(1, 'rgba(74,150,108,0)'); g.fillStyle = gr; g.fillRect(c.x - r, c.y - r, r * 2, r * 2); }
      letters(t, P); splash(t); foods(t);
      logo(d, sx, sy, t < T1 ? col0 : P, ground, hole);
    }

    /* App : la caméra plonge dans le point de la carotte, l'app est derrière */
    function dive(t) {
      const p = seg(t, HOLD, END - HOLD), s = big / DH, dx = home.x, dy = home.y - (PY - DOT.y) * s;
      const back = Math.sin(seg(p, 0, .24) * Math.PI) * .06, z = seg(p, .14, .86), cam = z ** 1.75, max = Math.hypot(W, H) / 2 / (DOT.r * s) * 1.12;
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
    /* Tout le nom rétrécit d'un bloc jusqu'à sa place dans l'en-tête */
    function lockup(p, col, line) {
      const f = io(p), b = brand || {x:W / 2 - 60, y:-90, w:120}, k1 = b.w / VB[2], k0 = fs / 100, k = mix(k0, k1, f);
      const x = mix(W / 2 - (LEN + GAP) / 2 * k0, b.x - VB[0] * k1, f), y = mix(base, b.y - VB[1] * k1, f);
      g.fillStyle = col; GL.forEach((l, i) => { g.save(); g.translate(x + (l.x + (i > 2 ? GAP : 0)) * k, y); g.scale(k, k); g.fill(l.p); g.restore(); });
      logo({x:x + (HOPW + 1 + (PX - 62) * SC) * k, y:y + (1 + (PY - 192) * SC) * k, h:DH * SC * k}, 1, 1, col, line, 0);
    }
    function lift(t) {
      const p = seg(t, HOLD, 860), a = io(seg(t, HOLD + 130, 760)), b = io(seg(t, HOLD + 220, 760)), under = edge(b, H * .2, 1), top = edge(a, H * .26, 0);
      g.clearRect(0, 0, W, H);
      g.fillStyle = Y; g.fill(under); g.fillStyle = K; g.fill(top);
      /* Clair sur le rideau, vert sur la page : la couleur change là où passe la vague */
      g.save(); const rest = new Path2D(); rest.rect(0, 0, W, H); rest.addPath(top); g.clip(rest, 'evenodd'); lockup(p, o.ink || K, o.paper || P); g.restore();
      g.save(); g.clip(top); lockup(p, P, K); g.restore();
    }

    size();
    return {END, size, brand:b => { brand = b; }, draw(t) {
      g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
      if (t >= HOLD) return site ? lift(t) : dive(t);
      g.fillStyle = bg0; g.fillRect(0, 0, W, H); flood(t); stage(t, 0);
    }};
  }

  /* Où est le nom dans l'en-tête du site */
  function brandBox() {
    const s = document.querySelector('#brand svg.mark'); if (!s) return null;
    const r = s.getBoundingClientRect(); return r.bottom < 0 || !r.width ? null : {x:r.left, y:r.top, w:r.width};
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
      if (left && kind === 'site') { const b = brandBox(), z = cv.getBoundingClientRect(); if (b) { b.x -= z.left; b.y -= z.top; sc.brand(b); } }
      if (t >= sc.END) return quit();
      /* La barre de défilement qui apparaît change la largeur sans prévenir */
      if (cv.clientWidth !== wide) { wide = cv.clientWidth; sc.size(); }
      sc.draw(t); raf = requestAnimationFrame(tick);
    }
    const go = () => { if (over || sc) return; sc = scene(cv, kind, {dark, ...(kind === 'site' ? {ink:getComputedStyle(document.body).color, paper:getComputedStyle(document.body).backgroundColor} : {})}); addEventListener('resize', fit); raf = requestAnimationFrame(tick); };
    go();
    return {quit, /* Toucher l'écran : on passe directement à la sortie */ skip() { if (t < HOLD) t = HOLD; }};
  }
  return {play, scene, brandBox, HOLD, BACK:T3 - 60};
})();
