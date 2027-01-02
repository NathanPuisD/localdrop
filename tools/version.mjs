/* Change la version partout d'un coup : node tools/version.mjs 4.6
   C'est ce numéro qui dit aux téléphones et aux navigateurs de se mettre à jour tout seuls. */
import {readFileSync, writeFileSync} from 'node:fs';
const v = process.argv[2]; if (!/^\d+(\.\d+)+$/.test(v || '')) { console.error('Exemple : node tools/version.mjs 4.6'); process.exit(1); }
const put = (f, list) => { let s = readFileSync(f, 'utf8'); for (const [re, to] of list) { if (!re.test(s)) throw new Error(`${f} : ${re} introuvable`); s = s.replace(re, to); } writeFileSync(f, s); };
put('version.json', [[/"version": "[\d.]+"/, `"version": "${v}"`]]);
put('sw.js', [[/'voisidrop-[\d.]+'/, `'voisidrop-${v}'`]]);
put('index.html', [[/VERSION = '[\d.]+'/, `VERSION = '${v}'`]]);
/* Le numéro dans l'adresse des fichiers évite de mélanger une page neuve et de vieux scripts */
put('site/index.html', [[/VD_VERSION = '[\d.]+'/, `VD_VERSION = '${v}'`], [/((?:src|href)="(?:\.\.\/)?(?:carotte|suivi|fidele|glisse|jardin|entree|ouverture|config|api|lang|art|demo|site|pro|plus|suite|compte|atout|commerce|abonnes|aide|profil|accueil)\.(?:js|css))(?:\?v=[\d.]+)?"/g, `$1?v=${v}"`]]);
console.log('Version ' + v);
