/* Contrôles rapides : fichiers, versions, traductions, e-mails. node tests/code.mjs */
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
let n = 0; const bad = [], ok = (v, m) => { n++; if (!v) bad.push(m); }, rd = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const JS = ['api.js', 'config.js', 'ouverture.js', 'carotte.js', 'suivi.js', 'aide.js', 'profil.js', 'accueil.js', 'fidele.js', 'glisse.js', 'jardin.js', 'entree.js', 'facture.js', 'admin.js', 'sw.js', ...['', 'lang/'].flatMap(d => readdirSync(new URL('../site/' + d, import.meta.url)).filter(f => f.endsWith('.js')).map(f => 'site/' + d + f)), ...readdirSync(new URL('../lang/', import.meta.url)).map(f => 'lang/' + f)];
for (const f of JS) { try { execFileSync('node', ['--check', new URL('../' + f, import.meta.url).pathname], {stdio:'pipe'}); ok(1); } catch (e) { ok(0, `${f} : ${String(e.stderr).split('\n').slice(0, 4).join(' ')}`); } }

/* Une seule version partout, sinon les téléphones ne se mettent pas à jour */
const V = JSON.parse(rd('version.json')).version;
ok(rd('index.html').includes(`VERSION = '${V}'`), 'version différente dans index.html'); ok(rd('sw.js').includes(`'voisidrop-${V}'`), 'version différente dans sw.js'); ok(rd('site/index.html').includes(`VD_VERSION = '${V}'`), 'version différente dans site/index.html');
for (const [, f, v] of rd('site/index.html').matchAll(/(?:src|href)="((?:\.\.\/)?[a-z]+\.(?:js|css))(?:\?v=([\d.]+))?"/g)) { ok(v === V, `site/index.html : ${f} sans la version ${V}`); ok(existsSync(new URL('../site/' + f, import.meta.url)), `fichier absent : ${f}`); }
for (const [, f] of rd('sw.js').slice(0, 2500).matchAll(/'([\w/.-]+\.(?:js|css|html|png|webmanifest))'/g)) ok(existsSync(new URL('../' + f, import.meta.url)), `sw.js cite un fichier absent : ${f}`);

/* Aucun secret dans un dépôt public */
for (const f of [...JS, 'index.html', 'site/index.html', 'supabase/functions/notif/index.ts']) ok(!/sb_secret_[A-Za-z0-9]|xkeysib-[a-z0-9]|service_role["']?\s*:\s*["']ey/.test(rd(f)), `clé secrète dans ${f}`);

/* Traductions : les neuf langues ont les mêmes textes, avec les mêmes trous */
const D = {}; for (const l of ['en', 'es', 'it', 'de', 'pt', 'nl', 'pl', 'tr', 'ar']) vm.runInNewContext(rd(`site/lang/${l}.js`), {VOISI_SITE: d => { D[l] = d; }});
for (const l in D) { const miss = Object.keys(D.en).filter(k => !(k in D[l])), more = Object.keys(D[l]).filter(k => !(k in D.en)); ok(!miss.length, `${l} : ${miss.length} textes manquants, ex. « ${miss[0]} »`); ok(!more.length, `${l} : ${more.length} textes en trop, ex. « ${more[0]} »`);
  const hole = Object.entries(D[l]).filter(([k, v]) => !v || (k.match(/\{\*?\}/g) || []).length < (v.match(/\{[t\d]?\}/g) || []).length); ok(!hole.length, `${l} : trous différents, ex. « ${hole[0]} »`); }

/* Les abonnements : dix langues, mêmes trous */
{ const w = {addEventListener() {}}; w.window = w; vm.runInNewContext(rd('suivi.js'), {window:w, document:{addEventListener() {}}, setInterval() {}, matchMedia() {}}); const {FR, TX} = w.SUIVI, H = s => (s.match(/\{\w\}/g) || []).length; for (const l in TX) { ok(TX[l].length === FR.length, `suivi.js, ${l} : ${TX[l].length} textes au lieu de ${FR.length}`); ok(!TX[l].some((x, i) => H(x) !== H(FR[i])), `suivi.js, ${l} : trous différents`); } }

/* La carte de fidélité : dix langues, mêmes trous, et les points se comptent comme dans la base */
{ const w = {}; w.window = w; vm.runInNewContext(rd('fidele.js'), {window:w, document:{addEventListener() {}}}); const {FR, TX, points, change} = w.FID, H = s => (s.match(/\{\w\}/g) || []).length; for (const l in TX) { ok(TX[l].length === FR.length, `fidele.js, ${l} : ${TX[l].length} textes au lieu de ${FR.length}`); ok(!TX[l].some((x, i) => H(x) !== H(FR[i])), `fidele.js, ${l} : trous différents`); }
  const a = change(null, {on:true, n:5, gift:'café', w:2, min:3, d:['1']}, 50), b = change(a, {...a, w:0, min:0, d:[]}, 100), p = [{at:60, price:3.5, qty:1, dow:1}, {at:70, price:2, qty:1, dow:1}, {at:120, price:1, qty:2, dow:1}];
  ok(points(a, p.slice(0, 2)) === 4, 'fidele.js : points de bienvenue et jour doublé'); ok(points(b, p) === 6, 'fidele.js : points perdus au changement de règle'); ok(change(b, {...b, w:0, min:0, d:[]}, 200).rules.length === 2, 'fidele.js : règle répétée'); }

/* L'entrée : dix langues, mêmes trous, et la version de la charte est celle écrite dans conditions.html */
{ const w = {VDNET:{}, CAROTTE:{}}; w.window = w; vm.runInNewContext(rd('entree.js'), w); const {FR, TX, CHARTE} = w.ENTREE, H = s => (s.match(/\{\w\}|\[/g) || []).sort().join();
  for (const l in TX) { ok(TX[l].length === FR.length, `entree.js, ${l} : ${TX[l].length} textes au lieu de ${FR.length}`); ok(!TX[l].some((x, i) => H(x) !== H(FR[i])), `entree.js, ${l} : trous différents`); }
  const d = new Date(CHARTE + 'T12:00').toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'}); ok(rd('conditions.html').includes(`du ${d}`), `conditions.html ne porte pas la date de la charte (${d})`); }

/* Papiers du commerçant : les montants tombent juste, page par page, et le modèle est signalé */
{ const w = {btoa, atob, Blob, Uint8Array, VD_CONFIG:{}}; w.window = w; vm.runInNewContext(rd('facture.js'), w); const row = (i, a, rate) => ({date:`2026-12-${String(i % 28 + 1).padStart(2, '0')}`, code:'AB' + i, title:'Pain (bio) 🥖', qty:1, amount:a, rate});
  const go = async (d, c) => { w.VD_CONFIG = c || {}; return Buffer.from(await w.FACTURE.make({shop:{name:'Chez "Sam"', addr:'1 rue A', siret:'12345678900012', ibanEnd:'4821'}, month:'2026-12', pay:'2027-01-05', ...d}).arrayBuffer()).toString('latin1'); };
  let p = await go({rows:[row(1, 10, .2), row(2, 3.5, .15)]}); ok(p.includes('(10,97 \x80)') && p.includes('(Total 2,53 \x80, d\xe9j\xe0 r\xe9gl\xe9)') && p.includes('(13,50 \x80)'), 'papiers : le total ne tombe pas juste'); ok(p.includes('MOD\xc8LE') && p.includes('/Count 3') && p.includes('Pain \\(bio\\)'), 'papiers : modèle non signalé ou page manquante');
  p = await go({num:'F2027-0001', rows:Array.from({length:70}, (_, i) => row(i, 5, .2))}, {societe:{nom:'Zoé Martin', adresse:'1 rue B', siren:'111 222 333'}}); ok(p.includes('F2027-0001') && !p.includes('MOD\xc8LE') && p.includes('/Count 5') && p.includes('(280,00 \x80)'), 'papiers : vraie facture incomplète');
  p = await go({rows:[]}); ok(!/NaN|undefined|Infinity/.test(p.replace(/stream[\s\S]{9999,}?endstream/g, '')), 'papiers : mois vide'); }

/* E-mails : chaque sorte se compose, sans « undefined » et sans laisser passer de code HTML */
const src = rd('supabase/functions/notif/index.ts').replace('Deno.serve(', 'globalThis.serve = (') + '\nglobalThis.T = {MAIL, compose};', cx = vm.createContext({Deno:{env:{get:() => ''}}, TextEncoder, URL, crypto, console, AbortSignal, Response, btoa, atob}); vm.runInContext(src, cx);
const d = {code:'AB2C', day:'2026-12-23', from:'18:30', to:'19:45', total:8.2, addr:'12 place du Marché', note:'Sonner <b>', lines:[{n:2, t:'Croissants <img src=x>', a:7}, {n:1, t:'Baguette', a:1.2}]};
for (const kind of Object.keys(cx.T.MAIL)) { const pro = ['pending', 'fix', 'active', 'refused', 'invite'].includes(kind), m = cx.T.compose({kind, name:'Zoé <script>', shop:'Chez "Sam" & Co', why:'Photo floue', d:pro ? null : {...d, num:'F1', month:'2026-12', vol:1, com:1, net:1}}); ok(m.subject && m.html.includes('href="https://') && m.text.length > 80, `e-mail ${kind} incomplet`); ok(!/undefined|NaN|\[object/.test(m.subject + m.html + m.text), `e-mail ${kind} : valeur manquante`); ok(!/<script|<img src=x/.test(m.html), `e-mail ${kind} : code HTML non protégé`); }
{ const m = cx.T.compose({kind:'payout', name:'Zoé', shop:'Chez <b>', why:'', d:{num:'F2027-0001', month:'2026-12', vol:10, com:2, net:8, iban:'4821', pdf:'JVBERi0'}}); ok(m.subject.includes('décembre 2026') && m.html.includes('8,00 €') && m.html.includes('F2027-0001') && !m.html.includes('<b>,') && !/undefined|NaN/.test(m.html + m.text), 'e-mail du virement'); }
ok(cx.T.compose({kind:'booked', name:'Zoé', shop:'Sam', why:'', d}).html.includes('AB2C') && cx.T.compose({kind:'booked', name:'Zoé', shop:'Sam', why:'', d}).html.includes('8,20 €'), 'le code ou le total manque dans la confirmation');

if (bad.length) { console.error('ÉCHEC\n- ' + bad.join('\n- ')); process.exit(1); }
console.log(`CODE OK, ${n} contrôles`);
