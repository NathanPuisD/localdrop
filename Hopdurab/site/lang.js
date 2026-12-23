/* Hopdurab, les langues du site. Le site est écrit en français ; un fichier lang/xx.js par langue traduit ce qui s'affiche.
   {} = un nombre, une heure ou un prix ; {*} = un texte libre. Ce qui n'est pas traduit reste en français. */
window.VDL = (() => {
  const LANGS = {fr:['Français', 'fr-FR'], en:['English', 'en-GB'], es:['Español', 'es-ES'], it:['Italiano', 'it-IT'], de:['Deutsch', 'de-DE'], pt:['Português', 'pt-PT'], nl:['Nederlands', 'nl-NL'], pl:['Polski', 'pl-PL'], tr:['Türkçe', 'tr-TR'], ar:['العربية', 'ar-EG-u-nu-latn']};
  const KEY = 'voisidrop.site.lang', NUM = '(?:€\\s?)?\\d(?:[\\d.,: ]*\\d)?(?:\\s?€)?', RN = new RegExp(NUM, 'g'), ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  /* Réglages d'affichage : ceux du site, sinon ceux de l'app sur le même appareil */
  const SK = 'voisidrop.site.set', js = k => { try { return JSON.parse(ls(k)) || {}; } catch (e) { return {}; } }, set = {}, from = [js(SK), js('voisidrop.online'), js('localdrop.v1')];
  ['zoom', 'clock', 'unit', 'gps', 'move', 'theme', 'motion', 'hide'].forEach(k => { const v = from.map(a => a[k]).find(x => x != null); if (v != null) set[k] = String(v); });
  const keep = (k, v) => { set[k] = v; try { localStorage.setItem(SK, JSON.stringify({...js(SK), [k]:v})); } catch (e) {} };
  let auto12 = false; try { auto12 = !!new Intl.DateTimeFormat(navigator.language, {hour:'numeric'}).resolvedOptions().hour12; } catch (e) {}
  const H12 = set.clock === '12' || set.clock !== '24' && auto12, MI = set.unit === 'mi' || set.unit !== 'km' && /-(US|GB|LR|MM)$/i.test(navigator.language || '');
  /* Dernière étape avant l'écran : « 18:30 » devient « 6:30 pm » et « 1,2 km » devient « 0,7 mi » */
  function show(s) {
    const ltr = x => code === 'ar' ? '\u2066' + x + '\u2069' : x;
    if (H12 && s) s = s.replace(/(^|[^\d:])([01]\d|2[0-3]):([0-5]\d)(?![\d:]| ?[ap]m)/g, (_, a, h, m) => a + ltr(`${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`));
    if (MI && s) s = s.replace(/(\d+(?:[.,]\d+)?) (km|m|كم|م)(?![\wÀ-ÿ\u0600-\u06ff])/g, (_, n, u) => { const x = parseFloat(n.replace(',', '.')) * (u === 'km' || u === 'كم' ? 1000 : 1), v = x / 1609.344; return ltr(x < 160 ? Math.round(x * 3.281 / 50) * 50 + ' ft' : v.toFixed(v < 10 ? 1 : 0).replace(/\.0$/, '').replace('.', dec) + ' mi'); });
    return s;
  }
  /* Choix fait ici, sinon celui de l'app, sinon la langue du navigateur */
  function want() {
    const a = ls(KEY); if (LANGS[a]) return a;
    for (const k of ['voisidrop.online', 'localdrop.v1']) try { const l = JSON.parse(ls(k)).lang; if (LANGS[l]) return l; } catch (e) {}
    for (const l of navigator.languages || [navigator.language || 'fr']) { const c = String(l).slice(0, 2).toLowerCase(); if (LANGS[c]) return c; }
    return 'en';
  }
  let code = want(), dict = {}, pats = [], dec = ',';
  const own = k => Object.hasOwn(dict, k), memo = new Map(), done = new WeakMap();
  const num = v => dec === ',' || !/^\d+,\d{1,2}$/.test(v) ? v : v.replace(',', dec);
  function fill(t, n, s) {
    let i = 0;
    return t.replace(/\{([t\d]?)\}/g, (_, k) => k === 't' ? one(s[0]) ?? s[0] : k ? (s.length ? s : n)[k - 1] ?? '' : num(n[i++] ?? ''));
  }
  function one(s) {
    if (own(s)) return dict[s];
    const n = []; const k = s.replace(RN, m => { n.push(m); return '{}'; });
    /* « 4 à 3,50 € » : une quantité et un prix, pas un horaire */
    if (k === '{} à {}' && !n[0].includes(':')) return `${n[0]} × ${n[1]}`;
    if (own(k)) return fill(dict[k], n, []);
    for (const [r, kinds, t] of pats) { const m = r.exec(s); if (m) { const a = [], b = []; kinds.forEach((x, i) => (x ? b : a).push(m[i + 1])); return fill(t, a, b); } }
    return null;
  }
  function t(raw) {
    if (code === 'fr' || !raw || !/[A-Za-zÀ-ÿ≈]/.test(raw)) return raw;
    if (memo.has(raw)) return memo.get(raw);
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw), c = m[2].replace(/[\u200e\u200f]/g, '').replace(/\s+/g, ' ');
    let r = one(c);
    if (r === null && c.includes(' · ')) r = c.split(' · ').map(x => one(x) ?? x).join(' · ');
    if (r === null && /^[^.!?:]+(, [^.!?:]+)+$/.test(c)) { const l = c.split(', ').map(one); if (l.every(x => x !== null)) r = l.join(code === 'ar' ? '، ' : ', '); }
    let out = r === null ? raw : m[1] + r + m[3];
    if (code === 'ar') { out = out.replace(/(\d) (km|kg|m)(?![\wÀ-ÿ])/g, (_, d, u) => d + ' ' + {km:'كم', kg:'كغ', m:'م'}[u]); if (/^\s*\d+,? [A-Za-zÀ-ÿ]/.test(out)) out = '\u2066' + out + '\u2069'; }
    else if (r === null && dec !== ',') out = out.replace(/(\d),(\d{1,2})(?= (?:km|kg)\b)/g, '$1' + dec + '$2');
    if (memo.size > 3000) memo.clear(); memo.set(raw, out); return out;
  }
  const put = (n, a, v, wr) => { const o = done.get(n) || {}; if (o[a] === v) return; const x = show(t(v)); if (x === v) return; o[a] = x; done.set(n, o); wr(x); };
  const free = e => e && !e.closest('script,style,textarea,[data-nt]');
  const attr = (n, a) => put(n, a, n.getAttribute(a), v => n.setAttribute(a, v));
  function walk(root) {
    if (root.nodeType === 3) { if (free(root.parentElement)) put(root, '', root.data, v => { root.data = v; }); return; }
    if (root.nodeType !== 1 || !root.isConnected) return;
    const w = document.createTreeWalker(root, 5);
    for (let n = root; n; n = w.nextNode()) if (n.nodeType === 3) { if (free(n.parentElement)) put(n, '', n.data, v => { n.data = v; }); } else for (const a of ATTRS) if (n.hasAttribute(a) && !n.closest('[data-nt]')) attr(n, a);
  }
  window.VOISI_SITE = d => {
    dict = {}; pats = []; const q = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const [k, v] of Object.entries(d)) { if (!k.includes('{*}')) { dict[k] = v; continue; } const kinds = []; pats.push([new RegExp('^' + k.split(/(\{\*?\})/).map(x => x === '{*}' ? (kinds.push(1), '(.+?)') : x === '{}' ? (kinds.push(0), '(' + NUM + ')') : q(x)).join('') + '$'), kinds, v]); }
  };
  const ready = code === 'fr' ? Promise.resolve() : new Promise(ok => { const s = document.createElement('script'); s.src = `lang/${code}.js`; s.onload = ok; s.onerror = () => { code = 'fr'; ok(); }; document.head.append(s); });
  function start() {
    dec = (1.1).toLocaleString(LANGS[code][1]).replace(/[\d\u200e\u200f]/g, '') || ',';
    document.documentElement.lang = code; document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    const s = document.querySelector('#lang'); s.innerHTML = Object.entries(LANGS).map(([k, l]) => `<option value="${k}" ${k === code ? 'selected' : ''}>${l[0]}</option>`).join('');
    s.onchange = () => { try { localStorage.setItem(KEY, s.value); } catch (e) {} location.reload(); };
    if (code === 'fr' && !H12 && !MI) return;
    walk(document.body);
    new MutationObserver(l => l.forEach(m => m.type === 'childList' ? m.addedNodes.forEach(walk) : m.type === 'characterData' ? walk(m.target) : m.target.closest('[data-nt]') || attr(m.target, m.attributeName))).observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:ATTRS});
  }
  const day = i => new Date(2024, 0, 7 + i, 12).toLocaleDateString(LANGS[code][1], {weekday:'long'});
  return {ready, start, t, day, set, keep, h12:H12, get code() { return code; }, get loc() { return LANGS[code][1]; }};
})();
