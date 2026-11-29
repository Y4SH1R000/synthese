# Spec technique : Synthèse interactive « Programmation (INFO-F101) »

> Récapitulatif factuel de ce qui a été construit dans la conversation du 10 au 26 novembre 2026.
> Artefact en ligne : « Synthèse – Programmation (INFO-F101) », slug `b51531f9-edaa-4a32-9aab-9ab4ee04525c`, version publiée `1795715097-c3f5` (6ᵉ publication), visibilité : privée (propriétaire uniquement).

---

## 1. Objectif et périmètre

**Objectif :** transformer le PDF du cours de programmation (206 slides, cours INFO-F101, ULB) en une synthèse de révision pour un étudiant débutant. Exigences de départ :

- couvrir les chapitres Bases, Instructions, Fonctions, Séquences, Tris, Fichiers et matrices, Ensembles et dictionnaires, Récursivité, Exceptions et assertions, Classes ;
- découper chaque chapitre en sous-sujets ;
- expliquer pour quelqu'un qui découvre la matière ;
- utiliser des couleurs ;
- donner des exemples de code commentés.

**Évolutions demandées ensuite (dans l'ordre) :**

1. Export PDF de la synthèse (10 nov.).
2. Mini-quiz : réponses cachées au lieu d'être visibles directement (10 nov.).
3. Ajout du chapitre 11 « Complexité » (17 nov.). La demande disait « les complexes », interprété comme Complexité.
4. Mini-quiz regroupés à la toute fin, plus un QCM de 50 questions tirées au hasard parmi 200 (17 nov.).
5. Mini-quiz refaits au format Vrai/Faux avec onglets par chapitre, sur le modèle d'une capture fournie, avec les couleurs de la synthèse (17 nov.).
6. QCM : l'utilisateur choisit le nombre de questions, de 10 à 50 (26 nov.).

**Hors périmètre :** aucune sauvegarde des résultats, aucun compte, aucun partage, aucun backend.

---

## 2. Architecture

### 2.1 Livrables

| Livrable | Forme | État |
|---|---|---|
| Synthèse interactive | **Un seul fichier HTML autonome** (`index.html`, ~183 Ko, 2 022 lignes) publié comme artefact claude.ai | À jour (v6) |
| Export PDF | `Synthese_Programmation_INFO-F101.pdf`, 47 pages A4, envoyé le 10 nov. | **Obsolète** (voir §8) |

Le fichier de travail local s'appelle `synthese.html`. Il est publié sous le nom `index.html`.

### 2.2 Structure de la page

```
<header class="hero">         Titre, intro, légende des encadrés
<div class="layout">          Grille 2 colonnes (240px | 1fr), 1 colonne sous 900px
  <nav class="toc">           Sommaire sticky : 11 chapitres + « Mini-quiz » + « QCM (10 à 50 questions) »
  <main>
    <section id="bases">          01 Bases
    <section id="instructions">   02 Instructions
    <section id="fonctions">      03 Fonctions
    <section id="sequences">      04 Séquences
    <section id="tris">           05 Tris
    <section id="fichiers">       06 Fichiers et matrices
    <section id="ensembles">      07 Ensembles et dictionnaires
    <section id="recursivite">    08 Récursivité
    <section id="exceptions">     09 Exceptions et assertions
    <section id="classes">        10 Classes
    <section id="complexite">     11 Complexité
    <section id="quiz">           Mini-quiz Vrai/Faux (+ <style> et <script> propres)
    <section id="qcm">            QCM (+ <style> et <script> propres)
  </main>
<footer>                      Source du cours + mention des éléments « bonus »
<script>                      Coloration syntaxique Python + ancien code des mini-quiz (inactif)
```

Chaque section de chapitre suit le même gabarit :

```html
<section class="topic" id="…" style="--accent:var(--cN)">
  <div class="topic-head" style="background:var(--cN)"><span class="num">NN</span><div><h2>…</h2><p>…</p></div></div>
  <div class="topic-body"> h3 (sous-sujets numérotés N.1, N.2…), h4, p, pre.py, .box, table, .trace, .stack, .grid2 </div>
</section>
```

Il y a 85 sous-sujets (`<h3>`) au total sur les 11 chapitres.

### 2.3 Chaîne de fabrication (dans l'espace de travail, pas livrée)

| Fichier | Rôle |
|---|---|
| `cours.txt` | Texte extrait du PDF source (`pdftotext -layout`) |
| `qbank.py` | Banque des 200 questions QCM (source Python) |
| `checkq.py` | Validation de la banque : nombre total, 4 options distinctes, exécution du code de vérification |
| `qcm_template.html` + `build.py` | Gabarit du QCM. Le script y injecte la banque en JSON à la place du marqueur `__BANK__`, puis insère le tout au marqueur `<!--QCM_HERE-->` |
| `vf.py` | Les 65 affirmations Vrai/Faux |
| `vf_template.html` + `build2.py` | Gabarit des mini-quiz : injection de `__VF__`, puis remplacement de la zone entre `QUIZ FINAUX` et `QCM` |
| `movequiz.py` | Migration unique : a déplacé les anciens mini-quiz `<details>` des chapitres vers une section finale. Remplacé ensuite par `build2.py` |
| `nsel.py` | Patch du sélecteur 10–50 |
| `topdf.py` | Génération du PDF avec Playwright et Chrome |
| `shot*.py` | Tests navigateur (Playwright) avec captures d'écran |

---

## 3. Stack technique

- **Langages :** HTML5, CSS3, JavaScript ES5 (`var`, `function`, `forEach`). Il n'y a ni framework ni bibliothèque JS.
- **CSS :** variables CSS (`--c1`…`--c11`, `--accent`, `--qc`, `--tc`), `color-mix()`, grid et flex, `position: sticky`, une media query à 900px et une à 640px (mini-quiz).
- **Polices :** Inter et JetBrains Mono via Google Fonts (seule ressource externe chargée).
- **Coloration syntaxique :** fait maison, un tokeniseur regex dans la page. Aucune bibliothèque.
- **Hébergement :** artefact claude.ai (page HTML hébergée, privée), publié avec `publish_files` en mode `patch` à partir du fichier local.
- **Outils de fabrication et de test (hors livrable) :** Python 3 pour générer, valider et injecter, `pdftotext` pour lire le cours, Playwright avec Google Chrome headless pour les tests et le PDF.
- **Persistance :** aucune. L'état du quiz et du QCM vit dans des variables JS et se perd au rechargement.

---

## 4. Fonctionnalités et comportement exact

### 4.1 Contenu de la synthèse

- **11 chapitres**, chacun avec sa couleur :

  | Chapitre | Couleur |
  |---|---|
  | `--c1` Bases | `#2563eb` |
  | `--c2` Instructions | `#7c3aed` |
  | `--c3` Fonctions | `#0d9488` |
  | `--c4` Séquences | `#ea580c` |
  | `--c5` Tris | `#db2777` |
  | `--c6` Fichiers et matrices | `#0891b2` |
  | `--c7` Ensembles et dictionnaires | `#16a34a` |
  | `--c8` Récursivité | `#9333ea` |
  | `--c9` Exceptions et assertions | `#dc2626` |
  | `--c10` Classes | `#ca8a04` |
  | `--c11` Complexité | `#475569` |

- **Encadrés typés :**
  - `.def` 📘 Définition (bleu)
  - `.tip` 💡 Astuce (vert)
  - `.warn` ⚠️ Attention (rouge)
  - `.keep` 📌 À retenir (jaune)
- **Blocs de code** `<pre class="py">` : fond sombre (`#1e2230`), titre facultatif via `data-title` (affiché par `::before`).
- **Visuels pédagogiques :**
  - `.trace` : déroulés pas à pas (tri à bulles, tri par insertion, quicksort, tri fusion, Hanoï, `try/except/else/finally`) ;
  - `.stack` : pile d'appels de la factorielle ;
  - `.grid2` : comparaisons côte à côte (print vs return, itératif vs récursif, séquence vs imbrication).
- **Éléments « bonus »** (hors slides, signalés dans le pied de page) :
  - le piège `[[0]*3]*3` ;
  - `sorted()` ;
  - la fonction `est_magique` ;
  - la classe `Fraction` complète ;
  - le tri fusion avec son code ;
  - le produit de matrices.
- **Correction appliquée :** les slides utilisent `time.clock()`, supprimée depuis Python 3.8. La synthèse la remplace par `time.perf_counter()` et le signale dans un encadré.

### 4.2 Sommaire

`<nav class="toc">` sticky (`top:16px`) avec des ancres `#bases` … `#complexite`, `#quiz`, `#qcm`. Il passe en position statique sous 900px.

### 4.3 Coloration syntaxique

Au chargement, chaque `pre.py` est re-tokenisé à partir de son `textContent`. Classes produites :

| Classe | Élément | Couleur |
|---|---|---|
| `.c` | commentaires et chaînes triples | `#7f8aa3` italique |
| `.s` | chaînes, y compris préfixes `f/r/b` | `#c3e88d` |
| `.n` | nombres | `#f78c6c` |
| `.k` | mots-clés | `#c792ea` |
| `.f` | nom après `def`/`class`, et dunders `__x__` | `#ffcb6b` |
| `.b` | fonctions intégrées et `self` | `#82aaff` |

### 4.4 Mini-quiz Vrai/Faux (`#quiz`)

- **Données :** 65 affirmations, 6 par chapitre sauf Tris (5).
- **Onglets :** 11 onglets « N. Nom » avec un compteur `répondues/total` (ex. `3/6`). L'onglet actif est rempli de la couleur du chapitre. L'onglet 1 est sélectionné au chargement.
- **Chaque affirmation :** une carte avec une bordure gauche de la couleur du chapitre et deux boutons **Vrai** et **Faux**.
- **Au clic :** la réponse est verrouillée, les deux boutons sont désactivés, et la correction s'affiche immédiatement.
  - Juste : la carte passe en vert (`.good`), le bouton cliqué devient vert plein (`.right`), et le message est « ✅ Bien joué ! » suivi de l'explication.
  - Faux : la carte passe en rouge (`.bad`), le bouton cliqué devient rouge plein (`.wrong`), le bon bouton est entouré de vert (`.truth`), et le message est « ❌ Raté : c'est Vrai/Faux. » suivi de l'explication.
- **Total global** (en police monospace) : `Total mini-quiz : X juste(s) sur Y répondue(s) · 65 questions`.
- **Bouton « ↺ Tout recommencer » :** remet toutes les réponses à zéro.
- **Changement d'onglet :** les réponses déjà données sont conservées et réaffichées.

### 4.5 QCM (`#qcm`)

**Écran d'accueil (`#qcm-intro`) :**

- 11 cases à cocher, une par chapitre, avec le nombre de questions disponibles (toutes cochées par défaut).
- **Sélecteur du nombre de questions**, avec trois contrôles synchronisés par `setN()` :
  - un curseur `input[type=range]` de 10 à 50, pas de 1 ;
  - une case `input[type=number]` de 10 à 50 ;
  - des boutons de présélection 10 / 20 / 30 / 40 / 50 (le bouton actif est en `.on`).
- Valeur par défaut : **20**. Toute saisie est arrondie puis bornée à [10, 50]. Une valeur invalide ou vide donne 10.
- Le libellé du bouton suit la valeur : « 🎲 Lancer un QCM de N questions ».
- Une ligne indique `X questions disponibles`. Si X < N, elle ajoute « → le QCM en contiendra X ».
- Le bouton est désactivé si aucun chapitre n'est coché.

**Lancement :**

1. On filtre la banque sur les chapitres cochés.
2. On mélange (Fisher-Yates) et on prend `min(N, taille du pool)` questions.
3. Pour chaque question, on mélange ses 4 options (bonne réponse et 3 mauvaises) et on les étiquette A à D.

**Passage :**

- Une barre sticky affiche `n / total répondues`, une barre de progression et un bouton « Corriger » (un second bouton « Corriger » se trouve en bas).
- Chaque question est une carte numérotée avec un badge de chapitre coloré. Clic sur une option : elle est sélectionnée (`.sel`). On peut changer d'avis tant que le QCM n'est pas corrigé.
- Les questions peuvent contenir du code en ligne (`` `x` `` donne `<code>`) et des blocs de code (` ``` ` donne `.qcode`).

**Correction :**

- S'il reste des questions sans réponse, le premier clic affiche seulement un avertissement : « Il te reste K question(s) sans réponse. Clique encore sur « Corriger » pour corriger quand même (elles compteront comme fausses). » Le second clic corrige.
- Le score s'affiche sur `total`, en pourcentage, avec un message selon le résultat :

  | Seuil | Message |
  |---|---|
  | ≥ 90 % | « Excellent, tu maîtrises ! 🏆 » |
  | ≥ 70 % | « Très bien, encore quelques points à revoir 💪 » |
  | ≥ 50 % | « Pas mal, révise les chapitres en rouge 📚 » |
  | sinon | « Courage : relis la synthèse et refais un QCM 🔁 » |

- Un tableau par chapitre donne le score, une mini-barre colorée (vert ≥ 80 %, jaune ≥ 50 %, rouge sinon) et un lien vers le chapitre.
- Chaque carte est corrigée : la bonne option en vert (`.ok`), l'option choisie fausse en rouge (`.ko`), puis l'explication, préfixée par « ✅ Correct ! », « ❌ Faux. Bonne réponse : … » ou « ⏭️ Pas de réponse. ».
- Des filtres « Toutes / ❌ Mes erreurs / ✅ Réussies » apparaissent. Les boutons « Corriger » sont masqués.
- Le bouton « 🎲 Nouveau QCM » revient à l'écran d'accueil, qui garde le nombre et les chapitres choisis.

### 4.6 Export PDF (10 nov.)

- Généré avec Playwright et Chrome (`page.pdf`) : A4, `print_background`, pied de page « Synthèse Programmation INFO-F101 — page X/Y ».
- CSS ajoutée pour l'impression :
  - sommaire masqué ;
  - un chapitre par page (`break-before: page`) ;
  - `break-inside: avoid` sur le code, les encadrés et les tableaux ;
  - `pre` en `pre-wrap`.
- Tous les `<details>` sont ouverts, donc les réponses des anciens mini-quiz sont visibles dans le PDF.

---

## 5. Modèles de données

### 5.1 Chapitres (dupliqués dans les deux scripts)

```js
var CH = {1:["Bases","var(--c1)"], 2:["Instructions","var(--c2)"], 3:["Fonctions","var(--c3)"],
          4:["Séquences","var(--c4)"], 5:["Tris","var(--c5)"], 6:["Fichiers et matrices","var(--c6)"],
          7:["Ensembles et dictionnaires","var(--c7)"], 8:["Récursivité","var(--c8)"],
          9:["Exceptions et assertions","var(--c9)"], 10:["Classes","var(--c10)"], 11:["Complexité","var(--c11)"]};
```

Pour les liens du tableau de résultats, le QCM utilise en plus le tableau d'ancres `["","bases","instructions","fonctions","sequences","tris","fichiers","ensembles","recursivite","exceptions","classes","complexite"]`.

### 5.2 Banque QCM (`BANK`, 200 entrées, injectée en JSON)

| Chapitre | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Nombre de questions | 20 | 20 | 18 | 22 | 14 | 16 | 20 | 20 | 18 | 16 | 16 |

```json
{
  "ch": 4,
  "q": "Qu'affiche ce code ?\n```L = [3, 1, 2]\nL = L.sort()\nprint(L)```",
  "good": "`None`",
  "bad": ["`[1, 2, 3]`", "`[3, 1, 2]`", "Une erreur"],
  "expl": "`sort()` trie en place et renvoie `None` ; on a donc écrasé L avec None."
}
```

- `good` contient toujours la bonne réponse, `bad` exactement 3 mauvaises. Les 4 sont distinctes (vérifié). L'ordre d'affichage est mélangé à l'exécution.
- **Côté source** (`qbank.py`), un champ facultatif `run` contient du code Python dont la sortie doit être égale à `good` (backticks retirés). Il est présent sur **75 questions**, toutes vérifiées par exécution (0 écart). Ce champ **n'est pas injecté** dans la page.

### 5.3 Mini-quiz Vrai/Faux (`VF`, 65 entrées)

```json
{ "ch": 4, "s": "`L.sort()` renvoie la liste triée.", "ok": false,
  "e": "`sort()` trie en place et renvoie `None`. C'est `sorted(L)` qui renvoie une nouvelle liste." }
```

### 5.4 État et configuration à l'exécution

```js
// QCM
var N = 20;            // nombre demandé, borné [10, 50] par setN()
var cur = [];          // [{ q: <entrée BANK>, opts: [{t: "…", ok: true|false} ×4] }]
var answers = [];      // index de l'option choisie par question, -1 = sans réponse
var corrected = false, warned = false;

// Mini-quiz
var ans = VF.map(function(){ return null; });   // null | true | false (réponse donnée)
var cur = 1;                                     // onglet actif (variable propre à son script)
```

### 5.5 Mini-langage de mise en forme des questions

Le texte est d'abord échappé en HTML, puis :

- `` `code` `` devient `<code>code</code>` ;
- ` ```bloc``` ` devient `<div class="qcode">bloc</div>` (QCM seulement) ;
- `\n` hors bloc devient un espace.

---

## 6. Décisions finalisées et choix rejetés

| Sujet | Décision finale | Rejeté | Raison |
|---|---|---|---|
| Format du livrable | Page HTML autonome publiée en artefact | Document de type Docs | L'utilisateur voulait beaucoup de couleurs et du code coloré, que le format Docs rend mal. |
| Coloration du code | Tokeniseur regex maison | Bibliothèque externe | Page autonome sans dépendance JS ; le besoin se limite à Python. |
| Réponses des mini-quiz (v2) | Cachées, un bouton par question plus « Tout cacher » | Réponses visibles dès l'ouverture du `<details>` (v1) | Demande explicite : on voyait directement la réponse. |
| Emplacement des mini-quiz | Tous regroupés à la fin (`#quiz`) | Un quiz à la fin de chaque chapitre | Demande explicite. |
| Format des mini-quiz (v3, final) | Affirmations Vrai/Faux, onglets par chapitre, correction immédiate, total global | Questions ouvertes avec réponse à révéler | Demande explicite sur le modèle d'une capture. Les questions ouvertes ne se prêtent pas au Vrai/Faux, donc les 65 affirmations ont été réécrites. |
| Couleurs des mini-quiz | Thème clair de la synthèse, avec les couleurs de chapitre | Thème sombre de la capture | Demande explicite : « dans les couleurs de la synthèse ». |
| Taille du QCM | Au choix de 10 à 50, par défaut 20 | 50 fixe | Demande explicite. |
| Tirage du QCM | Uniforme sur le pool filtré, options mélangées | Répartition imposée par chapitre | La demande portait sur un tirage aléatoire parmi 200. |
| Questions sans réponse | Avertissement au premier clic, puis comptées fausses | `confirm()` du navigateur | Le cadre sandbox des artefacts bloque `alert`/`confirm`/`prompt`. |
| Fiabilité des questions | Vérification automatique par exécution du code (75 questions) | Relecture seule | Garantir l'exactitude des réponses de type « qu'affiche ce code ? ». |
| `time.clock()` | Remplacé par `time.perf_counter()` avec un avertissement | Recopier les slides | `time.clock()` n'existe plus depuis Python 3.8. |
| Chapitre « Complexité » | Ajouté comme chapitre 11 | Omis au départ | Il n'était pas dans la liste initiale ; ajouté sur demande. |

---

## 7. Extraits de code clés (versions finales)

### 7.1 Sélecteur du nombre de questions

```js
function setN(v){
  v = Math.max(10, Math.min(50, Math.round(+v) || 10));
  N = v; $("qcm-n").value = v; $("qcm-nnum").value = v;
  $("qcm-n").style.setProperty("--p", ((v - 10) / 40 * 100) + "%");
  document.querySelectorAll(".npres button").forEach(function(b){ b.classList.toggle("on", +b.dataset.n === v); });
  $("qcm-go").textContent = "🎲 Lancer un QCM de " + v + " questions";
  poolInfo();
}
$("qcm-n").addEventListener("input", function(){ setN(this.value); });
$("qcm-nnum").addEventListener("change", function(){ setN(this.value); });
document.querySelectorAll(".npres button").forEach(function(b){ b.addEventListener("click", function(){ setN(b.dataset.n); }); });
setN(20);
```

### 7.2 Tirage du QCM

```js
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}

function start(){
  var s = selected();
  var pool = BANK.filter(function(q){return s.indexOf(q.ch)>=0;});
  if(!pool.length) return;
  cur = shuffle(pool.slice()).slice(0, Math.min(N, pool.length)).map(function(q){
    return {q:q, opts: shuffle([{t:q.good,ok:true}].concat(q.bad.map(function(b){return {t:b,ok:false};})))};
  });
  answers = cur.map(function(){return -1;});
  corrected = false; warned = false;
  // … reset de l'UI, render(), update(), affichage de #qcm-run
}
```

### 7.3 Correction du QCM (avertissement, puis score)

```js
function check(){
  if(corrected) return;
  var missing = answers.filter(function(a){return a<0;}).length;
  if(missing && !warned){ warned = true; $("qcm-msg").textContent = "Il te reste " + missing + " question(s) sans réponse. …"; return; }
  corrected = true;
  var score = 0, per = {};
  cur.forEach(function(item, i){
    var a = answers[i], ok = a>=0 && item.opts[a].ok;
    if(ok) score++;
    var k = item.q.ch; per[k] = per[k] || [0,0]; per[k][1]++; if(ok) per[k][0]++;
    // classes .good/.bad sur la carte, .ok/.ko sur les options, explication
  });
  // bandeau score + % + message par seuil + tableau par chapitre
}
```

### 7.4 Mini-quiz Vrai/Faux : clic et affichage

```js
function show(){
  var a = ans[i]; if(a === null) return;
  var good = a === q.ok;
  it.classList.add(good ? "good" : "bad");
  btns.forEach(function(b){
    var v = b.dataset.v === "1"; b.disabled = true;
    if(v === a) b.classList.add(good ? "right" : "wrong");
    else if(v === q.ok) b.classList.add("truth");
  });
  it.querySelector(".vf-ex").innerHTML = (good ? "✅ <b>Bien joué !</b> " : "❌ <b>Raté :</b> c'est <b>" + (q.ok ? "Vrai" : "Faux") + "</b>. ") + fmt(q.e);
}
btns.forEach(function(b){ b.addEventListener("click", function(){ if(ans[i] !== null) return; ans[i] = b.dataset.v === "1"; show(); totals(); }); });
```

### 7.5 Coloration syntaxique Python

```js
var rx = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?''')|([fFrRbB]?"(?:\\.|[^"\\\n])*"|[fFrRbB]?'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
// groupe 1-2 → .c, 3 → .s, 4 → .n, 5 : KW → .k | après def/class ou __x__ → .f | builtins → .b
```

### 7.6 Validation de la banque (Python, hors livrable)

```python
for q in QS:
    opts = [q['good']] + q['bad']
    assert len(q['bad']) == 3 and len(set(opts)) == 4
    if q['run']:
        out = exécuter(q['run'])   # stdout capturé
        assert norm(out) == norm(q['good'] sans backticks)
```

---

## 8. Points ouverts / TODO

1. **PDF obsolète.** Le PDF du 10 nov. ne contient pas le chapitre 11 Complexité, ni les mini-quiz Vrai/Faux, ni le QCM. Il montre aussi les réponses des anciens mini-quiz. À régénérer si besoin. Le QCM et le Vrai/Faux sont interactifs et n'ont pas d'équivalent imprimable défini : il faudrait par exemple un corrigé en fin de document, ce qui avait été proposé sans être décidé.
2. **Code mort à nettoyer :**
   - les règles CSS `details.quiz …`, `.reveal` et `.quiz-tools` ;
   - le bloc JS qui transforme les `details.quiz` (il ne trouve plus rien) ;
   - la variable `re` inutilisée dans le script de coloration ;
   - la variable CSS `--p` posée par `setN()` mais lue par aucune règle.
3. **Duplication :** l'objet `CH` et les fonctions `esc`/`fmt` existent en double dans les scripts du mini-quiz et du QCM.
4. **Aucune persistance :** les réponses et scores (mini-quiz et QCM) ainsi que le nombre choisi sont perdus au rechargement. `localStorage` serait possible pour du confort personnel, mais rien n'est implémenté.
5. **Équilibre de la banque :** 14 questions en Tris contre 22 en Séquences. Le tirage uniforme ne garantit pas que chaque chapitre soit représenté, surtout pour un QCM de 10 questions.
6. **Accessibilité non traitée :** pas d'attributs ARIA sur les onglets et options, options du QCM en `div` cliquables (pas de navigation clavier native), pas de vérification de contraste.
7. **125 questions QCM sur 200** (questions de cours, sans code exécutable) et les **65 affirmations Vrai/Faux** n'ont été vérifiées que par relecture, sans vérification automatique.
8. **Dépendance externe :** les polices Google Fonts. Hors ligne, le texte retombe sur `system-ui` et `monospace`.
9. **Partage :** l'artefact est privé. Le rendre visible à d'autres se fait depuis sa page sur claude.ai.
