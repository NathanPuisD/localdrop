import json
D=json.load(open('/tmp/D.json')); K=json.load(open('/tmp/K.json'))
js=r'''/* L'ouverture de Hopdurab, dans l'app et sur le site : le panier arrive en courant, écrit « hop, durab », se retourne et se remplit.
   Tout est redessiné à chaque image à partir des tracés du logo : net sur tous les écrans, et aussi fluide que l'écran le permet.
   draw(t), t en trentièmes de seconde : la même image à chaque fois. Le film 4K sort du même dessin (tools/ouverture/film.py). */
window.Ouverture = (() => {
  const D = @D@;
  /* La course, mesurée sur le film d'origine : place, penché, largeur, hauteur, biais, jambe arrière, jambe avant */
  const K = @K@;
  const O = '#e56736', KS = .3373, FX = 506 - 1440 * KS, FY = 504 - 1020 * KS, CX = 735, CY = 560;
  const END = [FX + (CX + 30.5) * KS, FY + (CY + 950) * KS, 0, KS, KS, 0, 0, 0], T0 = 1.5, DONE = 92, BACK = 57, OUT = 620;
  const base = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  /* Doux pour les yeux : vert clair en thème clair, vert profond avec le panier clair en thème sombre */
  const LOOK = {light:{bg:'#deeac5', ink:'#163c31', shade:'#c3d3a8', page:'#fff8ea', tint:['22 60 49', '22 60 49', '74 128 88', '74 128 88', '229 103 54', '229 103 54', '224 150 40', '132 112 190', '214 110 130']}, dark:{bg:'#163c31', ink:'#deeac5', shade:'#0f2c23', page:'#0f2a22', tint:['222 234 197', '222 234 197', '126 190 146', '126 190 146', '240 138 93', '229 103 54', '255 200 110', '176 158 226', '240 160 176']}};
  /* Le réglage de la personne d'abord, celui du téléphone sinon */
  const isDark = () => { const t = document.documentElement.dataset.theme; return t === 'dark' || t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches; };
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, p) => a + (b - a) * p, soft = p => { p = cl(p); return p * p * (3 - 2 * p); };
  const pop = (p, s = 1.5) => p <= 0 ? 0 : p >= 1 ? 1 : 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
  const rnd = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  /* Entre deux mesures, une courbe qui passe par les points : pas de saccade */
  function pose(t) {
    const n = K.length - 1; let q = (t - 7) * 2;
if (t < 11) { /* l'entrée : la même foulée que la suivante, et la vitesse déjà prise */
      const c = at(q + 21.8), e = soft((t - 7) / 4), a = at(Math.max(q, 0)), s = at(1)[0] - at(0)[0], x = q < 0 ? K[0][0] + s * q : a[0];
      return a.map((z, i) => i ? mix(c[i], z, e) : x);
    }
    const v = at(Math.min(q, n)), e = soft((t - 73) / 5); return e ? v.map((x, i) => mix(x, END[i], e)) : v;
  }
  function at(q) {
    const n = K.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(q))), f = q - i, p = j => K[Math.max(0, Math.min(n, j))];
    return p(i).map((b, c) => { const a = p(i - 1)[c], d = p(i + 1)[c], e = p(i + 2)[c]; return b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); });
  }
  const S = {}; for (const k of ['back', 'front', 'body', 'rim', 'l1', 'l2']) S[k] = new Path2D(D[k]);
  /* h, o, p, d, u, r, ab, virgule : le moment où chaque morceau sort */
  const AT = [39.2, 28.2, 20.2, 40.4, 32, 26.6, 20.9, 16.2], LET = D.let.map((e, i) => ({p:new Path2D(e.d), x:e.x + e.w / 2, y:e.y + e.h / 2, at:AT[i]}));
  const BUB = [];
  for (let i = 0; i < 74; i++) { const b = 8 + i * .5, k = pose(b), up = rnd(i + .5); BUB.push({b, x:k[0] + mix(-40, 200, rnd(i)), y:mix(560, 850, up), r:mix(4, 14, rnd(i + .2) ** 2), l:mix(9, 17, rnd(i + .7)), vx:mix(.2, 2, rnd(i + .3)), vy:-mix(.6, 2.2, rnd(i + .4)), c:Math.floor(rnd(i + .9) * 9)}); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + rnd(i) * .3, v = mix(5.5, 9.5, rnd(i + 80)); BUB.push({b:61.6 + rnd(i + 60), x:292 + Math.cos(a) * 34, y:566 + Math.sin(a) * 26, r:mix(4, 12, rnd(i + 90)), l:mix(10, 15, rnd(i + 70)), vx:Math.cos(a) * v, vy:Math.sin(a) * v * .8 - 1, slow:1, c:i % 6}); }

  /* g : le dessin, W × H sa taille, o.food : l'image des produits, o.cam : [échelle, x, y] pour cadrer autrement */
  function scene(g, o = {}) {
    const {bg:BG, ink:G, shade:SHADE, tint:TINT} = LOOK[o.dark ? 'dark' : 'light'];
    const inBasket = v => { const c = Math.cos(v[2]), s = Math.sin(v[2]); let w = v[3]; if (Math.abs(w) < .012) w = w < 0 ? -.012 : .012; g.translate(v[0], v[1]); g.transform(c, s, -s, c, 0, 0); g.transform(1, 0, v[5], 1, 0, 0); g.scale(w, v[4]); g.translate(-CX, -CY); };
    const leg = (p, h, a) => { g.save(); g.translate(h[0], h[1]); g.rotate(a); g.translate(-h[0], -h[1]); g.fill(p); g.restore(); };
    return function draw(t, W, H) {
      const z = o.cam ? o.cam[0] : Math.min(W / 1080, H / 470), ox = o.cam ? o.cam[1] : (W - 1080 * z) / 2, oy = o.cam ? o.cam[2] : H / 2 - 675 * z;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = BG; g.fillRect(0, 0, W, H); g.setTransform(z, 0, 0, z, ox, oy);
      const v = pose(t);
      const sh = 1 - soft((t - 55.5) / 3); if (sh > 0) { g.globalAlpha = sh; g.fillStyle = SHADE; g.beginPath(); g.ellipse(v[0], 861, 163 * mix(.9, 1, sh), 13, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      /* Les traits de vitesse : derrière lui quand il court, puis ceux du logo */
      const run = soft((t - 11) / 3) * (1 - soft((t - 42) / 5));
      if (run > 0) { g.globalAlpha = run; g.strokeStyle = O; g.lineCap = 'round'; g.lineWidth = 11; [[196, -58, 44, 0], [160, -7, 50, 2]].forEach(([x, y, l, f]) => { const w = Math.sin(t * .95 + f), a = v[0] + x + w * 9, b = l + w * 13; g.beginPath(); g.moveTo(a, v[1] + y); g.lineTo(a + b, v[1] + y + b * .13); g.stroke(); }); g.globalAlpha = 1; }
      [['l1', 57.6], ['l2', 58.8]].forEach(([k, a]) => { const p = cl((t - a) / 8); if (!p) return; g.save(); g.globalAlpha = soft(p * 1.4); g.translate(-70 * (1 - pop(p, 1.2)), 0); inBasket(END); g.fillStyle = O; g.fill(S[k]); g.restore(); });
      /* Les lettres : chacune sort en grandissant, dépasse un peu, se pose */
      g.fillStyle = G;
      for (const l of LET) { const p = cl((t - l.at) / 9); if (!p) continue; const s = pop(p); g.save(); g.translate(FX, FY); g.scale(KS, KS); g.translate(l.x, l.y); g.rotate((1 - s) * -.3); g.scale(s, s); g.translate(-l.x, -l.y); g.fill(l.p); g.restore(); }
      for (const b of BUB) {
        const p = (t - b.b) / b.l; if (p <= 0 || p >= 1) continue;
        const m = t - b.b, d = b.slow ? (1 - Math.exp(-m * .16)) / .16 : m, x = b.x + b.vx * d, y = b.y + b.vy * d, r = b.r * pop(p * 4, 1.8) * (1 - soft((p - .7) / .3) * .5); if (r < .3) continue;
        g.globalAlpha = 1 - soft((p - .55) / .45); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = `rgb(${TINT[b.c]} / ${o.dark ? .2 : .16})`; g.fill(); g.lineWidth = Math.max(1.4, r * .17); g.strokeStyle = `rgb(${TINT[b.c]} / .85)`; g.stroke();
        g.beginPath(); g.arc(x - r * .34, y - r * .36, r * .18, 0, 7); g.fillStyle = `rgb(255 255 255 / ${o.dark ? .55 : .8})`; g.fill();
      }
      g.globalAlpha = 1; g.save(); inBasket(v); g.fillStyle = G; leg(S.back, D.hb, v[6]); leg(S.front, D.hf, v[7]);
      /* Les produits montent du panier, de la baguette aux bananes */
      if (o.food && t > 62.5) {
        const [x0, y0, x1, y1] = D.fb, w = x1 - x0, h = y1 - y0, still = t > 77, n = still ? 1 : Math.max(60, Math.min(480, Math.round(w * z * KS / 2))), k = o.food.width / w;
        g.save(); g.beginPath(); g.moveTo(x0 - 60, -700); g.lineTo(x1 + 60, -700); g.lineTo(x1 + 60, 315); g.lineTo(x0 - 60, 446); g.closePath(); g.clip();
        for (let i = 0; i < n; i++) { const u = (i + .5) / n, p = still ? 1 : pop(cl((t - 62.6 - (1 - u) * 3.4) / 9), 1.35); if (!p) continue; const a = i / n * w, c = w / n; const b = Math.min(c + 3 / (z * KS), w - a), up = Math.max(0, p - 1) * 400; g.drawImage(o.food, a * k, 0, b * k, o.food.height, x0 + a, y0 + Math.max(0, 1 - p) * 400 - up, b, h + up); }
        g.restore();
      }
      g.fillStyle = G; g.fill(S.body); g.fillStyle = g.strokeStyle = O; g.fill(S.rim); g.lineWidth = 3; g.stroke(S.rim); g.restore();
    };
  }
  /* Le panier seul, pour les autres animations : x au milieu, y sous les pieds, k sa taille */
  function basket(g, x, y, k, {ink = '#163c31', a1 = 0, a2 = 0, phi = 0, sx = 1, sy = 1, lines = 0, food = null} = {}) {
    g.save(); g.translate(x, y); g.rotate(phi); g.scale(k * sx, k * sy); g.translate(-CX, -1133); g.fillStyle = ink;
    const leg = (p, h, a) => { g.save(); g.translate(h[0], h[1]); g.rotate(a); g.translate(-h[0], -h[1]); g.fill(p); g.restore(); };
    leg(S.back, D.hb, a1); leg(S.front, D.hf, a2);
    if (food) { const [x0, y0, x1, y1] = D.fb; g.drawImage(food, x0, y0, x1 - x0, y1 - y0); g.fillStyle = ink; }
    g.fill(S.body); g.fillStyle = g.strokeStyle = O; g.fill(S.rim); g.lineWidth = 3; g.stroke(S.rim);
    if (lines > 0) { g.globalAlpha = lines; g.fill(S.l1); g.fill(S.l2); } g.restore();
  }
  /* Sa foulée à la seconde s : jambes, penché, hauteur, écrasement */
  const stride = s => { const v = at(16 + (s * 60 % 21.8 + 21.8) % 21.8); return {a1:v[6], a2:v[7], phi:-v[2] * .8, dy:v[1] - 664, sq:v[4] / KS}; };
  let food = null; const getFood = () => food || (food = new Promise(ok => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { food = null; ok(null); }; i.src = base + 'img/produits.webp'; }));

  /* Joue l'ouverture dans box. from : autre que 0, c'est un retour dans l'app, on ne montre que la fin. */
  function play(box, kind, {from = 0, done = () => {}, leave = () => {}} = {}) {
    let over = false, left = false, raf = 0, last = 0, W = 0, H = 0, t = T0;
    const wall = document.createElement('div'), cv = document.createElement('canvas'), g = cv.getContext('2d', {alpha:false}), dark = isDark(), o = {dark}, L = LOOK[dark ? 'dark' : 'light'], draw = scene(g, o), bar = c => document.querySelectorAll('meta[name=theme-color]').forEach(x => { x.content = c; });
    wall.style.cssText = `position:absolute;inset:0;overflow:hidden;background:${L.bg}`; cv.style.cssText = 'display:block;width:100%;height:100%'; wall.append(cv); box.replaceChildren(wall); box.style.background = L.bg; bar(L.bg);
    const size = () => { const w = wall.clientWidth || innerWidth, h = wall.clientHeight || innerHeight, r = Math.min(devicePixelRatio || 1, 3, Math.sqrt(5.5e6 / (w * h))); W = cv.width = Math.round(w * r); H = cv.height = Math.round(h * r); draw(t, W, H); };
    const quit = () => { if (over) return; over = true; cancelAnimationFrame(raf); clearTimeout(guard); removeEventListener('resize', size); done(); };
    const skip = () => {
      if (left || over) return; left = true; bar(L.page); leave();
      const ease = {duration:OUT, easing:'cubic-bezier(.7,0,.2,1)', fill:'forwards'};
      cv.animate([{transform:'none'}, {transform:'translateY(18vh)'}], ease);
      wall.animate([{transform:'none', borderRadius:'0 0 0 0'}, {borderRadius:'0 0 50% 50% / 0 0 16vh 16vh', offset:.45}, {transform:'translateY(-104%)', borderRadius:'0 0 50% 50% / 0 0 16vh 16vh'}], ease).onfinish = quit; setTimeout(quit, OUT + 250);
    };
    /* Si le téléphone fige la page, l'ouverture ne reste jamais bloquée */
    const guard = setTimeout(quit, 9000);
    function tick(now) {
      if (over || left) return;
      /* Un à-coup pendant le chargement ralentit l'animation au lieu de la faire sauter */
      t += last ? Math.min(now - last, 40) * .03 : 0; last = now; if (t < DONE - 13) draw(t, W, H); else if (t - DONE + 13 < 2) draw(DONE, W, H);
      if (t >= DONE) return skip(); raf = requestAnimationFrame(tick);
    }
    const z0 = Math.min(innerWidth / 1080, innerHeight / 470), side = Math.max(0, (innerWidth / z0 - 1080) / 2); t = from ? BACK : T0 - side / 56;
    size(); addEventListener('resize', size);
    /* On part quand la page a fini de se préparer, 0,7 s au plus : rien ne vient gêner la course */
    const ready = new Promise(ok => { if (document.readyState === 'complete') return ok(); addEventListener('load', () => ok(), {once:true}); setTimeout(ok, 700); });
    getFood().then(i => { o.food = i; }); ready.then(() => { if (!over && !left) raf = requestAnimationFrame(tick); });
    return {quit, skip};
  }
  return {play, scene, pose, basket, stride, isDark, getFood, BACK};
})();
'''
d=dict(D); fb=d['fb']
R=lambda s:s
js=js.replace('@D@',json.dumps(d,separators=(',',':'),ensure_ascii=False)).replace('@K@',json.dumps(K['v'],separators=(',',':')))
open('/home/claude/localdrop/ouverture.js','w').write(js); print(len(js))
from PIL import Image
i=Image.open('/tmp/food.png'); i.resize((900,round(i.height*900/i.width)),1).save('/home/claude/localdrop/img/produits.webp',quality=90,method=6)
import os; print(os.path.getsize('/home/claude/localdrop/img/produits.webp'))
