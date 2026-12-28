# Reprise — audit sécurité + renommage Yadurab

But de cette note : reprendre EXACTEMENT où on s'est arrêté, sur un autre PC.
Branche de travail : `audit-securite` (PAS encore sur `main`, donc rien n'est publié).

## Où on en est
Audit de sécurité du site/app VoisiDrop (dépôt `localdrop`, publié sur GitHub Pages).
Le back-end Supabase a été audité à fond ET attaqué en direct (lecture seule) : **il tient parfaitement**
(RLS partout, schéma `vd` privé, fonctions SECURITY DEFINER avec search_path fixe, `vd_public` ne fuit
aucune donnée privée ; en anonyme toutes les fonctions sensibles renvoient « permission refusée », tables = 404).
Côté client : aucun XSS (tout passe par `esc()`), jeton d'auth jamais envoyé ailleurs qu'à Supabase, pas de secret dans le dépôt.

## Corrections déjà appliquées (dans les 6 fichiers modifiés, non commitées au départ)
1. **SRI (intégrité) sur les 4 ressources chargées depuis le CDN jsdelivr**, dans les 3 chargeurs :
   - `index.html` : objet `const SRI = {...}` ajouté après l'objet `LIB`, et le chargeur `lib()` applique `integrity`+`crossOrigin='anonymous'`.
   - `site/site.js` : `const SRI = {...}` + `lib` modifié pareil.
   - `admin.js` : chargeur `leaflet` : `integrity`+`crossOrigin` ajoutés en dur sur le `<link>` et le `<script>`.
   Empreintes sha384 utilisées (leaflet@1.9.4, jsqr@1.4.0, qrcode-generator@1.4.4) :
   - leaflet.js  : sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH
   - leaflet.css : sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H
   - jsQR.js     : sha384-b5Ya4Bq3qCyz39m2ISh+4DxjAIljdeFwK/BsXLuj9gugaNwAcj/ia15fxNZL9Nlx
   - qrcode.js   : sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k
2. **Content-Security-Policy** (meta http-equiv) ajoutée juste après `<meta charset="utf-8">` dans
   `index.html`, `site/index.html`, `admin.html` (CSP complète) et `confidentialite.html` (CSP allégée).
   Sources autorisées : script/style 'self' 'unsafe-inline' + cdn.jsdelivr.net ; font gstatic ;
   img 'self' data: blob: jsdelivr tile.openstreetmap.org images.unsplash.com ;
   connect 'self' + ihtflfmzudcapspaaisy.supabase.co + nominatim.openstreetmap.org + recherche-entreprises.api.gouv.fr.

## Vérifs déjà faites (OK)
- Supabase (fetch vd_public) = 200, Nominatim = 200, police Urbanist chargée, SITE charge Leaflet+qrcode via SRI : tout OK sous CSP.
- Régression trouvée et corrigée : photos de démo sur `images.unsplash.com` → ajouté à img-src.

## Fait en version 4.1
- `routing.openstreetmap.de` ajouté à la CSP de `index.html` (sinon les tournées passaient en estimation à vol d'oiseau).
- Cartes de l'app, du site et de l'admin vérifiées sous CSP + SRI.
- Renommage VoisiDrop → Yadurab ; clés internes gardées ; ancien nom remplacé à la réception des messages de la base.

## Liste d'origine (1 à 4 faits ; reste le 5, le rapport final)
1. Re-vérif rapide : confirmer que les cartes de l'APP et de l'ADMIN se chargent bien (Leaflet) après ajout CSP+SRI
   (le test précédent n'a pas pu sonder leur portée JS, mais le SITE prouve que les empreintes/CSP sont bonnes).
   Le plus simple : lancer un petit serveur local et ouvrir une fiche avec carte dans l'app + la carte quartiers de l'admin.
2. **Renommer VoisiDrop → Yadurab PARTOUT** (app, site, admin, logo, splash, affiche/poster, manifest, textes).
   NE PAS changer : nom du dépôt `localdrop`, l'URL GitHub Pages, ni la clé localStorage `localdrop.v1` (compat données/install).
   (Le nom Yadurab est confirmé par l'utilisateur. Rappel : clés localStorage internes comme `voisidrop.auth`, `voisidrop.base`,
    `voisidrop.push`, `voisidrop.seek`, `voisidrop.site.pos`, `voisidrop.mode` — à GARDER telles quelles pour ne pas déconnecter/réinstaller.)
3. **Bump de version** dans les 3 endroits : `VERSION` dans index.html, `version.json`, `CACHE` dans sw.js
   (ex. passer à `yadurab-4.1` / `4.1` ou `voisidrop-4.1`/`4.1` — choisir, cohérent partout).
4. **Mettre en ligne** : merge `audit-securite` → `main`, puis push (PowerShell : PATH Machine+User, `git -c core.safecrlf=false add -A`,
   commit avec `Co-Authored-By: Claude ...`, `git push -q origin main`), puis attendre que `version.json?t=random` renvoie la nouvelle version.
5. **Écrire le rapport de sécurité final en français** (ce que j'ai testé, trouvé, corrigé) — l'utilisateur l'attend à la fin.

## Règles métier (déjà décidées, NE PAS re-proposer)
Pas de frais client ; commission 20 % (décidé le 28/12/2026, avant : 15 %), frais de carte compris ; pas de panier minimum ; un seul paiement pour plusieurs paniers du même commerce ; un virement par mois le 5 ; Boost optionnel 4,99 €/mois (max 3 commerces). Hopdurab Pro optionnel 14,99 €/mois (un seul prix pour toutes les boutiques, premier mois offert) : tout le reste reste gratuit, pas de commission réduite, pas de baisse de prix automatique. Commandes pour un autre jour : gratuites pour tous, même commission de 20 %. Panier de la semaine : 4 semaines payées d'avance.
DA depuis la 4.9 (24/12/2026) : titres en Baloo 2 (fichiers dans fonts/), mascotte carotte et potager dans carotte.js + carotte.css (communs site et app), menu du bas sur téléphone, Pro en vert profond et orange. Non retenus par Nathan : nouvelle famille de dessins, couleur par métier, ambiance selon l'heure, tampons animés. Paiement simulé.

## Infos utiles
- Supabase : URL https://ihtflfmzudcapspaaisy.supabase.co ; clé publishable (publique) sb_publishable_Sn-_89F__ZVZhwvH-tn-wA_rddFdu7n.
  NE JAMAIS mettre de clé service_role / secret dans le dépôt ou config.js.
- Version en 3 endroits : VERSION (index.html), version.json, CACHE (sw.js).
- esc() = échappement HTML, défini dans index.html, site/site.js, admin.js.
