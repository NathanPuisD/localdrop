# Hopdurab

Les invendus de ton quartier, à prix cassés. App pour téléphone et ordinateur. Sans base en ligne, elle marche en démo, avec une sauvegarde sur l'appareil.

## Mettre l'app en ligne gratuitement (GitHub Pages)

1. Crée un compte gratuit sur https://github.com
2. Clique sur **+** puis **New repository**, nomme-le `localdrop`, choisis **Public**, puis **Create repository**.
3. Clique sur **uploading an existing file** et glisse **tout le contenu** de ce dossier (tous les fichiers, et les dossiers `icons`, `lang` et `supabase`). Clique sur **Commit changes**.
4. Va dans **Settings** puis **Pages**. Dans **Branch**, choisis `main` et `/ (root)`, puis **Save**.
5. Après 1 à 2 minutes, l'adresse de l'app s'affiche : `https://TON-PSEUDO.github.io/localdrop/`

## L'installer sur iPhone

1. Ouvre l'adresse dans **Safari**.
2. Touche **Partager**, puis **Sur l'écran d'accueil**, puis **Ajouter**.

L'app s'ouvre en plein écran avec l'icône Hopdurab.

Note : l'app s'est appelée LocalDrop, VoisiDrop, puis Yadurab. Les clés internes (`voisidrop.*`, `localdrop.v1`, le préfixe `VOISIDROP:` des QR codes) gardent ces noms exprès, pour ne déconnecter personne. L'adresse et le dépôt GitHub gardent le nom `localdrop` pour ne pas casser l'app déjà installée.

## Mises à jour

Chaque fois que de nouveaux fichiers sont envoyés sur GitHub, l'iPhone reçoit la nouvelle version à la prochaine ouverture de l'app (comptez jusqu'à environ 10 minutes, le temps que le cache de GitHub se vide).

**Important :** les fichiers doivent être à la racine du dépôt. Il faut glisser le contenu du dossier `Hopdurab`, jamais le dossier lui-même.

## Hors ligne

`sw.js` garde une copie de l'app sur le téléphone : les réservations et les QR codes s'ouvrent sans réseau. Avec internet, c'est toujours la dernière version qui s'affiche. À chaque version : `node tools/version.mjs 4.6`. Ce numéro est changé partout, et c'est lui qui dit à l'app et au site de se recharger tout seuls.

## Langues

Dix langues : français (dans `index.html`), anglais (`EN` et `ENR` dans `index.html`), et huit fichiers dans `lang/` (es, it, de, pt, nl, pl, tr, ar), chargés seulement si besoin. Un texte absent d'un fichier s'affiche en anglais.

- `d` : texte français => traduction.
- `p` : phrases avec des valeurs, rangées par position dans `ENR`. Toujours ajouter un nouveau motif **à la fin** de `ENR`, sinon les numéros se décalent.

Ces traductions sont à faire relire avant un vrai lancement. L'espace admin reste en français ou en anglais.

## GPS

L'ordre et la durée des tournées viennent de `routing.openstreetmap.de` (gratuit, public) ; sans réponse, l'app estime en ligne droite. La recherche d'adresse du commerçant passe par Nominatim (OpenStreetMap).

## Site web et admin
- `site/` : le site web (accueil, offres, page commerce, devenir partenaire, mon compte, espace commerçant). Mêmes comptes et même base que l'app. En dix langues : `site/lang.js` choisit la langue (choix en bas de page, sinon celle de l'app, sinon celle du navigateur) et charge `site/lang/xx.js`. Un texte absent reste en français. L'affiche de vitrine reste toujours en français.
- Sur un ordinateur, l'adresse habituelle ouvre le site. `index.html?app` ouvre toujours l'app. `site/?demo` montre le site avec des données inventées.
- `site/compte.js` et `site/compte.css` : page Mes réservations (`#/reservations`), menu du compte et Paramètres (`#/parametres`). Les allergies, les adresses Maison et Travail et l'affichage restent dans le navigateur ; l'avatar et les choix de notification sont rangés dans `users.g`.
- `admin.html` : l'administration pour ordinateur.
- Espace commerçant : tout compte peut remplir la demande (`site/#/pro`, ou Profil dans l'app). Le commerce reste invisible jusqu'à la validation dans l'admin.

## Mettre la base en ligne (Supabase)

Tant que `config.js` est vide, tout reste en démo et rien n'est synchronisé entre les appareils.

1. Crée un compte et un projet sur https://supabase.com. Garde le mot de passe de la base pour toi.
2. Dans **SQL Editor**, colle tout `supabase/schema.sql`, puis **Run**.
3. Dans **Authentication > Providers > Email**, coupe **Confirm Email** pendant les tests.
4. Dans **Settings > API Keys**, copie la clé **publishable**. Mets-la dans `config.js` avec l'adresse du projet. Jamais la clé secrète ni le mot de passe.
5. Crée ton compte dans l'app, puis lance dans **SQL Editor** : `select vd.make_owner('ton e-mail');`

Base déjà installée ? Colle seulement `supabase/ajout-site.sql`, puis **Run** : le résultat attendu est « Base à jour, version 3.2 ». Il peut être relancé sans perdre de données.

Puis colle `supabase/ajout-compte.sql`, **Run** : résultat attendu « Base à jour, version 4.4 ». Il active les choix de notification, les heures calmes, la liste des appareils connectés et le changement d'e-mail.

### Notifications quand l'app est fermée

1. Colle d'abord le bloc SQL ci-dessus.
2. Dans **Edge Functions > Deploy a new function > Via Editor**, donne le nom `notif`, remplace le code par `supabase/functions/notif/index.ts`, puis **Deploy**. Aucun secret à remplir.
3. Dans l'app : **Profil > Paramètres > Notifications > Activer**. Sur iPhone, il faut iOS 16.4 ou plus et l'app ajoutée à l'écran d'accueil.

### Vrais e-mails (à partir de la version 4.7)

Ce qui part tout seul : confirmation de réservation avec le ticket, rappel avant le retrait, annulation, remboursement, suivi d'une inscription de commerce. Ce qui part de Supabase : confirmation du compte, mot de passe oublié, changement d'adresse.

1. **SQL Editor** : colle `supabase/ajout-emails.sql`, **Run**. Résultat attendu : « Base à jour, version 4.7 ». Ce fichier passe aussi la commission à 15 % et active le paiement groupé. À coller en dernier, après les deux autres.
   Ensuite, colle `supabase/ajout-pro.sql`, **Run** : résultat attendu « Base à jour, version 4.8 ». Il ajoute Hopdurab Pro, les commandes pour un autre jour et le panier de la semaine. C'est toujours le dernier à coller.
   Enfin, colle `supabase/ajout-fraicheur.sql`, **Run** : résultat attendu « Base à jour, version 5.0 ». Il ajoute la date limite des produits, les boucheries et épiceries, la question avant la fermeture, les sauvegardes et la limite des comptes tout neufs. 
   Ensuite `supabase/ajout-jardin.sql` (5.2), `supabase/ajout-roles.sql` (5.3), puis `supabase/ajout-commission.sql` : la commission passe à 20 % partout, résultat attendu « Base à jour, commission à 20 % ».
   En dernier `supabase/ajout-google.sql` : l'administration demande le mot de passe même après une connexion Google, résultat attendu « Base à jour, version 5.9 ».
   Puis `supabase/ajout-charte.sql` : la base garde la preuve que chacun a accepté les conditions, résultat attendu « Base à jour, version 6.0 ».
   Puis `supabase/ajout-virements.sql` : le bouton « Verser » et les factures, résultat attendu « Base à jour, version 6.2 ». Remplace aussi le code de la fonction `notif` : c'est elle qui joint la facture à l'e-mail.
   Puis `supabase/ajout-notifications.sql` : l'administration voit combien de personnes vont recevoir une notification, résultat attendu « Base à jour, version 6.6 ».
2. **Brevo** : crée un compte, valide l'adresse d'envoi, puis crée une clé API et une clé SMTP. L'offre gratuite s'arrête à 300 e-mails par jour.
3. **Edge Functions > Secrets** : ajoute `BREVO_KEY` (la clé API) et `MAIL_FROM` (l'adresse validée). Jamais dans le code ni dans `config.js`.
4. **Edge Functions > notif** : remplace le code par `supabase/functions/notif/index.ts`, puis **Deploy**.
5. **Authentication > Emails > SMTP Settings** : active, avec les informations SMTP données par Brevo.
6. **Authentication > Emails > Templates** : colle `confirmer-inscription.html` dans Confirm signup, `mot-de-passe-oublie.html` dans Reset password, `changer-adresse.html` dans Change email address (dossier `supabase/modeles-email`).
7. En dernier, **Authentication > Providers > Email** : active **Confirm Email**. Pas avant l'étape 5, sinon les nouveaux clients risquent de ne pas recevoir leur code.

Avec une adresse Gmail comme expéditeur, beaucoup de messages finissent en indésirables. Il faut un nom de domaine, validé dans Brevo.

À tester avec de faux comptes avant tout vrai client. Le paiement est simulé.

## Sauvegardes (à partir de la version 5.0)

- Chaque nuit, la base garde une copie d'elle-même, pendant 7 jours : tout sauf les photos et les clés d'envoi. Elle protège d'une erreur, pas de la perte de la base entière.
- Dans l'admin, **Réglages > Sauvegarde > Télécharger la sauvegarde** : à faire une fois par semaine. Le fichier contient des noms et des e-mails : ne le mets jamais sur GitHub.
- Pour remettre ce qui manque : `supabase/restaurer.sql`.

## Connexion avec Google (à partir de la version 5.8)

1. **console.cloud.google.com/auth** : projet Hopdurab, application « Externe », puis un client OAuth « Application Web ». Origine JavaScript : `https://nathanpuisd.github.io`. URI de redirection : `https://ihtflfmzudcapspaaisy.supabase.co/auth/v1/callback`.
2. **Supabase > Authentication > URL Configuration > Redirect URLs** : `https://nathanpuisd.github.io/localdrop/**`.
3. **Supabase > Authentication > Sign In / Providers > Google** : activer, coller l'identifiant et le code secret. Le secret ne va nulle part ailleurs.

Le bouton apparaît tout seul dans l'app et sur le site. Au changement de nom de domaine, refaire les points 1 et 2 avec la nouvelle adresse.

## Papiers des commerçants (à partir de la version 6.1)

Un PDF par commerce et par mois : le virement, la facture de commission, le détail des ventes. Rien ne part tout seul : le propriétaire appuie sur « Verser » dans l'admin, page Virements, une fois le mois fini. La base fige alors les ventes, donne un numéro à la suite et enregistre le PDF (`vd.payouts`). Il part par e-mail et reste dans l'espace du commerçant, sur le site et dans l'app. Source du dessin : `tools/facture/facture.src.js`, puis `python3 build.py` dans ce dossier.

Avant les vrais paiements : remplir `societe` dans `config.js`, brancher Stripe dans `vd_pay`, puis `update vd.settings set live = true where id = 1;`. Les numéros passent alors de TEST à F, et la mention « Modèle » disparaît. Les PDF ne sont pas dans la sauvegarde : la copie des ventes y est, elle permet de les refaire. À partir du 1er septembre 2027, ces factures devront passer par une plateforme agréée : le PDF ne suffira plus.

## Changer les conditions d'utilisation

La version acceptée est la date écrite en haut de `conditions.html`. Si le texte change : change cette date, et la même dans `CHARTE` au début de `entree.js` (les contrôles vérifient qu'elles vont ensemble). L'ancien texte reste dans l'historique du dépôt : c'est lui qui prouve ce que chacun a accepté. Les comptes existants ne sont pas réinterrogés : préviens-les par un message.

## Protection contre les robots

Toujours active : un compte de moins de 24 h ne peut pas réserver plus de 6 paniers, et les propriétaires sont prévenus si 40 comptes sont créés en une heure.

En plus, un contrôle « pas un robot » à l'inscription et à la connexion, à activer dans cet ordre :
1. Crée un compte sur Cloudflare, puis un widget **Turnstile** pour l'adresse du site. Il donne une clé du site (publique) et une clé secrète.
2. Mets la clé du site dans `config.js`, à la ligne `robot`, et mets le site en ligne.
3. Seulement après, dans Supabase, **Authentication > Attack Protection** : active le captcha, choisis Turnstile et colle la clé secrète. Jamais dans `config.js`.

## Mettre une nouvelle version en ligne

On envoie sur la branche `avant`, jamais directement sur `main`. `.github/workflows/tests.yml` vérifie le code et les traductions, installe la base deux fois, puis refait le parcours d'un client dans un vrai navigateur. Si tout est bon, la version passe sur `main` et sort. Sinon, le site en ligne ne bouge pas.

À la main : `node tests/code.mjs`, `tests/base.sh` et `python tests/site.py`.

## Pages pour Google (commerces et villes)

`tools/pages.mjs` fabrique `commerce/`, `ville/` et `sitemap.xml` à partir des commerces actifs. `.github/workflows/pages.yml` le lance trois fois par jour. Ne pas modifier ces pages à la main : elles sont refaites. Quand le nom de domaine sera acheté, changer `BASE` dans `tools/pages.mjs` et les adresses en haut de `site/index.html`.

## Juridique

`mentions.html`, `conditions.html` et `confidentialite.html`. Les passages surlignés en rose sont à compléter, puis à faire relire avant l'ouverture au public.
