# VoisiDrop

Les invendus de ton quartier, à prix cassés. Prototype d'app web (sauvegarde locale sur le téléphone).

## Mettre l'app en ligne gratuitement (GitHub Pages)

1. Crée un compte gratuit sur https://github.com
2. Clique sur **+** puis **New repository**, nomme-le `localdrop`, choisis **Public**, puis **Create repository**.
3. Clique sur **uploading an existing file** et glisse **tout le contenu** de ce dossier (`index.html`, `version.json`, `sw.js`, `manifest.webmanifest`, le dossier `icons`). Clique sur **Commit changes**.
4. Va dans **Settings** puis **Pages**. Dans **Branch**, choisis `main` et `/ (root)`, puis **Save**.
5. Après 1 à 2 minutes, l'adresse de l'app s'affiche : `https://TON-PSEUDO.github.io/localdrop/`

## L'installer sur iPhone

1. Ouvre l'adresse dans **Safari**.
2. Touche **Partager**, puis **Sur l'écran d'accueil**, puis **Ajouter**.

L'app s'ouvre en plein écran avec l'icône VoisiDrop.

Note : l'app s'appelait LocalDrop au début. L'adresse et le dépôt GitHub gardent le nom `localdrop` pour ne pas casser l'app déjà installée.

## Mises à jour

Chaque fois que de nouveaux fichiers sont envoyés sur GitHub, l'iPhone reçoit la nouvelle version à la prochaine ouverture de l'app (comptez jusqu'à environ 10 minutes, le temps que le cache de GitHub se vide).

## Hors ligne

`sw.js` garde une copie de l'app sur le téléphone : les réservations et les QR codes s'ouvrent sans réseau. Avec internet, c'est toujours la dernière version qui s'affiche. À chaque version, changer `VERSION` dans `index.html`, `version.json` et `CACHE` dans `sw.js`.
