/* Hopdurab, les papiers du commerçant : son virement du mois, la facture de commission et le détail des ventes, en un seul PDF.
   Fabriqué sur l'appareil, sans service extérieur. Commun au site, à l'app et à l'admin. Polices Baloo 2 et Urbanist (licence OFL). */
window.FACTURE = (() => {
  const F = @FONTS@, IMG = {logo:{w:@LW@, h:@LH@, d:'@LOGO@'}, crt:{w:@CW@, h:@CH@, d:'@CRT@'}};
  const CP = {'€':'\x80', '’':'\x92', '‘':'\x91', '–':'\x96', '—':'\x97', '…':'\x85', 'œ':'\x9c', 'Œ':'\x8c', '•':'\x95', '−':'\x96'};
  const lat = s => String(s == null ? '' : s).normalize('NFC').replace(/[\u202f\u00a0\r\n\t]+/g, ' ').replace(/[^\x20-\x7e\xa1-\xff]/g, c => CP[c] || (/\p{Extended_Pictographic}|\p{M}|\u200d/u.test(c) ? '' : c.normalize('NFD')[0] < '\x7f' ? c.normalize('NFD')[0] : '?')).trim();
  const wide = (s, f, z) => [...lat(s)].reduce((t, c) => t + (F[f].w[c.charCodeAt(0) - 32] || 0), 0) * z / 1000;
  const K = '.071 .227 .165', M = '.302 .408 .345', PK = '1 .725 .784', OR = '.941 .478 .173', GR = '.910 .941 .851', LN = '.800 .847 .745';
  const eur = n => (+n || 0).toLocaleString('fr-FR', {style:'currency', currency:'EUR'}), pct = n => (Math.round(n * 1000) / 10).toLocaleString('fr-FR') + ' %';
  const day = (d, o = {day:'numeric', month:'long', year:'numeric'}) => new Date(d + (d.length < 11 ? 'T12:00' : '')).toLocaleDateString('fr-FR', o), first = s => s.replace(/\b1 (?=[a-zéû])/, '1er '), cap = s => s.charAt(0).toUpperCase() + s.slice(1), r2 = n => Math.round(n * 100 + (n < 0 ? -1e-6 : 1e-6)) / 100;

  /* Une page : y compte depuis le haut, en points (595 × 842) */
  function page() {
    const o = [], P = {o,
      t(x, y, z, s, f = 'R', c = K) { const l = lat(s); if (l) o.push(`BT ${c} rg /${f} ${z} Tf ${x.toFixed(2)} ${(842 - y).toFixed(2)} Td (${l.replace(/[\\()]/g, '\\$&')}) Tj ET`); return x + wide(s, f, z); },
      r(x, y, z, s, f = 'R', c = K) { P.t(x - wide(s, f, z), y, z, s, f, c); },
      cut(x, y, z, s, w, f = 'R', c = K) { let q = lat(s); if (wide(s, f, z) > w) { let u = String(s); while (u && wide(u + '…', f, z) > w) u = u.slice(0, -1); q = u.trim() + '…'; return P.t(x, y, z, q, f, c); } return P.t(x, y, z, s, f, c); },
      /* Texte sur plusieurs lignes : renvoie la hauteur suivante */
      p(x, y, z, s, w, f = 'R', c = K, lh = 1.38) { let l = ''; for (const m of String(s).split(' ')) { const n = l ? l + ' ' + m : m; if (l && wide(n, f, z) > w) { P.t(x, y, z, l, f, c); y += z * lh; l = m; } else l = n; } if (l) { P.t(x, y, z, l, f, c); y += z * lh; } return y; },
      box(x, y, w, h, c, r = 0) { const Y = 842 - y - h, k = r * .4477, n = v => v.toFixed(2); r = Math.min(r, w / 2, h / 2); o.push(`${c} rg ` + (r ? `${n(x + r)} ${n(Y)} m ${n(x + w - r)} ${n(Y)} l ${n(x + w - k)} ${n(Y)} ${n(x + w)} ${n(Y + k)} ${n(x + w)} ${n(Y + r)} c ${n(x + w)} ${n(Y + h - r)} l ${n(x + w)} ${n(Y + h - k)} ${n(x + w - k)} ${n(Y + h)} ${n(x + w - r)} ${n(Y + h)} c ${n(x + r)} ${n(Y + h)} l ${n(x + k)} ${n(Y + h)} ${n(x)} ${n(Y + h - k)} ${n(x)} ${n(Y + h - r)} c ${n(x)} ${n(Y + r)} l ${n(x)} ${n(Y + k)} ${n(x + k)} ${n(Y)} ${n(x + r)} ${n(Y)} c f` : `${n(x)} ${n(Y)} ${n(w)} ${n(h)} re f`)); },
      line(y, x = 44, x2 = 551, c = LN, w = .8) { o.push(`${c} RG ${w} w ${x} ${842 - y} m ${x2} ${842 - y} l S`); },
      img(k, x, y, w) { const h = w * IMG[k].h / IMG[k].w; o.push(`q ${w} 0 0 ${h.toFixed(2)} ${x} ${(842 - y - h).toFixed(2)} cm /${k} Do Q`); return h; }};
    return P;
  }
  function pdf(pages, title) {
    const O = [], add = x => O.push(x), bin = b => atob(b), str = s => '\xfe\xff' + [...s].map(c => String.fromCharCode(c.charCodeAt(0) >> 8, c.charCodeAt(0) & 255)).join('').replace(/[\\()]/g, '\\$&').replace(/\r/g, '\\r');
    add('<</Type/Catalog/Pages 2 0 R/Lang(fr-FR)/ViewerPreferences<</DisplayDocTitle true>>>>'); add(''); add(`<</Title(${str(title)})/Author(Hopdurab)>>`);
    const fr = {}; for (const k in F) { const f = F[k], d = bin(f.d), n = 'HOPDUR+' + ({T:'Baloo2-ExtraBold', R:'Urbanist-Medium', B:'Urbanist-Bold'})[k]; add(`<</Length ${d.length}/Length1 ${d.length}>>\nstream\n${d}\nendstream`); add(`<</Type/FontDescriptor/FontName/${n}/Flags 32/FontBBox[${f.bb.join(' ')}]/ItalicAngle 0/Ascent ${f.a}/Descent ${f.e}/CapHeight 700/StemV ${k === 'R' ? 80 : 130}/FontFile2 ${O.length} 0 R>>`); add(`<</Type/Font/Subtype/TrueType/BaseFont/${n}/Encoding/WinAnsiEncoding/FirstChar 32/LastChar 255/Widths[${f.w.join(' ')}]/FontDescriptor ${O.length} 0 R>>`); fr[k] = O.length; }
    const ir = {}; for (const k in IMG) { const d = bin(IMG[k].d); add(`<</Type/XObject/Subtype/Image/Width ${IMG[k].w}/Height ${IMG[k].h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>\nstream\n${d}\nendstream`); ir[k] = O.length; }
    add(`<</Font<<${Object.entries(fr).map(([k, n]) => `/${k} ${n} 0 R`).join('')}>>/XObject<<${Object.entries(ir).map(([k, n]) => `/${k} ${n} 0 R`).join('')}>>>>`); const res = O.length, kids = [];
    for (const p of pages) { const b = p.o.join('\n'); add(`<</Length ${b.length}>>\nstream\n${b}\nendstream`); add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources ${res} 0 R/Contents ${O.length} 0 R>>`); kids.push(O.length); }
    O[1] = `<</Type/Pages/Kids[${kids.map(n => n + ' 0 R').join(' ')}]/Count ${kids.length}>>`;
    let s = '%PDF-1.5\n%\xe2\xe3\xcf\xd3\n'; const at = O.map((x, i) => { const n = s.length; s += `${i + 1} 0 obj\n${x}\nendobj\n`; return n; }), x = s.length;
    s += `xref\n0 ${O.length + 1}\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${O.length + 1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`;
    return new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], {type:'application/pdf'});
  }

  /* d : shop {name, addr, siret, ibanEnd}, month '2026-12', pay '2027-01-05', back (remboursé), rows [{date, code, title, qty, amount, rate}], num (numéro de facture ; sans numéro, c'est un modèle) */
  function make(d) {
    const E = {nom:'', adresse:'', siren:'', mail:'', ...((window.VD_CONFIG || {}).societe || {})}, draft = d.open || /^TEST/.test(d.num || '') || !(d.num && E.nom && E.siren && E.adresse), s = d.shop, rows = d.rows.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).map(r => ({...r, com:r2(r.amount * r.rate)}));
    const vol = r2(rows.reduce((t, r) => t + r.amount, 0)), com = r2(rows.reduce((t, r) => t + r.com, 0)), net = r2(vol - com), bags = rows.reduce((t, r) => t + r.qty, 0), [Y, Mo] = d.month.split('-').map(Number), nd = new Date(Y, Mo, 0).getDate(), mois = day(d.month + '-15', {month:'long', year:'numeric'}), bg = n => n + (n > 1 ? ' paniers' : ' panier'), pages = [];
    const foot = (P, l) => { P.line(792); P.cut(44, 808, 8.5, l, 420, 'R', M); };
    const tag = P => { if (!draft) return; const t = 'MODÈLE, SANS VALEUR DE FACTURE', w = wide(t, 'B', 8.5) + 20; P.box(551 - w, 74, w, 20, PK, 10); P.t(551 - w + 10, 87.5, 8.5, t, 'B'); };

    /* 1. Le virement */
    { const P = page(); pages.push(P); P.img('logo', 40, 32, 128); P.r(551, 48, 11, 'Relevé de virement', 'B'); P.r(551, 64, 11, cap(mois), 'R', M);
      P.box(44, 96, 507, 186, PK, 26); const ch = 168; P.img('crt', 428, 273 - ch, ch * IMG.crt.w / IMG.crt.h);
      P.t(70, 132, 14, d.open ? 'Ton virement, pour l\'instant' : 'Tu reçois', 'B'); const am = eur(net); let z = 66; while (wide(am, 'T', z) > 335) z -= 2; P.t(68, 198, z, am, 'T');
      P.t(70, 236, 13, 'Un seul virement, le ' + first(day(d.pay)) + '.', 'B'); P.t(70, 255, 12, s.ibanEnd ? 'Sur ton compte •••• ' + s.ibanEnd : 'Ton IBAN n\'est pas encore donné.');
      P.t(44, 322, 22, 'Le calcul', 'T'); P.cut(150, 321, 11, s.name, 401, 'R', M);
      let y = 352; const L = (a, b, c, f = 'R') => { P.t(44, y, 13, a, f); if (b) P.t(250, y, 11, b, 'R', M); P.r(551, y, 13, c, f); y += 13; P.line(y); y += 21; };
      L('Tes ventes', bg(bags), eur(vol)); L('Commission Hopdurab', [...new Set(rows.map(r => pct(r.rate)))].join(' et ') + ', frais de carte compris', '− ' + eur(com));
      P.t(44, y + 6, 16, d.open ? 'À virer sur ton compte' : 'Viré sur ton compte', 'B'); P.r(551, y + 7, 20, am, 'T'); y += 28;
      /* Où va chaque euro */
      const a = vol ? Math.max(.04, com / vol) : .2, W = 507; P.box(44, y, W, 24, OR, 12); P.box(44, y, W * (1 - a), 24, K, 12); P.box(44 + W * (1 - a) - 12, y, 12, 24, K); y += 42;
      P.box(44, y - 8, 9, 9, K, 4.5); let x = P.t(58, y, 10.5, `Pour toi : ${vol ? pct(net / vol) : '–'}`, 'B'); P.box(x + 18, y - 8, 9, 9, OR, 4.5); P.t(x + 32, y, 10.5, `Pour Hopdurab : ${vol ? pct(com / vol) : '–'}`, 'B');
      if (d.back) { y += 22; P.t(44, y, 10.5, `Remboursé à tes clients ce mois-ci : ${eur(d.back)}. C'est déjà enlevé de tes ventes.`, 'R', M); }
      /* Le mois, jour par jour */
      y += 44; P.t(44, y, 22, 'Ton mois', 'T'); const by = Array(nd).fill(0), pr = new Map(); rows.forEach(r => { by[+r.date.slice(8) - 1] += r.amount; pr.set(r.title, (pr.get(r.title) || 0) + r.qty); });
      const mx = Math.max(...by, 1), top = by.indexOf(Math.max(...by)), H = 84, g = W / nd, b0 = y + 24 + H; by.forEach((v, i) => { const h = v ? Math.max(5, v / mx * H) : 2; P.box(44 + i * g + 1.6, b0 - h, g - 3.2, h, v ? i === top ? OR : K : LN, v ? Math.min(3.5, (g - 3.2) / 2, h / 2) : 0); if (i === 0 || (i + 1) % 5 === 0 && i < nd - 2 || i === nd - 1) { const q = String(i + 1); P.t(44 + i * g + g / 2 - wide(q, 'R', 8.5) / 2, b0 + 13, 8.5, q, 'R', M); } });
      y = b0 + 36; const best = [...pr].sort((m, n) => n[1] - m[1])[0]; if (rows.length) { P.t(44, y, 11, 'Meilleur jour', 'R', M); P.t(44, y + 16, 12.5, `${cap(first(day(`${d.month}-${String(top + 1).padStart(2, '0')}`, {weekday:'long', day:'numeric', month:'long'})))}, ${eur(by[top])}`, 'B'); P.t(310, y, 11, 'Le plus vendu', 'R', M); P.cut(310, y + 16, 12.5, best[0], 241, 'B'); }
      foot(P, `La facture de commission est page 2, le détail de tes ventes page 3.`); }

    /* 2. La facture de commission */
    { const P = page(); pages.push(P); P.img('logo', 40, 32, 128); P.r(551, 62, 30, 'Facture', 'T'); tag(P);
      P.box(44, 112, 507, 58, GR, 18); [['Numéro', d.num || 'Donné à l\'émission', 62], ['Émise le', first(day(d.pay)), 230], ['Service rendu en', mois, 398]].forEach(([a, b, x]) => { P.t(x, 134, 9.5, a, 'R', M); P.t(x, 152, 12.5, b, 'B'); });
      const who = (x, t, l) => { P.t(x, 206, 9.5, t, 'R', M); let y = 224; l.filter(Boolean).forEach((v, i) => { y = P.p(x, y, i ? 10.5 : 13, v, 232, i ? 'R' : 'B', K, 1.4); }); };
      who(44, 'De', [(E.nom || '[TON NOM]') + ' EI', 'Hopdurab', E.adresse || '[TON ADRESSE]', 'SIREN ' + (E.siren || '[À COMPLÉTER]'), E.mail || '']);
      const sr = String(s.siret || '').replace(/\D/g, ''); who(310, 'Pour', [s.firm || s.name, s.firm && s.firm !== s.name ? s.name : '', s.addr, sr ? 'SIREN ' + sr.slice(0, 9).replace(/(\d{3})(?=\d)/g, '$1 ') : 'SIREN [À COMPLÉTER]']);
      let y = 322; P.t(44, y, 22, 'Ce qu\'il te reste', 'T'); y += 30; const paye = first(day(d.pay));
      const G = new Map(); rows.forEach(r => { const q = G.get(r.rate) || {v:0, c:0}; q.v += r.amount; q.c += r.com; G.set(r.rate, q); }); const taux = [...G].sort((a, b) => b[0] - a[0]);
      const L = (a, b, c, f = 'R') => { P.t(44, y, 12.5, a, f); if (b) P.t(258, y, 10.5, b, 'R', M); P.r(551, y, 12.5, c, f); y += 11; P.line(y); y += 19; };
      L('Tu as vendu', bg(bags), eur(vol), 'B'); taux.forEach(([t, q]) => L('Commission Hopdurab, ' + pct(t), taux.length > 1 ? `sur ${eur(r2(q.v))}` : '', '− ' + eur(r2(q.c)))); if (!taux.length) L('Commission Hopdurab', '', eur(0));
      L('Frais de carte et de virement', 'compris dans la commission', eur(0)); L('TVA sur la commission', 'non applicable, art. 293 B du CGI', eur(0));
      P.box(44, y - 6, 507, 60, K, 18); P.t(62, y + 30, 16, 'Il te reste', 'B', '.984 .992 .965'); P.r(533, y + 34, 28, eur(net), 'T', '.984 .992 .965'); y += 74;
      P.t(44, y, 11, d.open ? `Ce sera viré en une fois, le ${paye}.` : `Viré sur ton compte le ${paye}. Tu n'as rien à payer.`, 'B'); y += 24;
      y = P.p(44, y, 10, `Tes impôts à toi ne sont pas enlevés ici : la TVA sur tes ventes et tes cotisations, si tu en paies. En général, c'est le total de tes ventes (${eur(vol)}) qui se déclare, pas ce qu'il te reste. Ton comptable te le confirmera.`, 507, 'R', M) + 8;
      /* La facture elle-même : ces mentions sont obligatoires */
      const n = Math.max(1, taux.length), H = 54 + n * 17; P.box(44, y, 507, H, GR, 16); let z = y + 20; P.t(60, z, 9.5, 'Pour la comptabilité : facture de commission', 'B'); P.r(400, z, 9, 'Quantité', 'R', M); P.r(468, z, 9, 'Prix HT', 'R', M); P.r(535, z, 9, 'Total HT', 'R', M); z += 18;
      (taux.length ? taux : [[0, {v:0, c:0}]]).forEach(([t, q]) => { P.t(60, z, 10, `Prestation de services, ${pct(t)} de ${eur(r2(q.v))}`); P.r(400, z, 10, '1'); P.r(468, z, 10, eur(r2(q.c))); P.r(535, z, 10, eur(r2(q.c))); z += 17; });
      P.t(60, z + 4, 9.5, 'TVA non applicable, art. 293 B du CGI', 'R', M); P.r(535, z + 4, 10.5, `Total ${eur(com)}, déjà réglé`, 'B'); y += H + 16;
      y = P.p(44, y, 8.5, `Règlement le ${paye}, par retenue sur les ventes encaissées. Escompte pour paiement anticipé : néant. En cas de retard : pénalités au taux annuel de trois fois l'intérêt légal, exigibles sans rappel, et indemnité forfaitaire de 40\u00a0€ pour frais de recouvrement.`, 507, 'R', M);
      if (draft) P.p(44, y + 4, 8.5, 'Ceci est un modèle : le paiement est simulé pendant la phase de test. La vraie facture portera un numéro définitif et l\'identité complète de l\'entreprise.', 507, 'B');
      foot(P, `Hopdurab, facture de commission, ${mois}`); }

    /* 3. Le détail */
    for (let i = 0, P, y; i <= rows.length; i++) {
      if (i === 0 || y > 762) { P = page(); pages.push(P); P.t(44, 64, 26, i ? 'Le détail, suite' : 'Le détail de tes ventes', 'T'); P.r(551, 62, 11, cap(mois), 'R', M); y = 96; [['Jour', 44], ['Code', 108], ['Panier', 164]].forEach(([a, x]) => P.t(x, y, 9.5, a, 'R', M)); [['Vente', 420], ['Commission', 490], ['Pour toi', 551]].forEach(([a, x]) => P.r(x, y, 9.5, a, 'R', M)); P.line(y + 9, 44, 551, K, 1.4); y += 27; foot(P, `Hopdurab, ventes de ${s.name}, ${mois}`); }
      if (i === rows.length) { P.box(34, y - 12, 527, 26, GR, 10); P.t(44, y + 5, 11, 'Total', 'B'); P.t(164, y + 5, 11, bg(bags), 'B'); P.r(420, y + 5, 11, eur(vol), 'B'); P.r(490, y + 5, 11, '− ' + eur(com), 'B'); P.r(551, y + 5, 11, am2(net), 'B'); break; }
      const r = rows[i]; P.t(44, y, 10.5, day(r.date, {weekday:'short', day:'numeric'}).replace('.', '')); P.t(108, y, 10.5, r.code, 'B'); P.cut(164, y, 10.5, `${r.qty} × ${r.title}`, 196); P.r(420, y, 10.5, eur(r.amount)); P.r(490, y, 10.5, '− ' + eur(r.com), 'R', M); P.r(551, y, 10.5, eur(r2(r.amount - r.com)), 'B'); y += 8; P.line(y, 44, 551, LN, .5); y += 14; }
    pages.forEach((P, i) => P.r(551, 808, 8.5, `Page ${i + 1} sur ${pages.length}`, 'R', M));
    return pdf(pages, `Hopdurab, ${s.name}, ${mois}`);
  }
  const am2 = eur;
  const b64 = async d => { const b = new Uint8Array(await make(d).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  /* Sur un téléphone : la fenêtre de partage, pour enregistrer ou envoyer. Sinon, un téléchargement. d.pdf : la facture déjà enregistrée par la base, rendue telle quelle. */
  async function save(d) {
    const n = lat(d.shop.name).normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-').toLowerCase() || 'commerce', name = `hopdurab-${d.month}-${n}.pdf`, b = d.pdf ? new Blob([Uint8Array.from(atob(d.pdf), c => c.charCodeAt(0))], {type:'application/pdf'}) : make(d);
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare) { const f = new File([b], name, {type:'application/pdf'}); if (navigator.canShare({files:[f]})) try { return await navigator.share({files:[f]}); } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  return {make, save, b64};
})();
