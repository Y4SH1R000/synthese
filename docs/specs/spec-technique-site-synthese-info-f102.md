# Spec technique — Site de synthèse INFO-F102

29/11/2026

## 1. Objectif et périmètre

**On a construit une synthèse de révision du cours INFO-F102 « Fonctionnement des ordinateurs » sous forme d'une page HTML autonome publiée en artifact, déclinée en PDF A4.** Public : un étudiant débutant ; ton pédagogique, explications pas à pas, exemples, couleurs.

**Sources utilisées :**

- Notes manuscrites (PDF) des cours du 16/09, 21/09, 28/09, 01/10, 05/10, 08/10, 12/10, 15/10, 19/10, 22/10, 05/11, 09/11 et 12/11.
- Slides annotées « Micro-code » (106 pages).
- Syllabus `info-f102-2026-2027.pdf`.

**Règle de périmètre fixée par l'utilisateur :** le syllabus est couvert seulement jusqu'où s'arrêtent les supports de cours. État actuel : chapitres 1 à 5 + §6.1 (notion d'architecture). Le reste du chapitre 6 et les chapitres suivants ne sont pas couverts.

**Livrables (dans l'ordre chronologique) :**

| Livrable | Format | État |
| --- | --- | --- |
| Première synthèse | Doc (Claude Docs), 8 sections + 7 schémas | Figée au contenu du 09/11, **plus mise à jour** |
| Synthèse principale | Page HTML publiée en artifact | **Version de référence**, 6 versions publiées |
| Version imprimable | PDF A4 (49 pages), généré depuis le HTML | Dernière génération le 20/11 |

## 2. Architecture

**Tout tient dans un seul fichier HTML (~191 Ko) : CSS, SVG et JavaScript sont en ligne, aucune ressource locale externe.** Le PDF est produit par un script qui dérive une variante imprimable de ce même fichier.

### Fichiers de travail (espace de travail de la session, `/home/claude/work/`)

| Fichier | Rôle |
| --- | --- |
| `synthese-info-f102.html` | Source unique de la page (publiée en `index.html` dans l'artifact) |
| `qbank.js` | Banque QCM, injectée dans le `<script>` du HTML |
| `flash.js` | Tableau des cartes question/réponse, extrait puis réinjecté |
| `print.html` | Variante imprimable générée (ne pas éditer à la main) |
| `Synthese-INFO-F102.pdf` | PDF livré |
| `v1_backup.html`, `v2_backup.html`, `v3_backup.html` | Sauvegardes avant chaque grosse modification |
| `/tmp/bp.py` | Script de build de `print.html` |
| `/tmp/printquiz.js` | Rendu statique du quiz pour le PDF |
| `/home/claude/fonts/` | Polices Nunito et JetBrains Mono (npm @fontsource) pour le PDF |

### Structure de la page

- **En-tête** (`header.hero`, `#top`) : titre, périmètre, puces de raccourci vers chaque partie.
- **Grille 2 colonnes** (`.wrap`, 270 px + 1fr) : sommaire collant `nav.toc#toc` à gauche, contenu `main` à droite. Sous 900 px : une colonne, sommaire replié en haut.
- **10 sections** `section.part`, chacune avec sa couleur `--c` :

| id | N° affiché | Titre | Couleur |
| --- | --- | --- | --- |
| `p1` | 1 | Qu'est-ce qu'un ordinateur ? | `--c1` #6366f1 |
| `p2` | 2 | Bits et bases | `--c2` #0ea5e9 |
| `p3` | 3 | Négatifs, virgule, texte, images | `--c3` #a855f7 |
| `p4` | 4 | Mémoire et processeur | `--c4` #14b8a6 |
| `p5` | 5 | Algèbre booléenne et portes | `--c5` #f97316 |
| `p6` | 6 | Circuits : calculer et mémoriser | `--c6` #ec4899 |
| `p7` | 7 | Micro-architecture : Mic-1 | `--c7` #10b981 |
| `lm` | 8 | Langage machine : l'architecture | `--c10` #2563eb |
| `p8` | 9 | Fiche de révision | `--c8` #f59e0b |
| `quiz` | ? | Quiz d'entraînement | `--c9` #ef4444 |

> **Attention :** l'id `p8` correspond à la partie affichée « 9 » (fiche de révision). La partie « Langage machine » a été insérée ensuite avec l'id `lm` pour ne pas casser les ancres existantes.

- Chaque section contient : `.part-head` (dégradé de couleur) puis `.part-body` ; les sous-sujets sont des `h3` avec un id (ex. `p3-flot`) et un badge `.sn` (ex. « 3.3 »). Un `h4#p7-goto` est aussi référencé dans le sommaire.
- **Composants visuels** : encadrés `.box.retenir` (vert), `.box.piege` (rouge), `.box.exemple` (bleu), `.box.astuce` (jaune) ; cartes `.card` ; bits colorés `.bit.b0/.b1/.bs/.be/.bm` ; cases mémoire `.mem` ; pile `.stackdemo` ; pipeline `.pipe` ; tableaux colorés par section ; 11 schémas SVG écrits à la main.

## 3. Stack technique

**HTML + CSS + JavaScript vanilla, sans framework ni étape de build pour la page ; Python et Chrome headless pour le PDF.**

| Couche | Choix |
| --- | --- |
| Page | HTML5, un seul fichier, `lang="fr"`, CSS en ligne (variables CSS, `color-mix()`, grid, `position: sticky`), JS vanilla en IIFE |
| Schémas | SVG en ligne écrit à la main (pas de bibliothèque de graphiques) |
| Polices (web) | Google Fonts : Nunito (400–900) et JetBrains Mono (400, 600) |
| Hébergement | Artifact claude.ai, slug `7f4ad5ec-2b8e-45e6-b5c5-1c50cb84b9cd`, URL `https://claude.ai/artifact/GigNKiNPKZT62buAX81TSC`, privé (`read: owner`), publié via `publish_files` (fichier → `index.html`) |
| Stockage navigateur | Aucun (pas de localStorage) |
| Build PDF | Python 3 (`/tmp/bp.py`) génère `print.html`, puis `google-chrome --headless=new --print-to-pdf` (A4, `--no-pdf-header-footer`, `--allow-file-access-from-files`) |
| Polices (PDF) | Paquets npm `@fontsource/nunito` 5.3.0 et `@fontsource/jetbrains-mono` 5.3.0, chargés en `@font-face` via `file://` (Google Fonts injoignable depuis la session) |
| Tests | Node + `puppeteer-core@22` pilotant `/usr/bin/google-chrome` (sommaire, QCM, captures d'écran) |
| Lecture des sources | `pdftoppm` (rendu 72 dpi) + `montage` ImageMagick (planches 2×3) pour lire les notes manuscrites ; `pdftotext` pour le syllabus et les slides |

## 4. Fonctionnalités implémentées

**Quatre blocs : le sommaire « Tu es ici », les cartes question/réponse, le QCM personnalisable et le PDF imprimable.**

### 4.1 Sommaire (`nav.toc#toc`)

- Liste des 10 sections (pastille numérotée de la couleur de la section) ; sous chaque section, la liste de ses sous-sujets (liens vers les `h3`/`h4`).
- **Encadré « Tu es ici »** (`#here`) en haut : affiche « N° · titre de la partie » et « ↳ numéro + titre du sous-sujet » ; sa couleur (`--hc`) suit la partie en cours.
- **Détection de position** (`spy()`, lancé au scroll via `requestAnimationFrame` et au resize) : la partie active = dernière section dont le haut est à ≤ 140 px du haut de l'écran ; le sous-sujet actif = dernier `h3`/`h4` de cette partie sous le même seuil.
- États visuels : partie active (`.active`, fond teinté + bordure gauche, sous-liste dépliée) ; parties lues (`.done`, pastille à 55 % d'opacité) ; sous-sujet actif (`.sub-active`, gras, bordure gauche 4 px de la couleur, flèche « ◀ ») ; sous-sujets lus (`.sub-done`, gris clair). Seule la sous-liste de la partie active est visible.
- Au-dessus de 900 px : le sommaire défile seul (`toc.scrollTo`, smooth) pour garder l'élément actif visible.
- Sous 900 px : le sommaire devient une barre collante en haut, repliée ; son bouton (`#tocBtn`) affiche le sous-sujet en cours (`#hereMobile`) ; un clic sur un lien referme le sommaire ; l'encadré `#here` est masqué.
- Les liens « Cartes question / réponse » et « QCM personnalisable » (attribut `data-mode`) pointent vers `#quiz-zone` et basculent l'onglet du quiz.
- **Barre de progression supprimée** (ancienne `#progress` en haut de l'écran) à la demande de l'utilisateur.

### 4.2 Cartes question / réponse (onglet « 🃏 Cartes »)

- 31 cartes (`FLASH`), rendues en `<details>` : question visible, réponse révélée au clic sur « Voir la réponse ».
- Filtres par chapitre (« Tout » + chaque chapitre ayant au moins une carte ; `p1` n'en a aucune).

### 4.3 QCM personnalisable (onglet « ✅ QCM personnalisable »)

**Configuration (`.cfg#cfg`)**

- Nombre de questions : curseur `#nbRange` + champ `#nbNum` synchronisés, bornés à **10–50** (défaut 20 ; une valeur hors bornes est ramenée dans l'intervalle).
- Chapitres : 8 cases à cocher (p1 → lm), avec le nombre de questions disponibles par chapitre ; boutons « Tout cocher » / « Tout décocher » ; tous cochés par défaut.
- Message d'état `#warn` : « Coche au moins un chapitre. » (bouton désactivé) ; ou « Seulement X questions disponibles… » si la banque filtrée est plus petite que le nombre demandé (le QCM prend alors tout) ; sinon « X questions disponibles. »
- `#bankInfo` affiche la taille totale de la banque (245).

**Tirage (`generate()`)**

1. Mélange (Fisher–Yates) des questions des chapitres cochés.
2. **Au moins 1 question par chapitre coché** : une question est prise dans chaque chapitre d'abord.
3. Complétion au hasard jusqu'au nombre demandé, puis nouveau mélange de l'ensemble.
4. Les options de chaque question sont mélangées ; l'indice de la bonne réponse est recalculé.

**Pendant le QCM — aucune correction affichée**

- Un clic sélectionne une option (`.sel`, teinte de la couleur du chapitre) ; on peut changer de réponse autant de fois qu'on veut.
- Chaque question affiche son numéro et une étiquette de chapitre (`.chtag`).
- Barre collante en bas (`#scoreBar`) : « Répondues : X / N » + barre de remplissage + bouton « Terminer » (devient « Voir la correction » quand tout est répondu).
- Bouton « ✅ Terminer et voir la correction » sous la dernière question.
- Si des questions sont sans réponse : elles sont encadrées en orange (`.missing`), la page défile vers la première, un message propose « Corriger quand même » (les questions vides comptent alors comme fausses).

**Correction (`submit()`)**

- Pour toutes les questions à la fois : bonne réponse en vert (`.good`), réponse fausse choisie en rouge (`.bad`), feedback « Bravo ! » / « Pas tout à fait. » / « Pas de réponse. » + explication.
- Barre du bas : « Score : X / N », bouton « Nouveau QCM ».
- Panneau de résultat (`#resultBox`) : score, pourcentage, message selon le pourcentage (≥ 90, ≥ 70, ≥ 50, < 50), tableau des bonnes réponses par chapitre, boutons « 🎲 Nouveau QCM (mêmes réglages) », « 🔁 Refaire mes N erreur(s) » (rejoue les questions fausses ou vides, options remélangées) et « ⚙️ Modifier les réglages ».

### 4.4 PDF imprimable

- A4, marges 12/11/14 mm, couleurs conservées (`print-color-adjust: exact`), 49 pages à la dernière génération.
- Masqués : sommaire latéral, bouton « ↑ », onglets et zones interactives du quiz.
- Page 1 : en-tête + **sommaire imprimé** (`.toc-print`) avec titres de partie cliquables (liens internes) et sous-sujets en ligne séparés par « · » ; saut de page après.
- Chaque partie commence sur une nouvelle page ; `break-inside: avoid` sur figures, encadrés, tableaux, blocs de code.
- Quiz statique : les 31 cartes avec une ligne pour répondre, puis un QCM de **5 questions par chapitre (40)** prises dans l'ordre de la banque, options en rotation déterministe, puis un **corrigé** complet (cartes + QCM avec explication).

## 5. Modèles de données

**Toutes les données sont des tableaux JavaScript positionnels déclarés dans le `<script>` de la page ; aucune donnée n'est chargée de l'extérieur ni persistée.**

### 5.1 Chapitres (`CH`)

Clé = id du chapitre ; valeur = [libellé affiché, couleur CSS]. Sert aux filtres, étiquettes et couleurs du quiz.

```javascript
const CH = {
  p1: ['1 · Ordinateur', 'var(--c1)'],
  p2: ['2 · Bases', 'var(--c2)'],
  p3: ['3 · Représentations', 'var(--c3)'],
  p4: ['4 · Organisation', 'var(--c4)'],
  p5: ['5 · Logique', 'var(--c5)'],
  p6: ['6 · Circuits', 'var(--c6)'],
  p7: ['7 · Mic-1', 'var(--c7)'],
  lm: ['8 · Langage machine', 'var(--c10)']
};
```

### 5.2 Banque QCM (`QBANK`, 245 questions)

Format : `[chapitre, question, bonne réponse, [mauvaises réponses], explication]`. La bonne réponse est toujours stockée en 3ᵉ position ; l'ordre affiché est mélangé à l'exécution. Nombre de mauvaises réponses : 1 à 3 (les questions dont la réponse est 0 ou 1 n'ont que 2 options).

```javascript
const QBANK = [
  ["p1", "Un programme, c'est…", "un ensemble d'instructions",
   ["un composant matériel du CPU", "un type de mémoire", "un périphérique de sortie"],
   "Un programme est une suite d'instructions, comme une recette de cuisine."],
  ["p5", "Que vaut NAND(1, 1) ?", "0", ["1"], "ET donne 1, puis NON donne 0."],
  // …
];
```

| Chapitre | Questions QCM | Cartes |
| --- | --- | --- |
| p1 · Ordinateur | 17 | 0 |
| p2 · Bases | 34 | 5 |
| p3 · Représentations | 41 | 6 |
| p4 · Organisation | 27 | 3 |
| p5 · Logique | 30 | 3 |
| p6 · Circuits | 32 | 4 |
| p7 · Mic-1 | 36 | 5 |
| lm · Langage machine | 28 | 5 |
| **Total** | **245** | **31** |

Contrôle fait après écriture : 5 champs par entrée, tableau de mauvaises réponses présent, aucune option en double dans une même question.

### 5.3 Cartes (`FLASH`, 31 cartes)

Format : `[chapitre, question, réponse]`.

```javascript
const FLASH = [
  ['p2', 'Combien de valeurs différentes peut-on écrire sur n bits ?',
   '2ⁿ valeurs. Sur 8 bits : 2⁸ = 256 valeurs (de 0 à 255).'],
  // …
];
```

### 5.4 Question tirée (état en mémoire, tableau `quiz`)

Objet créé par `build()` pour chaque question du QCM en cours :

```javascript
{
  ch: 'p5',                 // chapitre
  q: 'Que vaut NAND(1, 1) ?',
  opts: ['1', '0'],         // options mélangées
  good: 1,                  // indice de la bonne réponse dans opts
  exp: 'ET donne 1, puis NON donne 0.',
  src: [/* entrée QBANK d'origine, pour « Refaire mes erreurs » */],
  ans: undefined,           // indice choisi, undefined = sans réponse
  el: HTMLElement           // carte .mcq affichée
}
```

### 5.5 Configuration du QCM

Pas d'objet de config dédié : l'état vit dans le DOM et dans `sel` (un `Set` des chapitres cochés, initialisé à tous). `wanted()` lit `#nbNum` et le borne à [10, 50] (20 si invalide). Rien n'est sauvegardé entre deux visites.

## 6. Décisions et choix rejetés

**Les décisions ci-dessous viennent des demandes explicites de l'utilisateur ou de contraintes techniques rencontrées pendant la conversation.**

### Décisions finalisées

| Décision | Origine |
| --- | --- |
| Périmètre du syllabus limité à ce que couvrent les supports de cours | Demande utilisateur |
| Page HTML colorée comme format principal, avec sommaire et quiz | Demande utilisateur (11/11) |
| PDF « avec ces couleurs » dérivé du HTML | Demande utilisateur (11/11) |
| Chaque nouveau cours s'ajoute comme nouvelle partie, en s'appuyant aussi sur le syllabus | Demande utilisateur (17/11) |
| Vision en couches : « Langage machine — partie 8 (IJVM : partie 7) » | Correction utilisateur (18/11) |
| Sommaire indiquant la partie ET le sous-sujet en cours | Demande utilisateur (20/11) |
| Suppression de la barre de progression en haut de l'écran | Demande utilisateur (20/11) |
| QCM : 10 à 50 questions au choix, chapitres au choix, tirées d'une banque ≥ 200 qui grandit avec la synthèse | Demande utilisateur (20/11) ; 245 questions écrites |
| QCM : au moins 1 question par chapitre coché | Demande utilisateur (20/11) |
| QCM : aucune correction avant la fin du QCM entier | Demande utilisateur (20/11) |
| Questions sans réponse au moment de terminer : signalées, avec option « Corriger quand même » (comptées fausses) | Choix d'implémentation |
| Bonne réponse stockée dans un champ dédié (3ᵉ champ), options mélangées à l'affichage | Choix d'implémentation : évite les erreurs d'indice à la saisie |
| Nouvelle partie insérée avec l'id `lm` (affichée « 8 »), révision gardée en `p8` (affichée « 9 ») | Choix d'implémentation : ne pas casser les ancres |
| PDF : 40 questions QCM (5 par chapitre) + corrigé, pas les 245 | Choix d'implémentation : longueur du PDF |
| Polices du PDF installées localement via npm @fontsource | Contrainte : Google Fonts injoignable depuis l'environnement |

### Choix rejetés ou remplacés

| Choix | Remplacé par | Raison |
| --- | --- | --- |
| Doc Claude Docs comme support principal | Page HTML | L'utilisateur voulait plus de couleurs, un sommaire et des quiz |
| Barre de progression de lecture en haut | Rien (supprimée) | Demande utilisateur |
| QCM fixe de 24 questions avec correction immédiate | QCM configurable, correction à la fin | Demandes utilisateur successives |
| Tirage purement aléatoire | Tirage avec 1 question minimum par chapitre coché | Demande utilisateur |
| Correction affichée dès le clic | Sélection modifiable, correction groupée | Demande utilisateur |
| Sommaire imprimé en 2 colonnes avec sous-sujets en liste | 1 colonne, sous-sujets en ligne, saut de page après | Le sommaire débordait sur 2 pages |
| Barre de score collante (`position: sticky`) dans une section en `overflow: hidden` | `overflow: visible` sur `#quiz` | Le `overflow: hidden` empêchait la barre de rester visible |
| Détection du clic « mauvaise réponse » par un écouteur en phase de capture | Index choisi stocké directement dans le gestionnaire de clic | Ordre d'exécution des écouteurs non fiable |

## 7. Extraits de code clés

**Extraits copiés du fichier final `synthese-info-f102.html` (version publiée le 20/11), sauf le build PDF résumé en 7.5.**

### 7.1 Mélange et tirage avec 1 question minimum par chapitre

```javascript
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

function generate(){
  const n=wanted();
  // au moins 1 question de chaque chapitre coché, puis le reste au hasard
  const pool=shuffle(QBANK.filter(q=>sel.has(q[0])));
  const picked=[];
  [...sel].forEach(k=>{const q=pool.find(x=>x[0]===k&&!picked.includes(x));if(q)picked.push(q);});
  const rest=pool.filter(q=>!picked.includes(q));
  build(shuffle(picked.slice(0,n).concat(rest.slice(0,Math.max(0,n-picked.length)))));
  document.getElementById('quiz').scrollIntoView({behavior:'smooth'});
  setTimeout(()=>mbox.scrollIntoView({behavior:'smooth'}),50);
}

function build(list){
  quiz=list.map(q=>{const opts=shuffle([q[2]].concat(q[3]));
    return {ch:q[0],q:q[1],opts,good:opts.indexOf(q[2]),exp:q[4],src:q,ans:undefined};});
  renderQuiz();
}
```

### 7.2 Sélection sans correction, puis correction groupée

```javascript
// dans renderQuiz(), pour chaque option :
b.onclick=()=>{if(corrected)return;it.ans=i;
  [...o.children].forEach((x,j)=>x.classList.toggle('sel',j===i));
  d.classList.remove('missing');score();};

function submit(force){
  const missing=quiz.filter(x=>x.ans===undefined);
  const w=document.getElementById('submitWarn');
  if(missing.length&&!force){
    missing.forEach(x=>x.el.classList.add('missing'));
    w.innerHTML='Il te reste '+missing.length+' question(s) sans réponse (encadrées en orange). <button class="mini" id="forceBtn">Corriger quand même</button>';
    document.getElementById('forceBtn').onclick=()=>submit(true);
    missing[0].el.scrollIntoView({behavior:'smooth',block:'center'});
    return;
  }
  corrected=true;
  const sb=document.querySelector('#mcqBox .submit');if(sb)sb.remove();
  quiz.forEach(it=>{
    const o=it.el.querySelector('.opts'),fb=it.el.querySelector('.fb');
    it.el.classList.remove('missing');
    [...o.children].forEach((b,i)=>{b.disabled=true;b.classList.remove('sel');
      if(i===it.good)b.classList.add('good');if(i===it.ans&&i!==it.good)b.classList.add('bad');});
    const ok=it.ans===it.good;
    fb.className='fb '+(ok?'ok':'ko');
    fb.innerHTML='<strong>'+(ok?'Bravo ! ':(it.ans===undefined?'Pas de réponse. ':'Pas tout à fait. '))+'</strong>'+esc(it.exp);
  });
  score();showResult();
  rbox.scrollIntoView({behavior:'smooth'});
}
```

### 7.3 Sommaire « Tu es ici » (cœur de `spy()`)

```javascript
function spy(){
  const y=140;
  let ci=0;
  sections.forEach((s,i)=>{if(s.el.getBoundingClientRect().top<=y)ci=i;});
  const cur=sections[ci];
  let si=-1;
  cur.subs.forEach((su,i)=>{if(su.el.getBoundingClientRect().top<=y)si=i;});
  const key=ci+':'+si;
  if(key===lastKey)return; lastKey=key;
  sections.forEach((s,i)=>{
    s.a.classList.toggle('active',i===ci);
    s.a.classList.toggle('done',i<ci);
    s.subs.forEach((su,j)=>{
      su.a.classList.toggle('sub-active',i===ci&&j===si);
      su.a.classList.toggle('sub-done',i<ci||(i===ci&&j<si));
    });
  });
  // … mise à jour de #here / #hereMobile et défilement du sommaire
}
let tick=false;
addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(()=>{tick=false;spy();});}},{passive:true});
```

La couleur des sous-liens vient de la variable `--c` recopiée sur le `<li>` parent : `sections.forEach(s=>s.a.parentElement.style.setProperty('--c',s.color));` (sans cette ligne, les sous-liens n'avaient pas de couleur).

### 7.4 Correctifs CSS notables

```css
section.part#quiz{overflow:visible}   /* permet à #scoreBar de rester collant */
.score strong{color:#fff}             /* le texte du score était invisible (strong global en #0f172a) */
.mcq button.o.sel{border-color:var(--k);background:color-mix(in srgb,var(--k) 14%,white)}
.mcq.missing{outline:3px solid #f59e0b;outline-offset:2px}
```

### 7.5 Build du PDF (`/tmp/bp.py`, résumé)

1. Lit `synthese-info-f102.html`.
2. Remplace les `<link>` Google Fonts par des `@font-face` vers les fichiers `.woff2` @fontsource en `file://`.
3. Ajoute la feuille de style d'impression (`@page{size:A4;margin:12mm 11mm 14mm}`, `print-color-adjust:exact`, masquage du sommaire latéral et du quiz interactif, sauts de page par partie).
4. Génère le sommaire imprimé `.toc-print` à partir des liens du `nav.toc`.
5. Injecte `/tmp/printquiz.js` (cartes + 5 QCM par chapitre + corrigé) après la ligne d'initialisation des onglets.
6. Écrit `print.html`, puis :

```bash
google-chrome --headless=new --no-sandbox --disable-gpu --allow-file-access-from-files \
  --no-pdf-header-footer --virtual-time-budget=5000 \
  --print-to-pdf=/home/claude/work/synthese.pdf file:///home/claude/work/print.html
```

## 8. Points ouverts / TODO

**Le plus urgent : les scripts et sources de travail ne vivent que dans l'espace de la session (`/home/claude/work`, `/tmp`) ; seule la page publiée et le PDF envoyé sont sûrs d'être conservés.**

- [ ] Sauvegarder durablement `qbank.js`, `flash.js`, `bp.py` et `printquiz.js` (par exemple dans le Project « Site Synthese »), car `/tmp` peut être vidé.
- [ ] À chaque nouveau cours : ajouter une partie (sous-sujets dans le sommaire, couleur), compléter la fiche de révision, et **ajouter des questions à `QBANK`** et au besoin une entrée dans `CH` (engagement pris : la banque grandit avec la synthèse).
- [ ] Couvrir la suite du chapitre 6 du syllabus (§6.2 et suivants) quand les supports de cours l'auront abordée.
- [ ] Régénérer le PDF : il date du 20/11 14 h 46, avant les deux dernières modifications du QCM (1 question minimum par chapitre, correction à la fin). Ces modifications ne touchent que le quiz interactif, masqué dans le PDF, mais la régénération n'a pas été faite.
- [ ] Le Doc Claude Docs du début est obsolète (contenu du 09/11, sans les ajouts suivants) : à mettre à jour ou à abandonner.
- [ ] Aucune carte question/réponse pour la partie 1 (`p1`).
- [ ] Incohérence de nommage à garder en tête : id `p8` = partie affichée « 9 », id `lm` = partie affichée « 8 ».
- [ ] Les 245 questions ont été vérifiées à l'écriture et contrôlées automatiquement sur leur structure (5 champs, pas d'option en double), mais pas relues une par une par une seconde personne.
- [ ] Polices du PDF : sous-ensemble « latin » uniquement ; les caractères spéciaux (₂, ⁿ, ∧…) s'affichent avec une police de secours.
- [ ] Rien n'est mémorisé entre deux visites (réglages du QCM, scores) : non demandé à ce stade.
- [ ] Tests faits : navigateur desktop 1300 px et mobile 400 px (Chrome headless). Pas testé sur Safari ni Firefox.
