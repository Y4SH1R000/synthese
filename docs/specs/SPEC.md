# Spec technique — site « Synthèses ULB »

État au 29/11/2026. Les specs d'origine de chaque page (avant migration) sont dans ce même dossier
(`spec-synthese-*.md`, `spec-technique-site-synthese-info-f102.md`) ; elles restent la référence pour le
**contenu**, ce document-ci décrit le **site**.

## 1. Objectif

Un site statique, publié sur GitHub Pages (dépôt public, non indexé), qui regroupe les synthèses de cours de
BA1 Informatique (ULB) :

- une **page d'accueil** avec une carte par synthèse ;
- un **design commun** (direction « Carnet ») et un **moteur commun** : un seul CSS, un seul JS ;
- chaque synthèse = **du contenu HTML + un fichier de données** (`data.js`) ;
- **aucune perte de contenu** par rapport aux 6 pages d'origine (vérifié par `tools/verifier.mjs`). La synthèse
  `git` a été écrite directement pour le site : elle n'a pas de page d'origine, donc pas de `tools/reference/git.json`
  (le vérificateur le signale par un avertissement, qui est normal).

| Dossier | Cours | Chapitres | QCM | Autres quiz |
|---|---|---|---|---|
| `info-f101` | INFO-F101 Programmation (Python) | 11 | 200 | 65 Vrai/Faux |
| `info-f102` | INFO-F102 Fonctionnement des ordinateurs | 10 parties | 322 | 46 cartes |
| `math-f114` | MATH-F-114 Logique, combinatoire, limites, dérivées, multivariées, intégrales | 6 | 136 | 25 mini-quiz dédiés (129 q.) |
| `math-f117` | MATH-F-117 Mathématiques élémentaires | 7 + ★ | 254 | mini-quiz tirés de la banque, 28 pages d'exercices |
| `phys-f105` | PHYS-F-105 La structure de l'Univers | 8 (+ ★, mémo, labo) | 168 | 52 Vrai/Faux, 8 calculateurs |
| `envi-f1001` | ENVI-F-1001 Sciences de la Terre, environnement | 10 | 292 | mini-quiz tirés de la banque |
| `git` | Git : gérer son code, seul et en groupe | 7 (+ mémo) | 57 | 14 Vrai/Faux, 14 cartes |

## 2. Architecture

```
index.html              accueil (body[data-page="accueil"])
catalogue.js            window.CATALOGUE — GÉNÉRÉ par tools/catalogue.mjs
assets/css/synthese.css le seul CSS (accueil + synthèses)
assets/js/engine.js     le seul moteur (accueil + synthèses)
assets/js/python-highlight.js   coloration Python (chargée par les pages qui ont du Python)
assets/fonts/           polices woff2 (Inter, Fraunces, JetBrains Mono, Caveat, Nunito) + licences
assets/vendor/mathjax/  MathJax 3 (tex-svg.js + extensions TeX), chargé seulement si math: true
syntheses/<id>/         index.html (contenu) + data.js (données) [+ labo.js, exercices/*.jpg]
tools/                  migration (usage unique), vérificateur, catalogue, palette, copie des ressources
tools/reference/*.json  comptes et titres figés des pages d'origine (filet de sécurité)
tests/                  Playwright (Edge installé, channel « msedge »), captures dans tests/captures/
sources/                pages d'origine — NON versionnées (.gitignore)
docs/design/            prototypes des 2 directions de design (historique du choix)
```

**Contraintes.** HTML/CSS/JS vanilla, sans framework ni bundler. Le site marche tel quel sur GitHub Pages
**et** en `file://` : aucune requête réseau (pas de `fetch`, polices et MathJax hébergés), les données sont des
fichiers `.js` qui définissent une variable globale. `<meta name="robots" content="noindex, nofollow">` sur
toutes les pages + `robots.txt` (`Disallow: /`) + `.nojekyll`.

**Chargement d'une synthèse.** Dans le `<head>` : `synthese.css`, `data.js`, les scripts propres au cours
(`python-highlight.js`, `labo.js`), puis `engine.js`. Le moteur applique le thème tout de suite (pas de flash),
puis, au chargement du DOM, construit l'en-tête, le sommaire et les quiz. Sans JavaScript, le contenu reste
lisible.

**Stockage navigateur.** Deux clés seulement, toujours dans un `try/catch` : `syntheses.theme`
(`light`|`dark`) et `syntheses.derniere` (id de la dernière synthèse ouverte, pour l'accueil).

## 3. Modèle de données (`syntheses/<id>/data.js`)

```js
window.SYNTHESE = {
  id: "info-f102",              // = nom du dossier
  code: "INFO-F102",
  titre: "Fonctionnement des ordinateurs",
  accent: "#7c3aed",            // couleur du cours (accueil, boutons, en-tête)
  math: false,                  // true → MathJax chargé ; \( \) et \[ \] rendus en SVG
  nomChapitres: "parties",      // facultatif : libellé sur la carte de l'accueil (défaut « chapitres »)
  motsCles: "…",                // facultatif : mots en plus pour le filtre de l'accueil
  chapitres: [                  // une entrée par <section class="chapitre">, dans l'ordre
    { id: "c1", num: "1", titre: "Qu'est-ce qu'un ordinateur ?", court: "Ordinateur", couleur: "#6366f1" },
    { id: "c3a", num: "III·A", titre: "…", court: "…", couleur: "#0891b2", partie: "Partie A · Sciences de la Terre" },
    { id: "cR", num: "★", titre: "Renforcement", court: "Renforcement", couleur: "#c8930a", qcmDefaut: false },
    { id: "quiz", num: "?", titre: "Quiz d'entraînement", court: "Quiz", couleur: "#ef4444", type: "quiz" }
  ],
  qcmConfig: { min: 10, max: 50, defaut: 20, presets: [10, 20, 30, 40, 50] },
  qcm: [        // banque du QCM (et des mini-quiz « qcm »)
    { ch: "c5", q: "Que vaut NAND(1, 1) ?", bonne: "0", mauvaises: ["1"], explication: "…", indice: "", html: false }
  ],
  vraiFaux: [ { ch: "c4", texte: "`L.sort()` renvoie la liste triée.", vrai: false, explication: "…" } ],
  cartes:   [ { ch: "c2", question: "…", reponse: "…" } ],
  miniQuiz: { "limB": [ { q: "…", bonne: "…", mauvaises: ["…"], explication: "…", indice: "…", html: true } ] }
};
```

- `chapitres[].type: "quiz"` : partie d'entraînement (masquée à l'impression, non comptée sur l'accueil).
- `chapitres[].partie` : libellé de groupe affiché dans le sommaire quand il change.
- `chapitres[].qcmDefaut: false` : chapitre décoché par défaut dans le QCM.
- Le QCM ne propose que les chapitres qui ont au moins une question.
- **Texte des questions** : le HTML est échappé, puis `` `code` `` → `<code>`, ` ```bloc``` ` → bloc de code,
  `\(…\)` passe tel quel (MathJax si `math: true`). Avec `html: true`, le texte est inséré **tel quel**
  (MATH-F-114 : `.binom`, `.frac`, `<sup>`/`<sub>`, `.integ` + `.indices.borne` pour ∫ et Σ avec bornes).
- La bonne réponse est toujours dans `bonne` : l'ordre des options est mélangé à l'affichage (Fisher-Yates).

## 4. Contenu HTML d'une synthèse (`syntheses/<id>/index.html`)

```html
<body data-page="synthese">
<main id="contenu">
  <header class="intro"> <span class="code-cours">…</span> <h1>…</h1> <p class="lead">…</p> </header>
  <section class="chapitre" id="c2">
    <h2>Représenter l'information : bits et bases</h2>
    <p class="chapitre-meta">Partie 2 · cours du 21/09…</p>        <!-- au-dessus du titre (facultatif) -->
    <p class="chapitre-sous-titre">…</p>                           <!-- sous le titre (facultatif) -->
    <h3 id="c2-hex" data-court="L'hexadécimal"><span class="sn">2.7</span>La base 16 (hexadécimal)</h3>
    <div class="encadre attention"><span class="encadre-titre">Piège classique</span>…</div>
    <div data-mini-quiz data-type="qcm" data-ch="c2" data-n="5"></div>
  </section>
  <footer class="pied-synthese">…</footer>
</main>
```

- Le moteur construit l'en-tête (« ← Toutes les synthèses », code + titre, thème, « Imprimer / PDF ») et le
  **sommaire** à partir des `section.chapitre` (données de `chapitres`) et des `h3[id]` / `h4[id]` qu'elles
  contiennent (`data-court` = libellé plus court dans le sommaire, `.sn` = numéro affiché).
- **Ids** : `c<N>` pour les chapitres numérotés (`c3a`, `cR` si le numéro affiché l'exige), un nom pour les
  parties hors chapitre (`revision`, `formules`, `memo`, `labo`, `quiz`, `qcm`), `c<N>-<slug>` pour les sous-sujets.

**Marqueurs déclaratifs remplis par le moteur :**

| Marqueur | Rôle |
|---|---|
| `<div data-mini-quiz data-type="qcm" data-ch="c3" data-n="5">` | N questions tirées de la banque du chapitre, correction immédiate, « Nouvelles questions » |
| `<div data-mini-quiz data-type="dedie" data-cle="limB" data-ch="c3" data-titre="…">` | questions propres (`miniQuiz[cle]`), bouton 💡 Indice |
| `<div data-mini-quiz data-type="vf" [data-ch]>` | Vrai/Faux, onglets par chapitre + total global (sans `data-ch` : tous) |
| `<div data-mini-quiz data-type="cartes" [data-ch]>` | question visible, réponse au clic, filtre par chapitre |
| `<div data-qcm>` | QCM personnalisable (§ 6) |
| `<div data-exercices data-pages="16-24">` | pages `exercices/p-16.jpg`… cachées, chargées au clic |
| `<div data-revision-formules>` (contient des `.fcard > .feq`) | mode « Cacher les formules » |

Les mini-quiz sont **repliés par défaut** (bouton avec `aria-expanded`) et construits à la première ouverture.

## 5. Design system (`assets/css/synthese.css`)

- **Direction « Carnet »** : fond papier chaud, titres Fraunces, texte Inter, code JetBrains Mono (sans
  ligatures), notes manuscrites Caveat ; Nunito pour les schémas d'INFO-F102 (dessinés pour elle).
  Polices hébergées (`assets/fonts/`), repli système, puis police « Symboles » (flèches, opérateurs, ☉ ☽ ⊕)
  et émojis.
- **Jetons** dans `:root` (surfaces, textes, bordures, rayons, ombres, espacements, typographie), redéfinis
  sous `:root[data-theme="dark"]`. Le moteur pose `data-theme` d'après le choix mémorisé, sinon
  `prefers-color-scheme` ; l'impression se fait toujours en clair.
- **Couleurs dérivées** (`color-mix`) d'une couleur de chapitre `--c` ou de cours `--accent` :
  `--c-encre` (texte coloré lisible), `--c-plein` (fond sous texte blanc), `--c-voile` (fond teinté).
- **Palette des schémas** : `--p-<teinte>-<nuance>` (palette Tailwind). En clair = couleur d'origine ; en sombre,
  nuance « miroir » (50↔950, 100↔900, 700→300…). Généré par `node tools/palette-css.mjs`.
- **Encadrés : un seul composant, 2 niveaux** — `<div class="encadre TYPE">` :
  - pleins (fond teinté + filet) : `definition`, `propriete`, `attention`, `retenir`, `formule` (variante `rose`) ;
  - notes légères (filet + étiquette en ligne) : `exemple`, `astuce`, `complement`, `informaticien`,
    `annotation` (écriture manuscrite `.hand`), `preuve`, `info`, `ok`, `renforcement`.

  Correspondance avec les anciennes classes : `.def`/`.box.def` → definition ; `.thm`/`.prop` → propriete ;
  `.exemple`/`.ex` → exemple ; `.astuce`/`.tip` → astuce ; `.piege`/`.warn`/`.trap`/`.bad` → attention ;
  `.retenir`/`.key`/`.keep` → retenir ; `.plus` → complement ; `.prof` → annotation ; `.cs` → informaticien ;
  `.renf` → renforcement ; `.proof`/`.formula`/`.info`/`.ok` → preuve/formule/info/ok.
- **Composants propres à un cours** (section 10 du CSS) : bits, cases mémoire, pile et pipeline (INFO-F102) ;
  déroulés et pile d'appels (INFO-F101) ; `.binom`, `.frac`, `.indices`, tables de vérité, Pascal, dominos
  (MATH-F-114) ; fiches de formules, mini-labo, `.vec`, chaînes (PHYS-F-105) ; chiffres clés (ENVI-F-1001).
- **Sommaire** : colonne collante, encadré « Tu es ici » (partie + sous-sujet), scrollspy, sous-liste dépliée
  pour la partie active seulement, défilement automatique ; sous 960 px, tiroir ouvert par un bouton
  (Échap, clic sur le voile ou sur un lien le referme). Pas de barre de progression de lecture.
- **Impression** (`@media print`, bouton « Imprimer / PDF » = `window.print()`) : A4, couleurs conservées,
  sommaire imprimé en tête, chaque chapitre sur une nouvelle page, quiz et sommaire latéral masqués,
  `break-inside: avoid` sur encadrés, tableaux, schémas, code.
- **Accessibilité** : vrais `<button>`, focus visible, flèches/Début/Fin dans les options de quiz et les onglets,
  `aria-expanded` / `aria-pressed` / `aria-current`, lien d'évitement, contrastes AA via `--c-encre`/`--c-plein`.

## 6. Comportement des quiz

**QCM (identique partout).**
1. Réglages : nombre de questions (curseur + champ + valeurs rapides synchronisés, borné à
   `[qcmConfig.min, qcmConfig.max]`, défaut 20), une case par chapitre (cochée sauf `qcmDefaut: false`),
   nombre de questions disponibles, « Tout cocher / Tout décocher », **« Correction immédiate » décochée par défaut**.
2. Tirage : **au moins 1 question par chapitre coché**, puis complément aléatoire sans doublon, mélange de
   l'ordre et des options. Pool trop petit → message et QCM plafonné. Plus de chapitres cochés que de
   questions demandées → le QCM monte à 1 question par chapitre (message).
3. Pendant : toutes les questions affichées, étiquette de chapitre colorée, réponse modifiable tant que ce n'est
   pas corrigé, barre collante « x / N répondues » + bouton Corriger.
4. Correction : s'il reste des questions sans réponse, 1er clic = avertissement + encadré orange, 2e clic =
   correction (comptées fausses). Vert/rouge + explication, score + %, message selon le score
   (≥ 90 / ≥ 70 / ≥ 50 / sinon), détail par chapitre avec lien, filtres Toutes / Mes erreurs / Réussies,
   « Refaire mes erreurs », « Nouveau QCM (mêmes réglages) », « Modifier les réglages ».

**Mini-quiz** : 4 types (§ 4), correction immédiate, bilan avec message (≥ 80 / ≥ 60 / sinon).

## 7. Outils (Node, hors site publié)

| Commande | Rôle |
|---|---|
| `npm run vendor` | recopie polices et MathJax de `node_modules` vers `assets/` |
| `node tools/palette-css.mjs` | régénère le bloc PALETTE du CSS |
| `npm run catalogue` | régénère `catalogue.js` (comptes + date du dernier commit de chaque dossier) |
| `npm run verifier` | vérifications de contenu (ci-dessous) |
| `npm test` | tests Playwright |
| `npm run check` | catalogue à jour + vérificateur + tests : **obligatoire avant chaque commit** |
| `node tools/migration/<id>.mjs --force` | migration d'origine (usage unique : écrase index.html et data.js) |

**Vérificateur** (`tools/verifier.mjs`) : questions valides (énoncé et bonne réponse non vides, options toutes
différentes — casse comprise —, chapitre existant) ; **aucune perte** par rapport à l'original (comptes par
chapitre ≥ référence, totaux du projet, titres h2/h3/h4 d'origine présents, nombre de schémas) ; liens
internes `#ancre` valides, ids uniques, sections ↔ `chapitres` ; marqueurs valides ; images d'exercices présentes ;
meta robots, pas de `onclick=`, pas d'`alert/confirm/prompt`.

**Tests Playwright** (`tests/`), pour chaque synthèse, en `file://` avec le réseau bloqué : aucune erreur
console ni requête externe ; QCM de 10 questions avec tous les chapitres (≥ 10, chaque chapitre présent),
avertissement puis correction, score et filtres ; ouverture et correction de chaque mini-quiz ; composants
propres (formules roses, mini-labo, exercices) ; mobile 390 px sans débordement + tiroir du sommaire ; mode
clair / sombre mémorisé ; textes des schémas SVG qui restent dans leur cadre ; accueil (cartes, filtre,
« Reprendre »). Captures dans `tests/captures/`.

## 8. Ajouter un cours

1. Créer `syntheses/<id>/` (minuscules, ex. `info-f103`) avec `index.html` (copier celui d'une synthèse
   existante et garder le `<head>`) et `data.js` (§ 3).
2. Écrire le contenu dans `<main>` : une `section.chapitre` par entrée de `chapitres`, des `h3[id]` avec `.sn`,
   les encadrés (§ 5) et les marqueurs de quiz (§ 4).
3. `math: true` si le cours contient du LaTeX ; ajouter `<script src="../../assets/js/python-highlight.js">`
   avant `engine.js` si le cours contient du Python (`<pre class="py">`).
4. `npm run catalogue`, puis `npm run check`, puis commit.

**Ajouter un chapitre** : une entrée dans `chapitres` (id, num, titre, court, couleur) + la `section.chapitre`
correspondante ; ses questions avec `ch: "<id>"`. **Ajouter des questions** : nouvelles entrées dans `qcm`
(ou `vraiFaux`, `cartes`, `miniQuiz`) ; le vérificateur signale le surplus sans le bloquer.

## 9. Décisions

| Décision | Raison |
|---|---|
| Direction de design A « Carnet », encadrés à 2 niveaux | Choix de l'utilisateur (trop d'encadrés pleins sinon) |
| Polices hébergées, pas Google Fonts | Hors ligne / `file://`, pas de requête vers Google, PDF identique à l'écran |
| `sources/` hors dépôt, références figées dans `tools/reference/` | Pages d'origine lourdes et liées à des artifacts privés ; la vérification reste possible |
| MATH-F-117 avec exercices (version du zip) | Demandé dans la consigne ; contenu identique à la version finale autonome |
| MATH-F-114 reste en Unicode + `.binom/.frac` | Passer à MathJax n'était ni trivial ni sans perte |
| Couleurs des schémas en variables de palette (exactes seulement) | Lisibles en mode sombre, rendu identique en clair ; dégradés conservés |
| Ids renumérotés (`p8`/`lm` d'INFO-F102 → `revision`/`c8`…) | Ids alignés sur les numéros affichés |
| Tests sur Edge installé (`msedge`) | Aucun navigateur à télécharger |

## 10. Points de contenu signalés (non modifiés)

Repris des specs d'origine ; **le texte des synthèses n'a pas été changé** sur ces points :

- **PHYS-F-105** : vitesse de libération 11 km/s (slide 57, ch. 5.3 et fiche rose) contre 11,2 km/s (ch. 4.1 et
  une question du QCM) ; l'exemple H₂/N₂ de la fiche « Condition d'échappement » est un ajout de Claude, non
  signalé dans la page ; coquilles des slides signalées (masse de la Terre « 53,98 », néon Z = 9, formulation
  Saturne/Jupiter) ; classement « à savoir appliquer / à comprendre » = suggestion non validée par le titulaire ;
  pas d'encadré rose détecté pour les cours 1, 3, 4 et 5.2.
- **ENVI-F-1001** : constante solaire 1370 W/m² (Regnier) et 1361 W/m² (Pattyn) ; 370 ppm (tableau du cours) ;
  « 1 ppm ≈ 2,1 GtC » ajouté par calcul ; H₂O ajouté pour équilibrer Ca²⁺ + 2HCO₃⁻ ⇌ CaCO₃ + CO₂ + H₂O ;
  « ≈ 8 GtC/an » lu sur un schéma ; « puis 7 » (limites planétaires) = interprétation.
- **MATH-F-114** : erreurs des sources signalées dans la page (colonne ¬p du slide 39, 2(2k²+2)+1 du syllabus,
  « x ≠ 0 » au lieu de « x ≠ a », « p(1,7) » au lieu de « p(1,17) ») ; fin du ch. 2 et du ch. 3 complétée par le syllabus.
- **MATH-F-117** : annotations manuscrites des slides non intégrées ; la note « Infos pratiques » parle des TP.
- **INFO-F101** : `time.clock()` des slides remplacé par `time.perf_counter()` (signalé dans la page) ; 125 QCM et
  les 65 Vrai/Faux vérifiés par relecture seulement ; Tris : 14 questions contre 22 en Séquences.
- **INFO-F102** : aucune carte question/réponse pour la partie 1 ; les 245 questions n'ont pas été relues par une
  seconde personne.

**Ajouts à partir des nouveaux PDF du cours** (novembre 2026, pages d'origine dans `sources/nouveaux/`) :

- **INFO-F102** : partie 9 « Interruptions, OS et gestion de la mémoire » (19, 23 et 26 novembre, 7 décembre ; le 26 : pagination à la demande,
  swap et défaut de page, sécurité, pagination de l'i486, gestion des processus ; le 7 : ordonnanceur, fichiers et blocs de la
  mémoire secondaire, FAT16, avec trois schémas redessinés ; d'après des notes manuscrites) ; la dernière
  diapo de l'exemple d'interruption affiche R1 = 20 et R2 = 30, inversés (signalé dans la page).
- **ENVI-F-1001** : chapitres S·I et S·II de J.-M. Decroly dans la Partie B ; les slides complètes du chapitre II (58 slides,
  décembre 2026) couvrent les parties 1 à 4 ; la partie 5 (« régimes de production post-capitalistes ») n'est que dans le
  plan, c'est signalé. Signalés aussi : louches interdites « au XIXᵉ » pour XXᵉ (slide 42), « la population fait du mal »
  pour la pollution (slide 46), téléphones × 6 à compter depuis 2011 (slides 15-16), citation sans auteur (slide 48) ; la
  ligne « moins de 5 ans » du tableau des quatre appareils est une somme calculée ici ; le seuil « 10 mg / m3 » de la diapo est lu 10 µg/m³ (signalé) ;
  les valeurs Londres / Delhi sont lues sur un graphique.
- **MATH-F-117** : renforcement R.4 « Les limites » (M. Leonora) ; coquilles du support signalées (dénominateur
  « 1 + sin x » dans l'exemple de l'Hospital, « 0 · (+∞) » pour x ln x) ; l'exercice e) « x · ln x² » est lu
  x · (ln x)², comme dans la solution du support. Renforcement R.5 « Dénombrement, binôme de Newton et triangle de
  Pascal » (M. Leonora, décembre 2026) ; erreurs du correctif signalées dans la page (cabinet à majorité de femmes :
  126 pour 66 ; « au moins une pièce bonne » : 20 pour 19 ; P₅ pour A₅⁴, même valeur ; « + 1 » final de (3x − 1)³) ;
  le total 66 · 165 · 28 du comité est calculé ici, le support ne le donne pas. Règle CSS ajoutée en section 10 :
  `.tableau td.formule` (dans une colonne de formules, MathJax ne rétrécit pas la formule sur téléphone).
  Renforcement R.6 « Calcul matriciel et systèmes d'équations linéaires » (M. Leonora, décembre 2026) : erreurs signalées
  dans la page (exemple de distributivité faux : 27 pour 33, AB et AC mal calculés ; signes du développement par la
  2ᵉ colonne ; système sans solution où « 4 + 9x₂ … » est lu 4x₁ et où la correction utilise 10 pour −10 ; indices de
  l'écriture abrégée ; condition « c₁ ≠ c₂ » lue c₁/b₁ ≠ c₂/b₂). La valeur y = 53/13 de la substitution est calculée ici.
- **MATH-F-114** : chapitre 4 « Fonctions dérivables » (slides annotées) ; « I \ {c} » de la slide 26 est lu
  I \ {a} (signalé) ; les deux schémas (accroissements finis, Taylor de sin) sont redessinés ; la phrase sur
  la vitesse du yoyo interprète le graphique de la slide 12.
- **PHYS-F-105** : chapitres 5.4 (petits corps), 6 (exoplanètes et recherche de la vie), 7 (galaxies) et 8
  (cosmologie) ; 2 formules roses de plus (vitesse radiale Doppler, densité d'une exoplanète : seules les slides du
  6.1 en ont) ; 2 calculateurs ajoutés (Doppler, loi de Hubble) ; l'encadré « la suite du cours » de l'aide-mémoire
  est mis à jour. Signalés dans la page : Cérès 1000 km (slide 5) contre ~940 km (slide 8) ; racine qui semble manquer
  dans Rp/a = (ΔF/F) tan(πΔt/P) (slide 26 du 6.1) ; acides aminés « à la base de l'ADN » (slide 8 du 6.2) ;
  le cours 8 appelle « amas local » ce que le chapitre 1 nomme Groupe local. Les deux schémas (Voie lactée, courbe de
  rotation) sont redessinés.
- **MATH-F-114, chapitre 5 « Fonctions multivariées »** (décembre 2026, slides annotées) et annotations de Taylor
  ajoutées au 4.5 (notation O/o, proposition R = o((x − a)ⁿ) et sa preuve). Les exemples et preuves laissés en blanc
  sur les slides 72 à 102 sont résolus dans des encadrés « Solution rédigée » (type `complement`), à vérifier avec
  le cours. Signalés dans la page : m et n inversés sur la slide 30 (corrigé par le professeur), « γ₁ » deux fois et
  t → 0 (slide 65), « u ∈ ℝ² » pour ℝⁿ (slide 82), « droite tangente » pour plan tangent (slide 88), « différentiable
  en f(a) » pour g(t) (slide 90), « de a » pour « de A » (slide 102).
- **MATH-F-114, chapitre 6 « Intégrales définies »** (décembre 2026, slides annotées) : TFA, intégrale de Riemann,
  propriétés, techniques, intégrales impropres, longueur d'une courbe, intégrales multiples ; schéma des aires inférieure
  et supérieure redessiné. Deux exemples laissés en blanc (Fubini, triangle) et trois calculs inachevés (x eˣ, t e^(−t²),
  ∬ (x² + y) dA) sont terminés dans des encadrés « Solution rédigée ». Signalés dans la page : « primitive de F »
  (slide 4), base [xᵢ, xᵢ₊₁] (slide 22), « f : [0, 1] → x » (slide 31), t e^(−x²) corrigé à la main (slide 45),
  γ arrivant dans ℝ au lieu de ℝ² (slide 56), « Int D₁ ∩ Int D₂ ≠ ∅ » à lire = ∅ (slide 72). Le PDF « Fonctions
  multivariées » renvoyé en même temps est identique à celui du chapitre 5 : rien à ajouter. Règles CSS ajoutées en
  section 10 : `.integ` (signe ∫ agrandi) et `.indices.borne` (bornes d'intégrale et de somme).
- **MATH-F-114, chapitre 3** (décembre 2026) : la version annotée des slides « Limites et continuité » ne diffère
  presque pas de celle déjà utilisée ; ajout des annotations qui manquaient (preuve du point 2 de la valeur absolue,
  distance, borne supérieure admise, lecture du tableau adhérence / intérieur, ensembles « à imaginer » avec une
  solution rédigée, δ = ε²/10 pour √x, « = » de O(g), preuve de la caractérisation de Landau, continuité locale).
  Coquille signalée : le développement du binôme de la slide 42 commence par (x 1) au lieu de (x 0).
- **MATH-F-114, slides annotées complètes et syllabus** (décembre 2026) : les PDF « Limites », « Dérivées », « Multivariées » et
  « Intégrales » renvoyés sont identiques à ceux déjà intégrés. Logique : lettres grecques, racine carrée, tables de vérité
  manuscrites des autres équivalences, ∃!. Combinatoire, annotée cette fois jusqu'à la slide 52 : rappel sur les ensembles
  (nouvelle section 2.0), règle du quotient sur l'exemple des 3 amis, 𝒫(Ω), preuve de l'inclusion-exclusion, formule du crible,
  applications au codage (271 codes) et aux probabilités (anniversaires, N = 29), preuve du binôme terminée dans un encadré
  « Solution rédigée ». Syllabus : conditions nécessaire et suffisante, table de vérité compacte, exemples de la mousse et du
  parapluie, énigme des cinq maisons, dérivée de la réciproque (Prop. 4.14), étude de x/(x² + 1) avec une esquisse dessinée ici,
  rappels de géométrie de ℝⁿ. Signalés dans la page : « √9 = 3 » dans la définition (slide 11 et syllabus), « f(x₁) ≠ x₂ »
  (slide 8 de combinatoire), en-tête (B ∨ ¬A) de la table manuscrite. Calculé ou interprété ici : réponse de l'énigme (en lisant
  « à gauche » comme « juste à gauche », sinon plusieurs solutions), P ≈ 0,68, raison probable du ⚠ à côté des glaces.
  La page charge `python-highlight.js` (`python: true`) pour le code de la factorielle (slide 26).
- **Git** (décembre 2026) : synthèse rédigée sans support de cours, d'après les deux objectifs annoncés par mail
  (bases de Git seul pour Projets d'informatique 1, travail en groupe pour Projet d'informatique 2). Commandes de
  Git 2.23+ (`switch`, `restore`) ; les menus de GitHub et GitLab cités peuvent changer. Règle CSS ajoutée en
  section 10 : `.tableau.commandes` (pas de coupure des commandes dans les tableaux, sur écran large).
- Les questions ajoutées (ENVI 92, MATH-F-117 54, MATH-F-114 149 avec les mini-quiz, INFO-F102 77 + 15 cartes,
  PHYS-F-105 87 + 21 Vrai/Faux, Git 57 + 14 Vrai/Faux + 14 cartes) n'ont pas été relues par une seconde personne.

**Textes d'interface adaptés** (pas du contenu de cours) : introductions des zones de quiz d'INFO-F102 et de
PHYS-F-105 (nouveau QCM, case « Correction immédiate ») ; légendes des anciens encadrés retirées (MATH-F-114,
MATH-F-117, INFO-F101) ; sommaires en cartes et puces de navigation des en-têtes retirés (remplacés par le
sommaire latéral).
