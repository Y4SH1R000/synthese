# Spec technique — Synthèse interactive MATH-F-114

État au 29/11/2026. Page en ligne : artifact claude.ai « Synthèse MATH-F-114 — Logique, Combinatoire, Limites & Continuité » (slug `b0af60ca-6eab-4fa0-83bf-cb6255e45f12`, version live `1795180323-8974`, 3 versions publiées, visibilité : propriétaire uniquement).

---

## 1. Objectif et périmètre

**Objectif.** Une synthèse de révision du cours de mathématiques MATH-F-114, construite à partir :
- des slides annotées à la main (annotations en encre bleue, intégrées au PDF) ;
- du syllabus du cours (`Syllabus_114.pdf`).

**Périmètre construit (3 itérations) :**

| Version | Date | Contenu |
|---|---|---|
| v1 | 13/11 | Ch. 1 Logique + Ch. 2 Combinatoire, mini-quiz, QCM fixe de 16 questions, schéma « L'ordre a-t-il de l'importance ? » |
| v2 | 13/11 | Ajout des notations Aₙᵏ, Cₙᵏ, Pₙ dans le schéma + tableau des notations + encadré « piège » (Cₙᵏ vs (n k)) |
| v3 | 20/11 | Ajout Ch. 3 Limites et continuité, sommaire latéral gauche, mini-quiz repliables (cachés par défaut), QCM configurable (10–50 questions parmi 60, filtre par chapitre) |

Un **export PDF** (A4, 15 pages, sans quiz ni QCM) a été produit une fois, pour la v2 (ch. 1–2 seulement).

**Sources par chapitre :**
- Ch. 1 Logique : slides entièrement annotées + syllabus.
- Ch. 2 Combinatoire : slides annotées jusqu'au slide ~28 seulement (l'utilisateur a oublié de prendre des notes ensuite). Le reste (quotient, binomiaux, somme, binôme) vient du syllabus §2.1–2.6. C'est signalé dans la page.
- Ch. 3 Limites : slides annotées jusqu'au slide ~73 (TBA). La fin de la partie Continuité vient du syllabus §3.3. C'est signalé dans la page.
- Le syllabus n'est utilisé que jusqu'à la fin du chapitre 3. Les chapitres suivants sont hors périmètre.

---

## 2. Architecture

### 2.1 Fichiers source (espace de travail de la session, `/home/claude/`)

| Fichier | Rôle |
|---|---|
| `body.html` | Contenu des ch. 1 et 2 + hero + footer. Contient des placeholders `%%SVG%%`, `%%PASCAL%%`, `%%TT%%`, `%%DM%%` et des macros `{{B:n\|k}}` / `{{F:a\|b}}` |
| `body3.html` | Contenu du ch. 3 (placeholder `%%EPSDELTA%%`, mêmes macros) |
| `quizdata.py` | Données : `MINI` (11 mini-quiz) et `POOL` (60 questions QCM) |
| `build_helpers.py` | Fonctions `B()` (binomial) et `F()` (fraction) utilisées par `quizdata.py` |
| `build.py` | Génère les SVG (arbre de décision, schéma ε-δ), le triangle de Pascal et les tables de vérité, assemble le corps, sérialise les quiz en JSON, écrit la page finale |
| `tpl_old.html` | `<head>` + CSS de base (v1/v2) |
| `new.css` | CSS ajouté en v3 (sidebar, mini-quiz repliables, QCM) |
| `app.js` | Tout le JavaScript (sommaire, mini-quiz, QCM) |
| `mk_tpl.py` | Concatène `tpl_old.html` (head) + `new.css` + `app.js` → `tpl.html` |
| `pdf.py` | Export PDF via Chrome headless |
| `test.py`, `test2.py` | Tests Playwright (interactions + captures) |
| `synthese-math-f114.html` | **Sortie** : page autonome (~132 Ko), publiée comme `index.html` |

⚠ Ces sources n'existent que dans l'espace de travail de la session. L'artifact ne contient que le HTML final.

### 2.2 Chaîne de build

```
python3 mk_tpl.py      # tpl_old.html(head) + new.css + app.js  -> tpl.html
python3 build.py       # body.html + body3.html + SVG + quizdata -> synthese-math-f114.html
# publication : publish_files(index.html <- synthese-math-f114.html, slug, base_version)
python3 pdf.py         # (optionnel) -> PDF A4
```

Remplacements faits par `build.py` dans `body.html` :
1. Suppression de l'ancienne barre `<nav class="top">`.
2. Suppression des `<div class="toc">` dans les en-têtes de chapitre.
3. Réécriture du titre et du texte du hero.
4. Remplacement de l'ancienne section QCM par `body3.html` + la nouvelle section `#qcm`.
5. Remplacement des placeholders, expansion des macros `M()`, mise à jour du footer.
6. Injection dans `tpl.html` : `%%BODY%%` et `%%QUIZ%%` (JSON).

### 2.3 Structure DOM de la page

```
body
├─ aside#toc              (sommaire généré en JS)
├─ button#tocbtn          (« ☰ Sommaire », visible < 1000 px)
└─ div.content
   ├─ header.hero         (titre, légende des couleurs)
   ├─ main
   │  ├─ section.chapter.log-s#ch1   h3#s11 #s12 #s13
   │  ├─ section.chapter.com-s#ch2   h3#schema #s21…#s26
   │  ├─ section.chapter.lim-s#ch3   h3#s31 (h4#s31a–d) #s32 (h4#s32a–h) #s33 (h4#s33a–c)
   │  └─ section.chapter#qcm         .qcfg (config) + #qrun (QCM généré)
   └─ footer
```

Chaque mini-quiz est un `<div class="quiz" data-quiz="<clé>" data-title="…">` placé à la fin d'une sous-partie. Le JS le transforme en composant `.mq`.

---

## 3. Stack technique

- **Page** : un seul fichier HTML autonome, CSS inline, **JavaScript vanilla** (aucun framework, aucune bibliothèque JS).
- **Maths** : rendu en Unicode + CSS maison (`.binom`, `.frac`), pas de KaTeX ni MathJax (voir §6).
- **Graphiques** : SVG inline (arbre de décision combinatoire, schéma ε-δ généré en Python).
- **Polices** : Google Fonts : Fraunces (titres), Inter (texte), Caveat (annotations manuscrites), JetBrains Mono (formules).
- **Build** : Python 3 (templating par chaînes, regex pour les macros, `json.dumps(..., ensure_ascii=False)`).
- **Lecture des PDF sources** : `pdftotext -layout`, `pdftoppm` (poppler), `pypdf` (pour détecter la dernière couche de chaque slide), Pillow (planches de 4 slides pour lire les annotations).
- **Tests et PDF** : Playwright (Python) + Google Chrome headless (`page.pdf`, format A4).
- **Hébergement** : artifact claude.ai (page hébergée, privée au propriétaire). Contraintes CSP de l'hôte : scripts inline autorisés, feuilles de style externes uniquement depuis `fonts.googleapis.com`, pas de `fetch` externe, pas de `window.print` ni de téléchargement initié par la page.
- **Persistance** : aucune (pas de localStorage, pas de base de données).

---

## 4. Fonctionnalités implémentées

### 4.1 Contenu et système visuel
- **Couleurs par chapitre** : Logique `#4f46e5` (indigo), Combinatoire `#ea580c` (orange), Limites `#0d9488` (sarcelle).
- **Types d'encadrés** (classe `.box` + type) :

| Classe | Type | Couleur |
|---|---|---|
| `def` | Définition | bleu |
| `thm` | Théorème / Proposition | vert |
| `ex` | Exemple | cyan |
| `tip` | Astuce / Méthode | ambre |
| `warn` | Attention | rouge |
| `prof` | Annoté au cours (police Caveat, encre bleue) | violet |
| `proof` | Preuve | bordure pointillée |

- **Éléments spéciaux** :
  - table de vérité colorée (1 = vert, 0 = rouge, le cas V⇒F encadré) ;
  - table De Morgan avec les colonnes identiques surlignées ;
  - dominos de récurrence ;
  - triangle de Pascal (n = 0…6) ;
  - schéma ε-δ (bande verte L±ε, bande violette a±δ).
- **Schéma combinatoire** (`#schema`) :
  - arbre « Je choisis k objets parmi n » → « L'ordre a-t-il de l'importance ? » → « Répétition autorisée ? » → 4 feuilles : nᵏ, Arrangements n!/(n−k)!, Combinaisons, Combinaisons avec répétition C(n+k−1, k) (marquée « hors syllabus ») ;
  - encadrés « Permutations Pₙ = n! » (avec la table ronde (n−1)!) et « ÷k! » (lien arrangements → combinaisons) ;
  - ligne « Notation » dans chaque feuille (nᵏ, Aₙᵏ, Cₙᵏ, Kₙᵏ (rare)) ;
  - sous le schéma : tableau des notations, encadré « piège » (Cₙᵏ a n en bas, (n k) a n en haut), mots-clés « ordre / pas d'ordre », tableau 2×2 récapitulatif.
- **Erreurs des sources signalées dans la page** :
  - colonne ¬p mal recopiée (slide 39 des notes) ;
  - syllabus : `2(2k²+2)+1` au lieu de `2(2k²+2k)+1` ;
  - slide de non-existence d'une limite : « x ≠ 0 » au lieu de « x ≠ a » ;
  - slide de dichotomie : « p(1,7) » au lieu de « p(1,17) ».

### 4.2 Sommaire latéral (`aside#toc`)
- Généré en JS à partir de `section.chapter` (ids `ch1`, `ch2`, `ch3`, `qcm`) et des `h3[id]` / `h4[id]` de chaque section.
- Le numéro de section (`.num`) devient le préfixe du lien (« 3.1 · … »).
- 3 niveaux : chapitre (pastille colorée `a.ch.c1/c2/c3/cq`), section (`a.s`), sous-section (`a.ss`, seulement au ch. 3 où les `h4` ont des ids).
- Position fixe à gauche, largeur `--side: 290px`. Le contenu est décalé de `margin-left: 290px`.
- **Scroll-spy** : sur l'événement `scroll`, le dernier titre dont `top < 120px` devient `.active` (fond coloré selon le chapitre).
- **< 1000 px** : la sidebar est masquée (`translateX(-100%)`) et le bouton flottant `#tocbtn` l'ouvre ou la ferme. Cliquer un lien la referme.
- Masquée à l'impression (`@media print`).

### 4.3 Mini-quiz (11 quiz, 56 questions)

| Chapitre | Clés (nombre de questions) |
|---|---|
| Ch. 1 | `logA` (5), `logB` (6), `logC` (5) |
| Ch. 2 | `comA` (4), `comB` (5), `comC` (5), `comD` (4) |
| Ch. 3 | `limA` (5), `limB` (6), `limC` (6), `limD` (5) |

Comportement :
- **Repliés par défaut**. En-tête cliquable : 🧠 + titre + « N questions · indices disponibles · correction immédiate » + bouton « Afficher ▾ » / « Masquer ▴ » (`aria-expanded` mis à jour).
- À chaque lancement, l'ordre des questions **et** l'ordre des réponses sont mélangés (Fisher-Yates).
- Barre de progression, compteur « x / N » et score en direct.
- Bouton « 💡 Indice » par question (bascule l'affichage du texte d'indice).
- **Correction immédiate** au clic : toutes les options sont désactivées, la bonne passe en vert, la mauvaise choisie en rouge, l'explication s'affiche (✅ Correct ! / ❌ Pas tout à fait.).
- Bilan final : « Résultat : g / N (p %) » + message :
  - p ≥ 80 % : 🎉 ;
  - p ≥ 60 % : 👍 ;
  - sinon : 📚.
- Boutons « ↺ Recommencer (ordre mélangé) » et « Masquer ».

### 4.4 QCM configurable (`#qcm`)
- **Banque** : 60 questions, 20 par chapitre (`c` = 1, 2, 3), distinctes des mini-quiz, avec quelques recoupements thématiques.
- **Configuration** :
  - curseur `#qn` (10–50, défaut 20) synchronisé avec un champ numérique `#qnn` (valeur bornée et arrondie par `clamp`) ;
  - une case à cocher par chapitre (toutes cochées par défaut), avec le nombre de questions disponibles ;
  - bouton « 🎲 Générer le QCM ».
- **Validation** (`#qinfo`) :
  - aucun chapitre coché → « ⚠ Coche au moins un chapitre. » et pas de génération ;
  - N demandé > nombre de questions disponibles → avertissement, et le QCM est **plafonné** à ce nombre (20 par chapitre coché).
- **Tirage** :
  1. une question au hasard dans **chaque chapitre coché** (garanti, puisque N ≥ 10 ≥ nombre de chapitres) ;
  2. complément au hasard parmi les questions restantes des chapitres cochés ;
  3. mélange de l'ordre final ;
  4. mélange des réponses de chaque question.
- **Passation** :
  - toutes les questions sont affichées, chacune avec une étiquette de chapitre colorée ;
  - le choix est modifiable avant correction (classe `.sel`), sans indice ;
  - barre collante (sticky) avec la progression « x / N répondues ».
- **Correction** (« ✔ Corriger le QCM ») :
  - s'il reste des questions sans réponse, un 1er clic affiche « ⚠ k sans réponse — cliquer encore pour corriger » et un 2e clic corrige ;
  - chaque question est corrigée (vert / rouge / « ⏭ Sans réponse ») avec son explication ;
  - un bloc résultat affiche le score global, le message, et un **détail par chapitre** (barre + g / t) ;
  - « 🎲 Nouveau tirage » relance avec la même configuration.
- Vérifié par test : 200 tirages de 10 questions avec les 3 chapitres cochés donnent à chaque fois 10 questions et 3 chapitres présents. Aucune erreur JS.

### 4.5 Export PDF (`pdf.py`)
- Chrome headless via Playwright, `page.pdf` au format A4, marges 14/12 mm, fonds imprimés (`print_background`).
- Pied de page « MATH-F-114 · … — page/total ».
- CSS injecté :
  - masque `.quiz`, `.mq`, `#qcm`, `nav.top`, `aside#toc`, `#tocbtn` et remet `margin-left: 0` ;
  - `break-inside: avoid` sur les encadrés, tableaux et SVG ;
  - saut de page avant `#ch2` et `#ch3`.
- Le JS de la page retire la section `#qcm` et les liens qui y mènent.
- Règle d'usage décidée : la **page HTML est la version principale** ; le PDF est produit ponctuellement, à la demande, depuis cette page, sans quiz ni QCM.

---

## 5. Modèles de données

### 5.1 Question (mini-quiz)
```python
def q(q, o, a, e, h=""):
    return {"q": q, "o": o, "a": a, "e": e, "h": h}
```
- `q` : énoncé (HTML autorisé)
- `o` : liste des options (HTML autorisé, ex. binomial via `B()`)
- `a` : index de la bonne option dans `o` (avant mélange)
- `e` : explication affichée après réponse
- `h` : indice (affiché seulement en mode correction immédiate, donc dans les mini-quiz)

### 5.2 Question QCM = question + chapitre
```python
def P(c, *a):
    d = q(*a); d['c'] = c; POOL.append(d)
```
Les questions du QCM ont `h = ""` (pas d'indice).

### 5.3 Données injectées dans la page
`build.py` sérialise `{'mini': MINI, 'pool': POOL}` en JSON, injecté comme `const DATA = …;`.

```js
const DATA = {
  "mini": {
    "limB": [
      { "q": "Dans la définition ε-δ de la limite…",
        "o": ["ε dépend de δ", "δ dépend de ε", "ε et δ sont indépendants"],
        "a": 1,
        "e": "On choisit d'abord la précision ε, puis un rayon δ adapté. Plus ε est petit, plus δ doit être petit.",
        "h": "Dans « ∀ε ∃δ », lequel est choisi en premier ?" }
      /* … */
    ]
    /* logA, logB, logC, comA, comB, comC, comD, limA, limB, limC, limD */
  },
  "pool": [
    { "q": "Placer 6 personnes autour d'une table ronde (rotations identiques) :",
      "o": ["720", "120", "36", "6"], "a": 1,
      "e": "(n − 1)! = 5! = 120.", "h": "", "c": 2 }
    /* 60 entrées : 20 avec c=1, 20 avec c=2, 20 avec c=3 */
  ]
};
```

### 5.4 Chapitres (configuration JS)
```js
const CHAPS = {1:{name:'Logique', color:'#4f46e5'},
               2:{name:'Combinatoire', color:'#ea580c'},
               3:{name:'Limites & continuité', color:'#0d9488'}};
```

### 5.5 Config QCM (état UI, non persisté)
- `#qn` / `#qnn` : nombre de questions demandé, entier dans [10, 50], défaut 20.
- `#qchaps input[type=checkbox]` : valeurs 1 / 2 / 3, cochées par défaut.

### 5.6 Liaison mini-quiz ↔ contenu
```html
<div class="quiz" data-quiz="limA" data-title="Mini-quiz 3.1 · Nombres réels"></div>
```

---

## 6. Décisions finalisées et choix rejetés

| Décision | Statut | Raison |
|---|---|---|
| Page HTML interactive publiée comme artifact (plutôt qu'un document de type Docs) | Retenu | Quiz cliquables, couleurs et schémas SVG demandés |
| HTML = version principale, PDF à la demande, sans quiz ni QCM | Retenu (décision de l'utilisateur) | — |
| KaTeX / MathJax | **Rejeté** | La CSP de l'hôte n'autorise les feuilles de style externes que depuis `fonts.googleapis.com`, donc le CSS de KaTeX ne peut pas charger. Remplacé par Unicode + `.binom` / `.frac` en CSS |
| Barre de navigation en haut (v1–v2) | **Remplacé** en v3 par le sommaire latéral gauche | Demande de l'utilisateur |
| Mini-quiz toujours visibles (v1–v2) | **Remplacé** par des mini-quiz repliés par défaut | Demande de l'utilisateur |
| QCM fixe de 16 questions à correction immédiate (v1–v2) | **Remplacé** par le QCM configurable 10–50 parmi 60, correction à la fin | Demande de l'utilisateur (nombre, chapitres, minimum 1 par chapitre). Correction différée : choix de mise en œuvre |
| Garantie « au moins 1 question par chapitre coché » | Retenu | Demande de l'utilisateur |
| Plafonnement quand N > questions disponibles (ex. 1 seul chapitre → 20 max), avec message | Retenu | Choix de mise en œuvre (la banque ne contient que 20 questions par chapitre) |
| Combinaisons avec répétition dans le schéma | Retenu, marqué « hors syllabus » | Le syllabus ne les couvre pas, ajoutées pour compléter les 4 cas du schéma |
| Libellé « = (n k) » dans la feuille SVG « Combinaisons » | **Retiré** | Rendu à plat, peu lisible en SVG. La notation binomiale est montrée dans le tableau HTML sous le schéma |
| Notation française Cₙᵏ / Aₙᵏ (n en indice, k en exposant) + encadré piège vs (n k) | Retenu | Demande de l'utilisateur |
| Les annotations manuscrites restituées dans des encadrés violets (police Caveat) | Retenu | Distinguer clairement les notes de cours |
| Les erreurs des sources signalées dans la page, et non corrigées en silence | Retenu | Transparence vis-à-vis des notes et du syllabus |
| Aucune persistance des scores | En l'état | Non demandée |

---

## 7. Extraits de code clés (versions finales)

### 7.1 Macros mathématiques (build)
```python
def B(n, k):   # coefficient binomial (n au-dessus de k)
    return f'<span class="binom"><span class="bi"><span>{n}</span><span>{k}</span></span></span>'
def F(a, b):   # fraction
    return f'<span class="frac"><span>{a}</span><span>{b}</span></span>'
def M(s):      # expansion de {{B:n|k}} et {{F:a|b}} dans le HTML
    s = re.sub(r'\{\{B:([^|{}]*)\|([^{}]*)\}\}', lambda m: B(m.group(1), m.group(2)), s)
    s = re.sub(r'\{\{F:([^|{}]*)\|([^{}]*)\}\}', lambda m: F(m.group(1), m.group(2)), s)
    return s
```
```css
.binom{display:inline-flex;align-items:center;vertical-align:middle;margin:0 2px}
.binom::before,.binom::after{font-size:2.1em;font-weight:200;line-height:1;transform:scaleX(.7)}
.binom::before{content:"("} .binom::after{content:")"}
.bi{display:inline-flex;flex-direction:column;text-align:center;font-size:.82em;line-height:1.15}
.frac{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;font-size:.88em;line-height:1.2;margin:0 2px}
.frac>span:last-child{border-top:1.5px solid currentColor}
```

### 7.2 Mélange et préparation d'une question (JS)
```js
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// mélange les options en conservant l'index de la bonne réponse
function prep(it){ const idx = shuffle(it.o.map((_, i) => i));
  return {q: it.q, o: idx.map(i => it.o[i]), a: idx.indexOf(it.a), e: it.e, h: it.h || '', c: it.c}; }
```

### 7.3 Tirage du QCM (minimum 1 question par chapitre coché)
```js
document.getElementById('qgo').onclick = () => {
  const s = sel(); if (!s.length) { check(); return; }
  const avail = pool.filter(p => s.includes(p.c));
  const n = Math.min(clamp(num.value), avail.length);
  let picked = [];
  s.forEach(c => picked.push(shuffle(avail.filter(p => p.c === c))[0]));
  const rest = shuffle(avail.filter(p => !picked.includes(p)));
  picked = shuffle(picked.concat(rest.slice(0, n - picked.length))).map(prep);
  render(picked);
  run.scrollIntoView({behavior:'smooth', block:'start'});
};
function clamp(v){ v = Math.round(+v || 10); return Math.max(10, Math.min(50, v)); }
```

### 7.4 Mini-quiz repliable (en-tête)
```js
el.className = 'mq';
el.innerHTML = `<button class="mq-head" aria-expanded="false"><span class="ic">🧠</span>
  <span class="tt"><b>${title}</b><small>${raw.length} questions · indices disponibles · correction immédiate</small></span>
  <span class="tog">Afficher ▾</span></button><div class="mq-body"></div>`;
head.onclick = () => { const o = el.classList.toggle('open');
  tog.textContent = o ? 'Masquer ▴' : 'Afficher ▾'; head.setAttribute('aria-expanded', o); };
```
```css
.mq-body{display:none} .mq.open .mq-body{display:block}
```

### 7.5 Sommaire et scroll-spy
```js
const map = {ch1:['c1','1 · Logique'], ch2:['c2','2 · Combinatoire'],
             ch3:['c3','3 · Limites & continuité'], qcm:['cq','★ QCM final']};
// pour chaque section.chapter : lien chapitre puis h3[id] (a.s) et h4[id] (a.ss)
function spy(){ let cur = targets[0];
  for (const t of targets) { if (t.getBoundingClientRect().top < 120) cur = t; }
  links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur.id && !a.classList.contains('ch'))); }
window.addEventListener('scroll', spy, {passive:true});
```

### 7.6 Export PDF (CSS injecté)
```css
.quiz, .mq, #qcm, nav.top, aside#toc, #tocbtn { display:none !important; } .content{margin-left:0 !important}
.box,.proof,table,.tree,.pascal,.keys,.grid2,.domino{break-inside:avoid;page-break-inside:avoid}
h3,h4{break-after:avoid;page-break-after:avoid}
#ch2,#ch3{break-before:page;page-break-before:always}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
```

---

## 8. Points ouverts / TODO

1. **PDF de la v3 non généré.** `pdf.py` a été adapté au nouveau layout (masquage de la sidebar et des `.mq`, saut de page avant `#ch3`), mais il contient encore des textes de la v2 : le hero est réécrit en « Chapitres 1 et 2… », et le nom de fichier et le pied de page disent « Logique & Combinatoire ». À mettre à jour avant le prochain export.
2. **Polices dans le PDF.** Le rendu headless se fait sans accès à Google Fonts, donc des polices de repli sont utilisées (les annotations ne sont pas en Caveat dans le PDF).
3. **CSS mort.** `tpl_old.html` contient encore les styles `.quiz`, `nav.top` et l'ancien `.qq` de la v1/v2, partiellement écrasés par `new.css`. À nettoyer.
4. **Schéma ε-δ.** Le texte explicatif en haut chevauche légèrement la bande violette.
5. **Notation Aₙᵏ / Cₙᵏ en HTML.** Indice et exposant via `<sub>`/`<sup>` : ils ne sont pas superposés verticalement.
6. **Sources hors artifact.** Les fichiers de build ne vivent que dans l'espace de travail de la session : à sauvegarder ailleurs si on veut pouvoir reconstruire.
7. **Chapitres suivants.** Le cours continue au-delà du ch. 3 ; ils seront à ajouter au fil des envois de l'utilisateur. Pour chaque nouveau chapitre :
   - contenu (`bodyN.html`) ;
   - mini-quiz dans `MINI` ;
   - 20 questions avec `c = N` dans `POOL` ;
   - entrées dans `CHAPS` et dans `map` du sommaire ;
   - saut de page dans `pdf.py`.
8. **Non implémenté (non demandé).** Persistance des scores, mode révision des erreurs, export ou partage des résultats du QCM.
