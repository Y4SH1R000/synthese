# Synthèses ULB — règles du projet

Site statique (GitHub Pages, dépôt public) qui regroupe des synthèses de cours de BA1 Informatique (ULB).
Spec complète : `docs/specs/SPEC.md` (architecture, modèle de données, design, quiz, ajout d'un cours). Mode d'emploi : `README.md`.

## Règles

- **Toujours répondre et commenter le code en français.**
- **HTML + CSS + JavaScript vanilla**, sans framework ni bundler. Le site doit marcher tel quel sur GitHub Pages **et** en `file://` : pas de `fetch()`, les données sont des fichiers `.js` qui définissent une variable globale.
- **Ne jamais réécrire le contenu pédagogique** (texte, schémas, questions) sans demande explicite. Les erreurs des slides signalées dans le texte sont volontaires : ne pas les « corriger ».
- Pas de `alert` / `confirm` / `prompt`. Pas de gestionnaire `onclick="…"` dans le HTML.
- `localStorage` : seulement `syntheses.theme` et `syntheses.derniere`, toujours dans un `try/catch`.
- Design sobre : encadrés à 2 niveaux (pleins : définition, propriété, attention, à retenir, formule ; tous les autres sont des notes légères). Ne pas alourdir sans montrer une capture.
- **Commits : l'utilisateur doit être le seul contributeur.** Auteur = l'identité Git locale du dépôt ; **aucune ligne `Co-Authored-By`** ni signature d'outil dans les messages de commit (ni dans les descriptions de pull request).
- **Avant chaque commit** : `npm run check` (catalogue à jour + `tools/verifier.mjs` + tests Playwright). Tout doit passer.
- Le vérificateur interdit toute **perte** par rapport aux pages d'origine (`tools/reference/*.json`) ; ajouter des questions est permis.
- Ne relance pas `tools/migration/<id>.mjs --force` : ces scripts ont servi une fois et écraseraient les modifications faites depuis dans `index.html` / `data.js`.
- Nouveaux composants : un seul CSS commun (section 10 « composants propres à certains cours »), couleurs via les jetons ou `--p-*`, testés en clair, en sombre et à 390 px.

## Organisation

- `index.html` + `catalogue.js` (généré par `node tools/catalogue.mjs`) : accueil.
- `assets/css/synthese.css` : seul CSS. `assets/js/engine.js` : seul moteur (sommaire, quiz, QCM, thème, impression).
  `assets/js/python-highlight.js` : coloration Python (chargé par une balise `<script>` dans les pages qui ont du `<pre class="py">`). `assets/vendor/mathjax/` : MathJax 3 (pages avec `math: true`).
- `syntheses/<id>/index.html` (contenu + marqueurs `data-mini-quiz`, `data-qcm`, `data-exercices`, `data-revision-formules`) et `data.js` (`window.SYNTHESE`). PHYS-F-105 a en plus `labo.js` (calculateurs), MATH-F-117 `exercices/*.jpg`.
- `tools/` : migration (`tools/migration/`, usage unique), vérification, catalogue, palette. `tools/reference/*.json` : comptes et titres figés des pages d'origine.
- `sources/` : pages d'origine, **non versionnées** (`.gitignore`), référence locale uniquement.
- `tests/` : Playwright (Edge installé, `channel: 'msedge'`), captures dans `tests/captures/` (non versionnées).
- Couleurs des schémas : variables `--p-<teinte>-<nuance>` (palette Tailwind, inversée en mode sombre) — `node tools/palette-css.mjs` régénère le bloc dans le CSS.

## Commandes

```
npm install            # outils de dev (le site publié n'en dépend pas)
npm run vendor         # recopie polices + MathJax depuis node_modules vers assets/
npm run catalogue      # régénère catalogue.js
npm run verifier       # vérifications de contenu
npm test               # tests Playwright
npm run check          # tout ce qu'il faut avant un commit
```
