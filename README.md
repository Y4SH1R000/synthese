# Synthèses ULB — BA1 Informatique

Site statique de synthèses de cours (révision, schémas, quiz, QCM), publié avec GitHub Pages.
Il marche aussi hors ligne : ouvre simplement `index.html` dans un navigateur.

| Cours | Dossier |
|---|---|
| INFO-F101 · Programmation (Python) | `syntheses/info-f101/` |
| INFO-F102 · Fonctionnement des ordinateurs | `syntheses/info-f102/` |
| MATH-F-114 · Logique, combinatoire, limites, dérivées, fonctions multivariées & intégrales | `syntheses/math-f114/` |
| MATH-F-117 · Mathématiques élémentaires | `syntheses/math-f117/` |
| PHYS-F-105 · La structure de l'Univers | `syntheses/phys-f105/` |
| ENVI-F-1001 · Sciences de la Terre, environnement & société | `syntheses/envi-f1001/` |
| Git · Gérer son code, seul et en groupe (hors cours, pour Projets d'informatique 1 et 2) | `syntheses/git/` |

Tout est décrit en détail dans [`docs/specs/SPEC.md`](docs/specs/SPEC.md).

## Comment c'est fait

- **HTML + CSS + JavaScript**, sans framework : un seul CSS (`assets/css/synthese.css`) et un seul moteur
  (`assets/js/engine.js`) pour toutes les pages.
- Chaque synthèse = `syntheses/<id>/index.html` (le texte du cours) + `syntheses/<id>/data.js` (les chapitres et
  les questions).
- Le moteur construit le sommaire, les mini-quiz, le QCM, le mode sombre et l'impression.

## Outils (facultatifs, pour modifier le site)

Il faut [Node.js](https://nodejs.org) et Microsoft Edge (pour les tests).

```
npm install          # une seule fois
npm run check        # À LANCER AVANT CHAQUE COMMIT : catalogue + vérifications + tests
npm run catalogue    # met à jour catalogue.js (cartes de l'accueil)
npm run verifier     # vérifie questions, titres, liens…
npm test             # tests navigateur (captures dans tests/captures/)
```

## Ajouter des questions

Ouvre `syntheses/<id>/data.js` et ajoute une ligne dans le tableau voulu :

```js
// QCM (la bonne réponse est TOUJOURS dans « bonne » ; l'ordre est mélangé à l'affichage)
{"ch":"c3","q":"Que vaut 2⁸ ?","bonne":"256","mauvaises":["128","255","512"],"explication":"2⁸ = 256."},
// Vrai/Faux
{"ch":"c4","texte":"`L.sort()` renvoie la liste triée.","vrai":false,"explication":"sort() trie en place et renvoie None."},
// Carte question / réponse
{"ch":"c2","question":"Combien de valeurs sur n bits ?","reponse":"2ⁿ valeurs."},
```

- `ch` = l'id d'un chapitre de la liste `chapitres` du même fichier.
- Dans les textes : `` `code` `` pour du code, ` ```…``` ` pour un bloc de code, `\( … \)` pour du LaTeX
  (cours avec `math: true`).
- Puis `npm run catalogue` et `npm run check`.

## Ajouter un chapitre

1. Dans `data.js`, ajoute une entrée à `chapitres` :
   `{"id":"c10","num":"10","titre":"Le titre du sommaire","court":"Libellé court (QCM)","couleur":"#0891b2"}`
2. Dans `index.html`, ajoute la section correspondante (avant les sections de quiz) :

```html
<section class="chapitre" id="c10">
<h2>Titre du chapitre</h2>
<p class="chapitre-sous-titre">Une phrase de résumé (facultatif).</p>

<h3 id="c10-intro"><span class="sn">10.1</span>Premier sous-sujet</h3>
<p>…</p>
<div class="encadre definition"><span class="encadre-titre">Définition</span>…</div>
<div class="encadre attention"><span class="encadre-titre">Piège</span>…</div>
<div class="encadre exemple"><span class="encadre-titre">Exemple</span>…</div>

<div data-mini-quiz data-type="qcm" data-ch="c10" data-n="5"></div>
</section>
```

Types d'encadrés : `definition`, `propriete`, `attention`, `retenir`, `formule` (encadrés pleins) ;
`exemple`, `astuce`, `complement`, `informaticien`, `annotation`, `preuve`, `info`, `ok`, `renforcement` (notes légères).

## Ajouter un cours

1. Crée `syntheses/<nouvel-id>/` en copiant `index.html` et `data.js` d'une synthèse existante.
2. Dans `data.js` : change `id` (= nom du dossier), `code`, `titre`, `accent`, `chapitres`, et vide les questions.
3. Dans `index.html` : change le `<title>` et remplace le contenu de `<main>` (voir « Ajouter un chapitre »).
   - LaTeX ? mets `math: true` dans `data.js`.
   - Python ? garde la ligne `<script src="../../assets/js/python-highlight.js"></script>` et utilise `<pre class="py">`.
4. `npm run catalogue` (la carte apparaît sur l'accueil), puis `npm run check`, puis commit.

## Publication

GitHub Pages, branche `main`, dossier racine (`/`). Le site n'est pas indexé par les moteurs de recherche
(`robots.txt` + balise `noindex`).

Les pages d'origine (`sources/`) ne sont pas dans le dépôt.
