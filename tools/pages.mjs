/* Fabrique les pages que Google peut lire : une par commerce, une par ville, plus sitemap.xml.
   Lit seulement ce que la base montre à tout le monde (vd_public). Lancé par .github/workflows/pages.yml.
   À la main : node tools/pages.mjs            Essai avec la démo : node tools/pages.mjs --demo dossier */
import {readFileSync, writeFileSync, mkdirSync, rmSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), demo = process.argv.includes('--demo'), OUT = demo ? process.argv.at(-1) : ROOT;
const BASE = 'https://nathanpuisd.github.io/localdrop/'; /* à changer quand le nom de domaine sera acheté */
const read = f => readFileSync(join(ROOT, f), 'utf8');
const ctx = vm.createContext({window:{VDNET:{}, CAROTTE:{}}, localStorage:{getItem:() => null, setItem() {}}});
vm.runInContext(read('config.js') + read('site/art.js') + ';window.A = {CATS, art};window.MARK = ' + /window\.MARK = ('.*?');\n/.exec(read('entree.js'))[1] + ';' + (demo ? read('site/demo.js') + ';window.D = demoData();' : ''), ctx);
const {CATS, art} = ctx.window.A, MARK0 = ctx.window.MARK, C = ctx.window.VD_CONFIG;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const slug = s => String(s).replace(/œ/gi, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x';
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const TYPE = {boul:'Bakery', patis:'Bakery', pizza:'Restaurant', trait:'FoodEstablishment', fruit:'GroceryStore', bouch:'ButcherShop', epic:'GroceryStore', fleur:'Florist', autre:'FoodEstablishment'}, PLUR = {boul:'boulangeries', patis:'pâtisseries', pizza:'pizzerias', trait:'traiteurs', fruit:'primeurs', bouch:'boucheries', epic:'épiceries', fleur:'fleuristes', autre:'autres commerces'};
const DAY = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'], DAYE = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], WEEK = [1, 2, 3, 4, 5, 6, 0];

async function load() {
  if (demo) return ctx.window.D;
  const r = await fetch(C.url.replace(/\/+$/, '') + '/rest/v1/rpc/vd_public', {method:'POST', headers:{apikey:C.key, 'Content-Type':'application/json'}, body:'{}'});
  if (!r.ok) throw new Error('Base : ' + r.status);
  const j = await r.json(); if (!Array.isArray(j.shops)) throw new Error('Base : réponse inattendue'); return j;
}
/* Ville d'un commerce, d'après sa position. Gardée dans tools/villes.json pour ne demander qu'une fois. */
const CF = join(ROOT, 'tools/villes.json'), cache = existsSync(CF) ? JSON.parse(readFileSync(CF, 'utf8')) : {};
async function city(s) {
  const k = (+s.lat).toFixed(3) + ',' + (+s.lng).toFixed(3); if (cache[k]) return cache[k];
  await new Promise(ok => setTimeout(ok, 1200));
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=12&accept-language=fr&lat=${k.replace(',', '&lon=')}`, {headers:{'User-Agent':'static-pages-generator/1.0'}});
  if (!r.ok) throw new Error('Carte : ' + r.status); const a = (await r.json()).address || {};
  const v = a.city || a.town || a.village || a.municipality; if (!v) return null;
  return cache[k] = {v, cp:a.postcode || ''};
}

const page = ({path, title, desc, body, data, up, noindex}) => { const f = join(OUT, path, 'index.html'); mkdirSync(dirname(f), {recursive:true});
  writeFileSync(f, `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${BASE}${path}/">
<meta property="og:type" content="website"><meta property="og:site_name" content="Hopdurab"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${BASE}${path}/"><meta property="og:image" content="${BASE}icons/icon-512.png">
<link rel="icon" href="${up}icons/icon-192.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Urbanist:wght@400..800&amp;display=swap">
<link rel="stylesheet" href="${up}site/pages.css">
${(data || []).map(ld).join('\n')}
</head>
<body>
<header><a class="brand" href="${up}site/">${MARK0.split('@/').join(up)}</a><a class="b s" href="${up}site/#/offres">Offres du jour</a></header>
<main>
${body}
</main>
<footer><a href="${up}ville/">Toutes les villes</a><a href="${up}site/#/partenaire">Ouvrir un commerce</a><a href="${up}mentions.html">Mentions légales</a><a href="${up}conditions.html">Conditions d'utilisation</a><a href="${up}confidentialite.html">Confidentialité</a></footer>
</body>
</html>
`); };
const crumbs = l => ({'@context':'https://schema.org', '@type':'BreadcrumbList', itemListElement:l.map(([name, p], i) => ({'@type':'ListItem', position:i + 1, name, item:BASE + p}))});
const note = v => v.length ? (v.reduce((t, x) => t + x.stars, 0) / v.length).toFixed(1) : null, fr = n => String(n).replace('.', ',');

const D = await load(), shops = [];
for (const s of D.shops) { if (s.status !== 'active' || s.lat == null) continue; const c = await city(s); if (!c) { console.log('Ville inconnue, commerce ignoré'); continue; } const l = CATS[s.cat] ? s.cat : 'trait'; shops.push({...s, cat:l, city:c.v, cp:c.cp, cs:slug(c.v), rv:(D.reviews || []).filter(v => v.shopId === s.id), path:`commerce/${slug(s.name)}-${slug(c.v)}-${slug(s.id).slice(-6)}`}); }
for (const d of ['commerce', 'ville']) rmSync(join(OUT, d), {recursive:true, force:true});
const urls = ['site/'], cities = Map.groupBy ? Map.groupBy(shops, s => s.cs) : shops.reduce((m, s) => m.set(s.cs, [...(m.get(s.cs) || []), s]), new Map());
const card = (s, up) => `<li><a href="${up}${s.path}/">${art(s.cat)}<span><b>${esc(s.name)}</b><span>${esc(CATS[s.cat].l)} · ${esc(s.addr)}${note(s.rv) ? ` · ${fr(note(s.rv))} sur 5` : ''}</span></span></a></li>`;

for (const s of shops) {
  const n = note(s.rv), up = '../../', near = shops.filter(x => x.cs === s.cs && x !== s).slice(0, 6), kind = CATS[s.cat].l;
  page({path:s.path, up, title:`${s.name}, invendus à prix réduit à ${s.city} | Hopdurab`, desc:`Les invendus du jour de ${s.name}, ${kind.toLowerCase()} à ${s.city}, à prix réduit. Adresse, horaires, avis et paniers à réserver.`,
    data:[{'@context':'https://schema.org', '@type':TYPE[s.cat], name:s.name, url:`${BASE}${s.path}/`, address:{'@type':'PostalAddress', streetAddress:s.addr, addressLocality:s.city, ...(s.cp ? {postalCode:s.cp} : {}), addressCountry:'FR'}, geo:{'@type':'GeoCoordinates', latitude:s.lat, longitude:s.lng},
      ...(s.hours ? {openingHoursSpecification:WEEK.filter(d => s.hours[d]).map(d => ({'@type':'OpeningHoursSpecification', dayOfWeek:DAYE[d], opens:s.hours[d][0], closes:s.hours[d][1]}))} : {}), ...(n ? {aggregateRating:{'@type':'AggregateRating', ratingValue:n, reviewCount:s.rv.length}} : {})}, crumbs([[s.city, `ville/${s.cs}/`], [s.name, `${s.path}/`]])],
    body:`<p class="cr"><a href="${up}ville/${s.cs}/">Invendus à ${esc(s.city)}</a></p>
<div class="hd">${art(s.cat)}<div><h1>${esc(s.name)}</h1><p>${esc(kind)} · ${esc(s.addr)}${n ? ` · ${fr(n)} sur 5 (${s.rv.length} avis)` : ''}</p></div></div>
<section class="cta"><h2>Les paniers du jour</h2><p>Produits de la veille, dates proches, surplus. Tu réserves en ligne, sans frais, puis tu passes les chercher.</p><a class="b" href="${up}site/#/commerce/${encodeURIComponent(s.id)}">Voir ce qu'il reste aujourd\'hui</a></section>
${s.hours ? `<section><h2>Horaires</h2><table>${WEEK.map(d => `<tr><th>${DAY[d]}</th><td>${s.hours[d] ? `${esc(s.hours[d][0])} à ${esc(s.hours[d][1])}` : 'Fermé'}</td></tr>`).join('')}</table></section>` : ''}
${s.rv.length ? `<section><h2>Avis</h2>${[...s.rv].sort((a, b) => b.at - a.at).slice(0, 8).map(v => `<blockquote><b>${esc(v.name || 'Client')}, ${+v.stars} sur 5</b>${v.text ? `<p>${esc(v.text)}</p>` : ''}</blockquote>`).join('')}</section>` : ''}
${near.length ? `<section><h2>Aussi à ${esc(s.city)}</h2><ul class="ls">${near.map(x => card(x, up)).join('')}</ul></section>` : ''}`}); urls.push(s.path + '/');
}
for (const [cs, l] of cities) {
  const v = l[0].city, cats = Object.keys(CATS).filter(c => l.some(s => s.cat === c)), pl = l.length > 1 ? `${l.length} commerces` : '1 commerce';
  const list = (path, up, title, h1, intro, xs, more) => { page({path, up, title, desc:intro, data:[{'@context':'https://schema.org', '@type':'ItemList', name:h1, itemListElement:xs.map((s, i) => ({'@type':'ListItem', position:i + 1, name:s.name, url:`${BASE}${s.path}/`}))}],
    body:`${more ? `<p class="cr"><a href="../">Invendus à ${esc(v)}</a></p>` : ''}<h1>${esc(h1)}</h1><p class="in">${esc(intro)}</p>${!more && cats.length > 1 ? `<p class="ch">${cats.filter(c => l.filter(s => s.cat === c).length > 1).map(c => `<a class="b s" href="${slug(PLUR[c])}/">${esc(CATS[c].l)}</a>`).join('')}</p>` : ''}<ul class="ls">${xs.map(s => card(s, up)).join('')}</ul>
<section class="cta"><h2>Aujourd\'hui à ${esc(v)}</h2><p>Les offres changent chaque jour, selon ce qu'il reste en boutique.</p><a class="b" href="${up}site/#/offres">Voir les offres du jour</a></section>`}); urls.push(path + '/'); };
  list(`ville/${cs}`, '../../', `Invendus alimentaires à ${v}, à prix réduit | Hopdurab`, `Les invendus du jour à ${v}`, `${pl} à ${v} ${l.length > 1 ? 'vendent' : 'vend'} des produits de la veille, à date proche ou en surplus, à prix réduit : ${cats.map(c => PLUR[c]).join(', ')}.`, l);
  /* Une page par métier seulement s'il y a au moins deux commerces : Google n'aime pas les pages presque vides */
  for (const c of cats) { const xs = l.filter(s => s.cat === c); if (xs.length > 1) list(`ville/${cs}/${slug(PLUR[c])}`, '../../../', `Invendus de ${CATS[c].l.toLowerCase()} à ${v} | Hopdurab`, `Invendus de ${CATS[c].l.toLowerCase()} à ${v}`, `${xs.length} ${PLUR[c]} à ${v} vendent leurs invendus du jour à prix réduit.`, xs, true); }
}
page({path:'ville', up:'../', noindex:!shops.length, title:'Les villes de Hopdurab', desc:'Toutes les villes où des commerces vendent leurs invendus du jour à prix réduit.', body:`<h1>Toutes les villes</h1>${shops.length ? `<ul class="ls">${[...cities].sort((a, b) => a[1][0].city.localeCompare(b[1][0].city, 'fr')).map(([cs, l]) => `<li><a href="${cs}/"><span><b>${esc(l[0].city)}</b><span>${l.length > 1 ? l.length + ' commerces' : '1 commerce'}</span></span></a></li>`).join('')}</ul>` : '<p class="in">Les premiers commerces arrivent bientôt.</p>'}`});
if (shops.length) urls.push('ville/');
/* Sans aucun commerce, le dossier doit quand même exister : sinon l'enregistrement automatique échoue */
mkdirSync(join(OUT, 'commerce'), {recursive:true}); writeFileSync(join(OUT, 'commerce', '.gitkeep'), '');
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${BASE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
if (!demo) writeFileSync(CF, JSON.stringify(cache, null, 1) + '\n');
console.log(`${shops.length} commerce(s), ${cities.size} ville(s), ${urls.length} adresse(s) dans le sitemap`);
