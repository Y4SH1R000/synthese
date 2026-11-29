# Spec technique : synthèse interactive PHYS-F-105 « La structure de l'Univers »

Résumé factuel de ce qui a été construit dans la conversation du 12 au 17 novembre 2026. Tout ce qui est décrit ici existe dans la version publiée (v3). Les éléments non faits sont listés en section 8.

---

## 1. Objectif et périmètre

**Objectif.** Une page de révision unique qui synthétise tout le cours PHYS-F-105 (ULB, cours à option, suivi hors filière physique par un étudiant en informatique), avec des quiz interactifs pour s'auto-évaluer avant l'examen, qui est un QCM.

**Contraintes exprimées par l'utilisateur :**
- Synthèse avec sujets, sous-sujets et sommaire.
- Mini-quiz et QCM interactifs à la fin.
- Compléments de base ajoutés à partir de connaissances générales, en plus des slides.
- Adaptation à la filière informatique. L'introduction du cours précise ce qu'un non-physicien doit savoir : astronomie descriptive et culture générale ; le projet de 12 h (lois de Kepler, forces de marée) est réservé aux physiciens ; pour les autres, le projet est une sélection de médias.
- Format HTML, pour l'interactivité.
- Demande ajoutée ensuite : une partie dédiée aux **formules encadrées en rose** dans les PDF, à connaître par cœur.

**Sources d'entrée (13 PDF) :**
- Introduction 2026
- Chapitre 1 : Notre place dans l'Univers hiérarchisé
- Chapitres 2.1, 2.2, 2.3, 2.4 (mouvement diurne, révolution annuelle, planètes et éclipses, modèles du monde)
- Cours 3.1 et 3.2 (classer les étoiles, Soleil, énergie et nucléosynthèse)
- Cours 4a (évolution) et 4b (formation des étoiles)
- Chapitres 5.1, 5.2, 5.3 (formation du Système solaire, planètes, système Terre-Lune)

**Hors périmètre :** les chapitres ultérieurs du plan du cours (petits corps, exoplanètes, galaxies, cosmologie) n'étaient pas dans les PDF fournis. La page n'en contient qu'un aperçu de quelques lignes, marqué « Complément ».

---

## 2. Architecture

**Un seul fichier HTML autonome** : balisage, CSS et JS dans le même fichier, données des quiz en ligne dans le script. Pas d'autres fichiers, pas d'images externes. Les schémas sont en SVG inline ou en tableaux HTML.

- Fichier source (dans la session) : `/home/claude/synthese-structure-univers.html`, environ 1 500 lignes, environ 147 Ko.
- Mise en page : grille à 2 colonnes, avec un sommaire fixe à gauche (`nav.toc`, 280 px, `position: sticky`) et le contenu à droite (`main`, `max-width: 74ch`). Sous 900 px, une seule colonne, et le sommaire devient un `<details>` repliable.

**Ordre des sections (ancres `id`) :**

| # | id | Contenu |
|---|----|---------|
| 0 | `intro` | Mode d'emploi : ce que l'intro exige des non-physiciens, légende des encadrés et des étiquettes de formules |
| ★ | `roses` | Les 21 formules encadrées en rose (ajoutée en v2) |
| 1 | `ch1` (`ch1-echelles`, `ch1-histoire`) | Puissances de 10, interactions, historique des décentrements |
| 2 | `ch2` (`ch2-1` … `ch2-4`) | Rotation diurne, révolution annuelle, planètes, Lune et éclipses, modèles du monde |
| 3 | `ch3` (`ch3-1` … `ch3-3`) | Magnitudes, diagramme H-R, spectres, corps noir ; Soleil ; fusion et nucléosynthèse |
| 4 | `ch4` (`ch4-1`, `ch4-2`) | Évolution stellaire selon la masse ; milieu interstellaire et formation des étoiles |
| 5 | `ch5` (`ch5-1` … `ch5-3`) | Formation du Système solaire, fiches des planètes, Terre-Lune |
| 6 | `memo` | Aide-mémoire : chiffres clés, formules, coquilles repérées dans les slides |
| 7 | `lab` | Mini-labo : 6 calculateurs |
| 8 | `mini` | Mini-quiz vrai/faux par chapitre |
| 9 | `qcm` | QCM d'entraînement |

**Composants visuels réutilisés (classes CSS) :**
- `.callout.key` (À retenir), `.callout.trap` (Piège QCM), `.callout.cs` (Vu par un informaticien), `.callout.plus` (Complément hors slides)
- `.formula` avec les étiquettes `.lvl.apply` (« à savoir appliquer »), `.lvl.understand` (« à comprendre ») et `.lvl.pink` (« encadrée en rose », et dans ce cas `.formula.is-pink`)
- `.fcard` : fiche d'une formule rose (section ★)
- `.table-wrap` (tableaux avec défilement horizontal), `.figure` (SVG), `.flow` (chaînes d'étapes)

---

## 3. Stack technique

| Élément | Choix |
|---|---|
| Langages | HTML5, CSS, JavaScript ES5 (`var`, `function`, une IIFE en `"use strict"`) |
| Bibliothèques JS | Aucune |
| Polices (Google Fonts) | Fraunces (titres), IBM Plex Sans (texte), IBM Plex Mono (formules), plus Noto Sans Math et Noto Sans Symbols 2 en secours pour les symboles (ajoutées en v3) |
| Thème | Clair et sombre : jetons CSS dans `:root`, redéfinis sous `@media (prefers-color-scheme: dark)` et `:root[data-theme="dark"]` |
| Hébergement | Artifact claude.ai, privé au propriétaire. Slug `fc812f00-7357-400c-a47d-322b57818625`, URL https://claude.ai/artifact/YBTgwVHRzfgExzr7Z2m3gQ |
| Publication | `publish_files` (fichier → `index.html`), puis republications avec `base_version` |
| Build | Aucun. Les modifications ont été faites par des scripts Python ponctuels (remplacements de chaînes) |
| Outillage côté session | `pdftotext -layout` (extraction du texte des PDF) ; PyMuPDF (détection des encadrés roses) ; Playwright + Google Chrome headless (captures de vérification) |

**Versions publiées :**

| Version | Id | Changement |
|---|---|---|
| v1 | `1794483654-dd21` | Synthèse complète, mini-labo, mini-quiz, QCM de 70 questions |
| v2 | `1794932507-68d6` | Section ★ formules roses, étiquettes roses dans le texte, 11 QCM « formules », mode « Cacher les formules » |
| v3 | `1794932715-22e9` | Correction des symboles mal affichés (vecteurs, ⇔, ⟨ ⟩) et polices de secours |

**Jetons CSS (thème clair) :** `--bg #f3f5f9`, `--surface #fff`, `--ink #172033`, `--muted #58637a`, `--line #d9dfea`, `--accent #2b4fc4`, `--sun #b86e00`, `--info #0f766e`, `--warn #b42318`, `--ok #157a3c`, `--pink #c2188f`, chacun avec sa variante `-soft`.

---

## 4. Fonctionnalités et comportement exact

### 4.1 Sommaire
- Liste à deux niveaux (chapitres, puis sous-sections), liens d'ancre, `scroll-behavior: smooth` (désactivé si `prefers-reduced-motion`).
- Fixe à gauche sur ordinateur. Sous 900 px, `<details open>` repliable.
- L'entrée « ★ Formules encadrées en rose » est en gras, placée juste après « Mode d'emploi ».
- Pas de routage par hash ni de surlignage de la section active.

### 4.2 Contenu de la synthèse
- Le texte vient des slides, réorganisé. Les ajouts hors slides sont isolés dans les encadrés « Complément » : unités ua, al et pc ; redshift et loi de Hubble ; classes spectrales OBAFGKM ; « poussières d'étoiles » ; CO₂ actuel ; aperçu de la suite du cours.
- Encadrés « Vu par un informaticien » : magnitudes et décibels, coordonnées écran et coordonnées monde, épicycles et overfitting, fréquences qui battent, boucle de rétroaction (PID), principe de Pauli et clé primaire, demi-vie et décroissance exponentielle, etc.
- Schémas : diagramme H-R (SVG), ligne des glaces (SVG), destin d'une étoile selon sa masse (tableau), cycle de la matière et formation stellaire (`.flow`).

### 4.3 Section ★ formules roses (v2)
- 21 fiches regroupées par chapitre : 2.1 (3), 2.2 (2), 2.3 (4), 2.4 (6), 5.1 (2), 5.3 (4).
- Chaque fiche contient : le nom, la source (« ch. X · slide N »), la formule (`.feq`), la liste des symboles (`<dl>`) et un exemple chiffré ou une explication du sens.
- Bouton « Cacher les formules » / « Afficher les formules » : active ou désactive la classe `.recall` sur `#fwrap`. Les formules sont alors floutées (`filter: blur(7px)`) et toute révélation précédente est réinitialisée.
- En mode caché, un clic (ou Entrée / Espace, car `.feq` a `tabindex=0`) révèle ou recache une formule.
- Bouton « Tout révéler ». Le compteur affiche « N formules » hors mode caché, et « n / 21 révélées » en mode caché.
- Dans les chapitres, les 8 formules déjà présentes qui sont roses dans les slides reçoivent l'étiquette « encadrée en rose » et une bordure rose. Pour 3 d'entre elles, l'étiquette « à comprendre » a été retirée (pendule de Foucault, relation synodique, température d'équilibre).
- Un encadré « Pièges » termine la section : signe + ou − selon le type de planète, unités de P²/a³ = 1/M, ϖ donne des parsecs, δ négative en hiver.

### 4.4 Mini-labo (6 calculateurs, recalcul à chaque saisie)

| Calculateur | Entrées | Calcul |
|---|---|---|
| Hauteur max | λ, δ (préréglages : solstices et équinoxe) | `h = 90 − |λ| + (λ≥0 ? δ : −δ)` ; si h > 90, h = 180 − h ; si h < 0, « ne se lève jamais » |
| Kepler 3 | P (ans), M (M☉) | `a = cbrt(M·P²)` en ua |
| Durée de vie | M, L (4 préréglages tirés du tableau du cours) | `t = 1e10 · M / L` ans, affiché en millions ou en milliards d'années |
| Parallaxe | ϖ (″) | `d = 1/ϖ` pc et `d × 3,26` al |
| Synodique → orbitale | type (inférieure / supérieure), P_syn (j) | `1/P_o = 1/365,25 ± 1/P_syn` ; message d'erreur si P_syn ≤ 365,25 j pour une supérieure |
| Magnitudes | m_A, m_B | rapport d'éclat `10^(0,4·|Δm|)` et nom de l'étoile la plus brillante |

### 4.5 Mini-quiz vrai/faux
- 31 affirmations réparties en 5 onglets (un par chapitre : 6, 7, 6, 6, 6).
- Un clic sur Vrai ou Faux verrouille la question (boutons désactivés, la bonne réponse en style primaire). Le retour s'affiche : « Correct. » ou « Raté : c'est vrai/faux. », suivi de l'explication.
- Score global affiché sous les onglets : « Total mini-quiz : x juste(s) sur y répondue(s) · 31 questions ».
- L'état est gardé en mémoire uniquement (`miniState`). Il est perdu au rechargement de la page.

### 4.6 QCM
- 81 questions à 4 choix et une seule bonne réponse. Répartition : ch. 1 = 8, ch. 2 = 17, ch. 3 = 16, ch. 4 = 13, ch. 5 = 16, formules roses (`c:6`) = 11.
- Barre d'outils fixe (`position: sticky`) : filtre par chapitre (Tous, 1 à 5, ★ Formules roses), « Mélanger », « Refaire mes erreurs », « Recommencer », score et barre de progression.
- **Répondre** : un clic enregistre `answers[indexQuestion] = indexOptionOriginal`. Les boutons sont désactivés, la bonne option devient `.right` (vert) et l'option choisie, si elle est fausse, `.wrong` (rouge). Le retour affiche « Bonne réponse. » ou « Mauvaise réponse : la bonne est X. », suivi de l'explication.
- **Étiquette** sur chaque question : « ch. N », ou « ★ formule rose » pour `c:6`.
- **Mélanger** : mélange de Fisher-Yates de l'ordre des questions **et** de l'ordre des options de chaque question. Les réponses déjà données restent valides, car elles sont stockées par index d'option original.
- **Refaire mes erreurs** : calcule la liste des questions répondues faux dans le filtre courant (`retrySet`), **efface ces réponses** (le score baisse donc d'autant), puis n'affiche que ces questions. Le bouton devient « Voir toutes les questions ». Si aucune erreur : « Aucune erreur à refaire dans cette sélection… ».
- **Changer de filtre** quitte le mode erreurs.
- **Recommencer** : remet à zéro les réponses, l'ordre des questions et l'ordre des options.
- **Score** : « justes / répondues · répondues sur total » pour le filtre courant. Quand toutes les questions du filtre sont répondues (hors mode erreurs), un bandeau affiche le pourcentage et un message (≥ 80 %, ≥ 60 %, sinon).
- Pas de persistance : tout est perdu au rechargement de la page.

### 4.7 PDF
- Les PDF n'ont servi que de **sources**. La page n'offre ni export PDF ni lien vers les PDF.
- Détection des encadrés roses :
  1. Les dessins vectoriels de chaque page sont lus avec PyMuPDF. Un trait ou un remplissage est retenu s'il est « rose » (r > 0,75, b > 0,45, g < 0,75, r − g > 0,2) et mesure plus de 30 × 10 pt. Le texte situé dans le rectangle est extrait.
  2. Les pages sont rastérisées à 30 dpi et les pixels roses comptés, pour attraper les cas que l'étape 1 aurait ratés.
  3. Les pages candidates ont été vérifiées à l'œil sur des planches de miniatures. Faux positif écarté : le rose de la slide 31 du ch. 2.4, qui correspond à des flèches de force et non à un encadré.

---

## 5. Modèles de données

Toutes les données sont des littéraux JS en ligne dans le `<script>`. Il n'y a pas de fichier JSON séparé ni de configuration externe.

### 5.1 Mini-quiz : `MINI`
Un tableau de chapitres. Chaque affirmation est un tuple `[énoncé, réponseVraie, explication]`.
```js
var MINI = [
  { t: "1. Notre place", q: [
    ["Une étoile à neutrons a une densité comparable à celle d'un noyau atomique.", true,
     "Une masse solaire à la densité nucléaire tient dans ~6,6 km de rayon."],
    ["Le Soleil se trouve au centre de la Voie lactée.", false,
     "Shapley (1917) a montré qu'il est en banlieue, à ~26 000 al du centre."]
  ]},
  // … 5 chapitres au total
];
var miniState = MINI.map(c => c.q.map(() => null)); // null | true | false (choix de l'utilisateur)
```

### 5.2 Banque QCM : `QCM`
```js
// c : chapitre (1 à 5), ou 6 = « formules roses »
// q : énoncé · o : 4 options · a : index de la bonne option dans o · e : explication
{ c: 2,
  q: "La période de Mars est 1,88 an. Quel est son demi-grand axe ?",
  o: ["1,0 ua", "1,52 ua", "1,88 ua", "3,53 ua"],
  a: 1,
  e: "a = P^(2/3) = 1,88^(2/3) ≈ 1,52 ua." }
```
État d'exécution :
```js
var order    = [0, 1, …, 80];  // ordre d'affichage (index dans QCM)
var answers  = {};             // { indexQuestion: indexOptionOriginal }
var optOrder = {};             // { indexQuestion: [ordre d'affichage des options] }
var onlyErrors = false;        // mode « Refaire mes erreurs »
var retrySet = null;           // index des questions à refaire
```
Correctif appliqué au chargement : l'explication de la question de parallaxe (0,1″) est réécrite par un `QCM.forEach` placé après le tableau.

### 5.3 Formules roses
Ce ne sont **pas** des données JS. Les 21 fiches sont du HTML statique, généré une fois par un script Python à partir de tuples `card(nom, source, formule, [(symbole, définition)…], exemple)`. Exemple de structure produite :
```html
<div class="fcard">
  <div class="fhead"><span class="fname">Parallaxe annuelle</span><span class="src">ch. 2.4 · slide 44</span></div>
  <div class="feq" title="Clique pour afficher">ϖ = 1 / d</div>
  <dl><dt>ϖ</dt><dd>parallaxe en secondes d'arc (″)</dd><dt>d</dt><dd>distance en parsecs (pc) ; 1 pc = 3,26 al</dd></dl>
  <div class="ex"><b>Exemple :</b> Proxima, ϖ = 0,768″ donne d = 1,30 pc = 4,24 al. …</div>
</div>
```

### 5.4 Préréglages du mini-labo
Ils sont stockés dans les `value` des `<select>`. Exemples : `l-preset` vaut `"3,60"` (M,L), découpé avec `split(",")` ; `h-preset` vaut `"23.5"`, `"0"`, `"-23.5"` ou `"custom"`.

---

## 6. Décisions finalisées et choix rejetés

| Décision | Raison |
|---|---|
| HTML fait main, publié en artifact | L'utilisateur a demandé du HTML pour l'interactivité. Le lien est privé et peut être partagé plus tard |
| Un seul fichier, sans framework | Volume modeste et interactions simples ; aucune dépendance à charger |
| Pas de localStorage | Le stockage du navigateur est réservé à de petites commodités et peut être absent. L'état reste en mémoire |
| Pas de routage par hash | Une seule vue ; les ancres du sommaire suffisent |
| Formules classées « à savoir appliquer » ou « à comprendre » | Adaptation à la filière d'après l'intro. Présenté explicitement comme une **suggestion de Claude**, pas une consigne du titulaire |
| Section ★ placée juste après le mode d'emploi | Ce sont les formules les plus importantes selon l'utilisateur |
| Fiches roses en HTML statique, pas en données JS | Contenu fixe ; le rendu est complet au chargement, sans script |
| Calculateur de durée de vie avec M **et** L saisis | **Rejeté** : déduire L de la relation masse-luminosité (L ∝ M^3,9). Pour 25 M☉, cela donne environ 0,9 Ma au lieu des 3 Ma du tableau du cours. On reste fidèle à la formule t = 10¹⁰·M/L et aux valeurs du tableau |
| Vecteurs dessinés en CSS (`.vec::after` avec « → ») | **Rejeté** : le caractère combinant U+20D7 (F⃗), affiché en carré chez l'utilisateur |
| ↔ à la place de ⇔ | **Rejeté** : ⇔ (U+21D4), affiché en carré chez l'utilisateur |
| `<v>` à la place de ⟨v⟩ | **Rejeté** : ⟨ ⟩ (U+27E8/9), même risque d'affichage |
| ☉ ☽ ⊕ ∝ √ conservés, avec polices de secours | Symboles du cours ; Noto Sans Math, Noto Sans Symbols 2 et Segoe UI Symbol ajoutées dans les piles de polices |
| « Refaire mes erreurs » efface les réponses fausses | Pour pouvoir y répondre de nouveau. Contrepartie : le score baisse d'autant |
| Coquilles des slides signalées sans être « corrigées » dans le texte du cours | Masse de la Terre 5,97 × 10²⁴ kg (slide : « 53,98 ») ; néon Z = 10 (slide : 9) ; formulation sur Saturne et Jupiter. À confirmer avec le livre ou le titulaire |

---

## 7. Extraits de code clés (version finale)

**Vecteur en CSS (v3)**
```css
.vec{display:inline-block;position:relative;padding-top:.2em}
.vec::after{content:"\2192";position:absolute;left:0;right:0;top:-.35em;
  text-align:center;font-size:.7em;line-height:1;font-family:var(--font-body)}
```
```html
Σ <span class="vec">F</span> = m <span class="vec">a</span>
```

**Mode révision des formules roses**
```css
.recall .fcard .feq{filter:blur(7px);cursor:pointer;user-select:none}
.recall .fcard.shown .feq{filter:none}
```
```js
tog.addEventListener("click",function(){
  var on=!wrap.classList.contains("recall");
  wrap.classList.toggle("recall",on);
  cards.forEach(function(c){c.classList.remove("shown");});
  tog.textContent=on?"Afficher les formules":"Cacher les formules";
  tog.setAttribute("aria-pressed",on?"true":"false");
  count();
});
```

**QCM : filtrage, mode erreurs et score**
```js
function visible(){
  var f=parseInt($("qcm-filter").value,10);
  return order.filter(function(i){
    if(f&&QCM[i].c!==f)return false;
    if(onlyErrors)return answers[i]!==undefined&&answers[i]!==QCM[i].a;
    return true;
  });
}
var baseVisible=visible;
visible=function(){
  if(onlyErrors&&retrySet){var f=parseInt($("qcm-filter").value,10);
    return retrySet.filter(function(i){return !f||QCM[i].c===f;});}
  return baseVisible();
};
$("qcm-errors").addEventListener("click",function(){
  if(!onlyErrors){
    onlyErrors=true; this.textContent="Voir toutes les questions";
    var errs=baseVisible();
    errs.forEach(function(i){delete answers[i];});
    retrySet=errs;
  } else {onlyErrors=false;retrySet=null;this.textContent="Refaire mes erreurs";}
  renderQCM();
});
```

**Mélange (Fisher-Yates) des questions et des options**
```js
function shuffleArr(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));
  var t=a[i];a[i]=a[j];a[j]=t;}return a;}
$("qcm-shuffle").addEventListener("click",function(){
  shuffleArr(order);
  Object.keys(optOrder).forEach(function(k){shuffleArr(optOrder[k]);});
  QCM.forEach(function(_,i){if(!optOrder[i])optOrder[i]=shuffleArr(QCM[i].o.map(function(_,k){return k;}));});
  renderQCM();
});
```

**Calculateur de hauteur maximale**
```js
var h=90-Math.abs(lat)+(lat>=0?dec:-dec);
if(h>90){h=180-h;}           // culmine de l'autre côté du zénith
if(h<0){/* « l'astre ne se lève jamais ici » */}
```

---

## 8. Points ouverts / TODO

1. **Affichage des symboles non vérifié chez l'utilisateur** pour ☉ ☽ ⊕ ∝ √ et les polices Noto. La capture de contrôle a été faite hors ligne, sans les polices web. Les vecteurs et ↔ ont été vérifiés sur capture.
2. **Incohérence 11 / 11,2 km/s** : la slide 57 (ch. 5.3) donne 11 km/s ; la page utilise 11,2 km/s dans le ch. 4.1 et dans une question du QCM, et 11 km/s dans le ch. 5.3 et la fiche rose. Signalé à l'utilisateur, non corrigé.
3. **Exemple H₂/N₂ de la fiche « Condition d'échappement »** : le calcul (T = 300 K, application de ⟨v⟩ = 146√(T/m)) est un ajout de Claude ; la slide dit seulement que c'est le cas de H₂ et He. Expliqué à l'utilisateur, la page ne le précise pas.
4. **Pas de persistance** des réponses au mini-quiz et au QCM (perdues au rechargement).
5. **« Refaire mes erreurs »** fait baisser le score affiché (les réponses fausses sont effacées).
6. **Chapitres suivants du cours** (petits corps et marées, exoplanètes, galaxies, cosmologie) non couverts ; à ajouter quand les PDF seront fournis.
7. **Coquilles des slides** à confirmer auprès du titulaire ou dans le livre.
8. **Classement « à savoir appliquer » / « à comprendre »** : suggestion non validée par le titulaire.
9. **Formules roses des cours 3 et 4, du ch. 1 et du ch. 5.2** : aucun encadré rose détecté (ces cours utilisent un autre gabarit de slides). Si le titulaire en signale, il faudra les ajouter.
10. **Pas d'export** (PDF ou impression) ni de partage configuré : l'artifact est privé au propriétaire.
