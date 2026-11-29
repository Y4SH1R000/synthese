# Spec technique : synthèse interactive ENVI-F-1001

## 1. Objectif et périmètre

**Ce qui était demandé :** une synthèse de tout le cours « Sciences de la Terre, Environnement & Sociétés », faite à partir de 8 PDF :
- 7 PDF sur la Terre (Prof. P. Regnier) : Chapitre 1, Chapitre 2, Chapitre 3 partie 1, Chapitre 3 partie 2, Chapitre 4, Chapitre 5, Chapitre 6 ;
- 1 PDF sur l'environnement et les sociétés (Prof. F. Pattyn) : `1001-LimitesPlanetaires`.

Contraintes données :
- des sujets, des sous-sujets et un sommaire ;
- un mini-quiz à la fin de chaque chapitre ;
- un QCM final de 10 à 50 questions au choix, tirées au hasard parmi 200 ;
- un rendu en HTML pour que les quiz soient interactifs.

**Ce qui a été livré :** une seule page HTML autonome, publiée comme artifact claude.ai privé.
- Titre : « Synthèse – Sciences de la Terre, Environnement & Société »
- Lien : https://claude.ai/artifact/1jTVLYczUiv5RENpQ7hXAy
- Slug : `05ed9000-07fa-46a5-b98d-b268a6af29ba`
- Version : `1795014305-fdac`
- Visibilité : `read: owner`

**Hors périmètre (rien de tout ceci n'a été fait) :**
- export PDF ;
- sauvegarde de la progression ;
- figures ou images tirées des PDF.

## 2. Architecture

**Fichiers de travail** (dans le conteneur de la session, pas sur l'ordinateur de l'utilisateur) :

| Fichier | Rôle |
|---|---|
| `/home/claude/src/*.txt`, `*.c.txt` | Texte extrait des PDF : version `-layout`, puis version compactée |
| `/home/claude/build/content1.html` | Chapitres I, II, III·A |
| `/home/claude/build/content2.html` | Chapitres III·B, IV, V, VI |
| `/home/claude/build/content3.html` | Limites planétaires (partie B) |
| `/home/claude/build/q1.js` … `q4.js` | Banque de questions : constantes `Q1`, `Q2`, `Q3`, `Q4`, `Q4b` |
| `/home/claude/build/template.html` | CSS, structure, JS, avec les marqueurs `%%NAV%%`, `%%SOM%%`, `%%CONTENT_A%%`, `%%CONTENT_B%%`, `%%QUESTIONS%%` |
| `/home/claude/build_page.py` | Assemblage final |
| `/home/claude/synthese_sciences_terre.html` | Page produite (≈169 Ko), publiée sous le nom `index.html` |

**Ordre des blocs dans la page :**
1. menu latéral fixe (sommaire en accordéon) ;
2. bandeau d'en-tête ;
3. sommaire en cartes ;
4. « Partie A · Sciences de la Terre » : 7 sections ;
5. « Partie B · Environnement & Société » : 1 section ;
6. section `#final` (QCM) ;
7. pied de page.

**Les 8 sections :**

| Identifiant | Titre court | Couleur |
|---|---|---|
| `ch1` | I · Système Terre | `#2563eb` |
| `ch2` | II · Bilan énergétique | `#ea580c` |
| `ch3a` | III·A · Terre fluide | `#0891b2` |
| `ch3b` | III·B · Terre solide | `#b45309` |
| `ch4` | IV · Daisyworld | `#16a34a` |
| `ch5` | V · Cycle du carbone | `#7c3aed` |
| `ch6` | VI · Évolution | `#db2777` |
| `lp` | Limites planétaires | `#0d9488` |

- Les sous-sujets sont des `<h3 id="ch1-1">` et suivants.
- Chaque section se termine par `<div class="miniquiz" id="{chap}-quiz" data-chap="{chap}">`. L'`id` est ajouté au moment du build.

## 3. Stack technique

- **Page :** HTML5, CSS et JavaScript sans framework, tout dans un seul fichier.
  - Seule ressource externe : Google Fonts (Inter et Fraunces).
  - Les couleurs de chapitre passent par les variables CSS `--c` (couleur principale) et `--cl` (fond clair).
- **Extraction des PDF :** `pdftotext` (poppler), puis `tr` et `sed` pour compacter le texte.
- **Build :** script Python 3 qui fait des remplacements par regex dans le gabarit. Il n'y a pas de bundler.
- **Validation de la banque :** script Node.js. Il vérifie que chaque entrée a 7 champs de type chaîne non vides, que les 4 options sont différentes, qu'aucune question n'est en double et que le chapitre existe.
- **Tests :** Playwright avec Google Chrome sans interface. Le script vérifie l'absence d'erreurs JS, un mini-quiz, un QCM de 10 questions, le mode « correction à la fin » et l'affichage mobile à 390 px de large. Résultat : 40 questions de mini-quiz affichées et aucune erreur.
- **Hébergement :** artifact claude.ai, publié avec `publish_files`.

## 4. Fonctionnalités implémentées

**Sommaire**
- Il est généré au build à partir des `<h3 id>` de chaque section, sous deux formes :
  - dans le menu latéral : un `<details>` par chapitre (le chapitre I est ouvert par défaut), avec les liens « ↑ Début du chapitre », un lien par sous-sujet et « 🧠 Mini-quiz » ;
  - en haut de la page : une grille de cartes colorées, avec une carte de plus pour le QCM final.
- Sous 980 px de large, le menu sort de l'écran. Le bouton « ☰ Sommaire » en bas à droite l'ouvre, et il se referme quand on clique sur un lien.

**Contenu**
- Les sous-sujets sont présentés avec des encadrés : `def`, `key` (préfixé « ⭐ À retenir »), `info`, `warn`, `ok`, `bad`, `formula` (formules mises en valeur avec `.eq`).
- Il y a aussi des tableaux, des grilles de cartes, des chiffres clés (`.keynums`) et des étapes numérotées (`ol.steps`).

**Mini-quiz (un par chapitre)**
- 5 questions tirées au hasard parmi celles du chapitre, dans la même banque que le QCM final.
- Le bouton « 🔄 Nouvelles questions » refait un tirage.
- Quand on clique sur une réponse :
  - toutes les options se verrouillent ;
  - la bonne réponse passe en vert, et la réponse choisie en rouge si elle est fausse ;
  - l'explication s'affiche (✅ Correct ! ou ❌ Incorrect, avec la bonne réponse).
- Après les 5 réponses, le score s'affiche avec un message : 5/5 « 🏆 Parfait ! », 3 ou 4 « 👍 Bien ! », sinon « 📖 Relis le chapitre. »

**QCM final (`#final`)**
- Réglages :
  - curseur de 10 à 50 questions, 20 par défaut ;
  - une puce cochable par chapitre (toutes cochées au départ), avec le nombre de questions disponibles ;
  - case « correction immédiate », cochée par défaut ;
  - le texte « N questions disponibles » se met à jour, et le bouton de lancement est désactivé quand la sélection est vide.
- Tirage :
  - mélange de toutes les questions des chapitres choisis, puis on garde les `min(n, taille du pool)` premières ;
  - les options sont mélangées à chaque affichage.
- Déroulement :
  - une question à la fois, avec « Question i / N », une barre de progression, un bouton « ✖ Abandonner » (retour aux réglages) et un bouton « Suivant → » qui n'est actif qu'après une réponse ;
  - en mode correction immédiate : comme le mini-quiz, avec un « Score provisoire » ;
  - en mode correction à la fin : aucune indication de juste ou faux. La réponse choisie est surlignée en violet, les autres sont estompées, et le texte affiché est « Correction à la fin ».
- Résultats :
  - score « g / N » et pourcentage ;
  - message selon le résultat : ≥ 90 % excellent, ≥ 70 % très bien, ≥ 50 % correct, sinon relire ;
  - détail par chapitre en couleur (vert ≥ 70 %, orange ≥ 50 %, rouge en dessous), avec un lien « revoir » vers le chapitre ;
  - liste des erreurs avec leur explication ;
  - un `<details>` « Voir toutes les questions avec la bonne réponse » ;
  - bouton « 🔁 Nouveau QCM ».

**PDF :** les PDF ont seulement servi de source. Il n'y a ni export PDF ni impression : la page n'a aucun bouton pour ça.

## 5. Modèles de données

**Format source d'une question :** un tableau de 7 chaînes. La bonne réponse est toujours en 3e position.

```js
// [chapitre, question, BONNE réponse, faux1, faux2, faux3, explication]
["ch2","Quelle serait la température moyenne de surface de la Terre sans effet de serre ?",
 "−18 °C","0 °C","15 °C","−55 °C",
 "Sans effet de serre, la Terre serait 33 °C plus froide, soit −18 °C (255 K)."]
```

**Format normalisé au chargement :**

```js
{ id: 0, c: "ch2", q: "…", ok: "−18 °C", bad: ["0 °C","15 °C","−55 °C"], e: "…" }
```

**Chapitres** (constante `CH` : identifiant → nom affiché et couleur) :

```js
const CH={ch1:["I · Système Terre","#2563eb"],ch2:["II · Bilan énergétique","#ea580c"],
 ch3a:["III·A · Terre fluide","#0891b2"],ch3b:["III·B · Terre solide","#b45309"],
 ch4:["IV · Daisyworld","#16a34a"],ch5:["V · Cycle du carbone","#7c3aed"],
 ch6:["VI · Évolution","#db2777"],lp:["Limites planétaires","#0d9488"]};
```

**Répartition de la banque (200 questions, vérifiée par le script Node) :**

| ch1 | ch2 | ch3a | ch3b | ch4 | ch5 | ch6 | lp |
|---|---|---|---|---|---|---|---|
| 23 | 25 | 25 | 27 | 20 | 25 | 20 | 35 (30 dans `Q4` + 6 dans `Q4b` − 1 supprimée) |

**Réglages du QCM :** ils ne sont pas stockés dans un objet. Ce sont les champs du formulaire `#nq` (range 10–50, valeur 20), les cases `#chips input` (identifiants de chapitre) et `#imm` (booléen). Pendant une partie, l'état est `list` (questions tirées), `i` (index en cours) et `ans` (tableau de `{g: booléen, it: question}`).

## 6. Décisions

Aucun choix n'a été rejeté par l'utilisateur pendant la conversation. Voici les décisions prises et les options écartées.

| Décision | Alternative écartée | Raison |
|---|---|---|
| Page HTML publiée comme artifact | Type d'artifact Docs ou Design, ou simple fichier `.html` | HTML demandé explicitement pour l'interactivité ; l'artifact se garde et se partage facilement |
| Mini-quiz tirés dans la banque des 200 | Questions de mini-quiz séparées | Nouveaux tirages possibles et pas de deuxième banque à maintenir. Effet secondaire : des questions se retrouvent dans les deux |
| Bonne réponse toujours en 3e position dans la source, mélange à l'affichage | Stocker l'index de la bonne réponse | Moins de risques d'erreur à la rédaction |
| Exactement 200 questions : 6 retirées puis 6 ajoutées sur l'ozone, les forêts et la désertification | Garder 200 sans questions sur l'ozone | La partie Limites planétaires n'avait au départ aucune question sur l'ozone |
| Questions retirées : température de Vénus, répartition des puits depuis 1870, valeur de 1 atm, densité du noyau, 1 GtC en kg, valeur du Sverdrup | — | Jugées moins importantes. Ces notions restent dans le texte de la synthèse |
| Score provisoire masqué en mode « correction à la fin » | Le laisser affiché | Il révélait si la réponse précédente était juste (repéré pendant les tests) |
| Pas de `localStorage` | Sauvegarder la progression | Non demandé |
| Un seul fichier, contenu écrit à la main par chapitre | Composants ou pages séparées | Plus simple à publier en un seul artifact |

## 7. Extraits de code clés

**Normalisation de la banque et affichage d'une question** (dans `template.html`) :

```js
const BANK=[...Q1,...Q2,...Q3,...Q4,...Q4b].map((r,i)=>({id:i,c:r[0],q:r[1],ok:r[2],bad:[r[3],r[4],r[5]],e:r[6]}));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

function renderQ(item,n,onAnswer,showTag){
  const d=document.createElement("div");d.className="q";
  const opts=shuf([{t:item.ok,g:1},...item.bad.map(t=>({t,g:0}))]);
  // … une option = un bouton ; au clic : tout se désactive, .good sur la bonne,
  // .wrong sur le mauvais choix, ajout de .expl, puis onAnswer(!!o.g,item)
  return d;
}
```

**Mini-quiz :**

```js
document.querySelectorAll(".miniquiz").forEach(box=>{
  const c=box.dataset.chap;const pool=BANK.filter(x=>x.c===c);
  function draw(){ /* en-tête + bouton "Nouvelles questions" → draw */
    const sel=shuf(pool).slice(0,5); /* renderQ … score affiché quand done===5 */ }
  draw();
});
```

**Lancement du QCM final :**

```js
FQ.querySelector("#go").onclick=()=>{
  const ks=[...chips.querySelectorAll("input:checked")].map(x=>x.value);
  const pool=BANK.filter(x=>ks.includes(x.c));
  start(shuf(pool).slice(0,Math.min(+nq.value,pool.length)),FQ.querySelector("#imm").checked)};
```

**Assemblage** (`build_page.py`, en résumé) :

```python
for sec in re.finditer(r'<section class="chap" id="(\w+)" style="--c:(#\w+);--cl:(#\w+)">(.*?)</section>',allc,re.S):
    # titre, numéro et h3 → <details> pour le menu + .somcard pour le sommaire
fix=lambda s: re.sub(r'<div class="miniquiz" data-chap="(\w+)"></div>',
                     r'<div class="miniquiz" id="\1-quiz" data-chap="\1"></div>',s)
t=t.replace('%%NAV%%',…).replace('%%SOM%%',…).replace('%%CONTENT_A%%',fix(A))\
   .replace('%%CONTENT_B%%',fix(Bc)).replace('%%QUESTIONS%%',qs)
```

## 8. Points ouverts / TODO

**Contenu à vérifier sur les slides :**
- Constante solaire : 1370 W/m² dans le cours de Regnier, 1361 W/m² dans celui de Pattyn. Les deux valeurs sont indiquées avec leur source.
- CO₂ : la valeur de 370 ppm est celle du tableau du cours.
- L'équivalence « 1 ppm ≈ 2,1 GtC » **ne vient pas du cours** : elle a été ajoutée par calcul (600 GtC / 280 ppm).
- H₂O a été ajouté dans l'équation `Ca²⁺ + 2HCO₃⁻ ⇌ CaCO₃ + CO₂ + H₂O` pour qu'elle soit équilibrée. La slide du chapitre I ne l'a pas.
- « ≈ 8 GtC/an » d'émissions fossiles est lu sur un schéma du chapitre V.
- L'explication d'une question sur les limites planétaires dit « 6 sur 9 dépassées selon Richardson et al. 2023, puis 7 ». Le « puis 7 » est une interprétation de la liste à 7 éléments du cours.

**Fonctionnel :**
- Pas d'export PDF ni d'impression.
- Pas de sauvegarde de la progression ni de l'historique des scores.
- Les figures, schémas et graphiques des PDF ne sont pas repris : seul le texte a été extrait.

**Technique :**
- Le mode « correction à la fin » est fait en remplaçant après coup le `onclick` des options. C'est fragile : il faudrait plutôt passer un paramètre à `renderQ`.
- La constante `Q4b` porte mal son nom. Il faudrait la fusionner avec `Q4` ou la renommer.
- Le contrôle de doublons ne regarde que le texte exact des questions, pas les questions qui se ressemblent.
- Les mini-quiz et le QCM final partagent la même banque, donc des questions se répètent.
- L'artifact est privé. Pour le partager, il faut le faire depuis sa page sur claude.ai.
