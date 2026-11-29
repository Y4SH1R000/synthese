# Spec technique — Synthèse interactive MATH-F-117

> État au 29/11/2026 (dernière livraison : version **sans exercices**). Ce document décrit uniquement ce qui a été construit et validé dans la conversation.

---

## 1. Objectif et périmètre

**Objectif :** une page de révision interactive et colorée pour le cours **MATH-F-117 – Mathématiques élémentaires** (BA1 Informatique, Prof. L. La Fuente), produite à partir des supports fournis par l'étudiant.

**Sources utilisées (15 PDF) :**

| Type | Fichiers | Usage |
|---|---|---|
| Slides annotées | `Cours0-Intro`, `1NotionsDeBase` … `7Complexes` (8 fichiers) | Contenu principal des chapitres (texte extrait avec `pdftotext`) |
| Syllabus du cours | `117-syllabus.pdf` | Structure des chapitres et vérification des notations |
| Renforcement math (M. Leonora) | `VECTEURS`, `Calcul_Integral`, `Les_nombres_complexes`, `LOGAEXPO`, `Fonctions` | Intégré aux chapitres correspondants ou à une catégorie finale |
| Syllabus d'exercices | `SyllaExercices_117.pdf` (29 pages) | Utilisé jusqu'à la v3 (pages d'exercices cachées) ; **retiré dans la version finale** |

**Périmètre livré :**
- 7 chapitres (sujets numérotés + sous-sujets) ;
- intégration du renforcement dans les chapitres concernés + une catégorie **★ Renforcement** en fin de page pour ce qui ne correspond à aucun chapitre ;
- mini-quiz par chapitre ;
- QCM paramétrable (10 → 200 questions, choix des chapitres) sur une banque de 200 questions ;
- sommaire latéral gauche qui suit le défilement ;
- livraison finale : **un seul fichier HTML autonome** (`Synthese_MATH-F-117.html`, ~2,92 Mo), **sans les exercices du syllabus**.

**Hors périmètre / non fait :** exercices du syllabus (retirés à la demande de l'utilisateur) ; lecture des annotations manuscrites des slides (non OCR) ; export PDF ; sauvegarde de la progression.

---

## 2. Architecture

### 2.1 Fichiers de travail (build)

```
/home/claude/site/
├── template.html     # page source : HTML + CSS + JS, placeholder {{BANK}}
├── bank.txt          # banque QCM : 200 lignes, 1 question / ligne
├── ex/p-01.jpg … p-29.jpg   # pages d'exercices rasterisées (plus utilisées dans la version finale)
└── index.html        # sortie du build (version artifact multi-fichiers)
/home/claude/out/
└── Synthese_MATH-F-117.html # sortie finale autonome (tout inliné)
```

### 2.2 Structure de la page (DOM)

```
<button id="sbtoggle">            ← bouton « ☰ Sommaire » (mobile uniquement)
<aside id="sidebar">              ← sommaire fixe à gauche (270 px)
  ul.sb-list > li.sb-ch[data-target] > a.sb-link + ul.sb-sub (sous-sujets générés en JS)
  div.sb-progress > #sbbar        ← barre de progression de lecture
<div class="layout-pad">          ← padding-left: 290 px (0 sous 980 px)
  <header class="hero">           ← titre, sous-titre, badges
  <main>
    section.box.tip               ← infos pratiques (examen, légende des couleurs)
    section.chap#ch1 … #ch7       ← chapitres (--k = couleur du chapitre)
      .chap-head (numéro, titre, résumé, .toc)
      .chap-body
        .topic#c1-1 … (h3[data-n="1.1"]) → .sub (h4) → .box.{def|prop|warn|ex|renf|tip}
        div.mini[data-cat="1"]    ← mini-quiz (rempli en JS)
    section.chap#chR              ← ★ Renforcement (R.1–R.3) + mini-quiz
    section.chap#qcm              ← panneau QCM (#nq, presets, #chapsel, #gen, #qlist, #score, #correct)
  <footer>
<script type="text/plain" id="bank">  ← banque QCM brute (injectée au build)
<script> … </script>                   ← logique (IIFE)
```

### 2.3 Contenu des chapitres

| Id | Chapitre | Sujets | Renforcement intégré |
|---|---|---|---|
| `ch1` | Notions de base | 1.1 Nombres · 1.2 Ensembles · 1.3 Ordre & intervalles · 1.4 Opérations (Σ, |x|, puissances, logs) · 1.5 Équations · 1.6 Polynômes · 1.7 Géométrie | Équations/inéquations exponentielles & logarithmiques (LOGAEXPO) |
| `ch2` | Trigonométrie | 2.1 Angles · 2.2 Définitions · 2.3 arcsin/arccos/arctan · 2.4 Angles associés · 2.5 Triangles · 2.6 Sommes d'angles · 2.7 Formulaire | — |
| `ch3` | Géométrie analytique | 3.1 Repères · 3.2 Vecteurs · 3.3 Opérations · 3.4 Polaires/cylindriques/sphériques · 3.5 Produit scalaire · 3.6 Produit vectoriel · 3.7 Équations · 3.8 Angles & distances | Vecteurs : égalité, colinéarité, Chasles, combinaison linéaire, base (VECTEURS) |
| `ch4` | Fonctions | 4.1 Graphes · 4.2 Opérations · 4.3 Classes · 4.4 Propriétés · 4.5 Réciproques | Domaine & image, composition, méthode de la réciproque (Fonctions) |
| `ch5` | Dérivées | 5.1 Définition · 5.2 Fonctions usuelles · 5.3 Opérations · 5.4 Tableau · 5.5 Comportement | — |
| `ch6` | Primitives | 6.0 Définition · 6.1 Immédiates (+ sh/ch) · 6.2 Linéarité · 6.3 Changement de variable · 6.4 Par parties · 6.5 Fractions simples | Démarche I/S/P + 3 cas des fractions rationnelles (Calcul_Integral) |
| `ch7` | Nombres complexes | 7.1 Définition · 7.2 Opérations · 7.3 Conjugué & module · 7.4 Forme polaire · 7.5 Racines n-ièmes · 7.6 Équations | Puissances de i, forme trigonométrique (Les_nombres_complexes) |
| `chR` | ★ Renforcement | R.1 Étude complète de fonction · R.2 Modélisation exponentielle · R.3 Interprétation de l'intégrale | (catégorie dédiée) |

Historique : jusqu'à la v3, chaque chapitre 1–7 se terminait par les pages d'exercices correspondantes du syllabus (ch1 p.2–5, ch2 p.6–7, ch3 p.8–13, ch4 p.14–15, ch5 p.16–24, ch6 p.25–27, ch7 p.28–29). Ces blocs ont été supprimés dans la version finale.

---

## 3. Stack technique

| Élément | Choix |
|---|---|
| Langages | HTML5, CSS3 (variables CSS, `color-mix()`, `:has()`, grid/flex), JavaScript vanilla (ES2015+, aucune dépendance applicative) |
| Rendu des maths | **MathJax 3, sortie SVG** (`tex-svg.js`), délimiteurs `\( \)` et `\[ \]` ; re-rendu dynamique via `MathJax.typesetPromise([el])` |
| Polices | Google Fonts : Fraunces (titres), Inter (texte), JetBrains Mono (code) — chargées en ligne ; repli `Georgia`/`system-ui` hors ligne |
| Build | Python 3 (scripts ad hoc) : échappement `<`/`>` dans les maths, injection de `bank.txt` dans `{{BANK}}`, injection de la fonction `esc` ; pour la version finale : MathJax encodé en base64 (plus d'images) |
| Préparation des sources | `pdftotext -layout` (texte des slides/syllabus) ; (v1–v3 uniquement : `pdftoppm` + ImageMagick pour les pages d'exercices en JPEG) |
| Tests | Playwright + Google Chrome headless (MathJax servi localement via `npm i mathjax@3` et interception de route) |
| Hébergement | v1/v2 : artifact claude.ai multi-fichiers (`index.html` + `ex/*.jpg`) ; v3 : fichier HTML unique avec exercices (~6,08 Mo) ; **final : fichier HTML unique autonome sans exercices**, ouvrable en `file://` sans internet |

---

## 4. Fonctionnalités implémentées

### 4.1 Sommaire latéral (scrollspy)
- `aside#sidebar` en `position:fixed`, à gauche, largeur 270 px, scroll interne.
- Entrées : 7 chapitres + ★ Renforcement + 🎯 QCM, chacune avec une pastille de la couleur du chapitre.
- Les sous-sujets (`.topic[id]`) de chaque chapitre sont **générés en JS** à partir des `h3` (numéro `data-n` + titre).
- Au défilement (throttle par `requestAnimationFrame`) : la section dont le `offsetTop ≤ scrollY + 140` devient **active** (fond coloré) ; sa liste de sous-sujets se déplie (`max-height` animé) ; le sous-sujet courant est surligné (`.on`) ; la sidebar défile automatiquement pour garder l'entrée active visible.
- Barre de progression `#sbbar` = % de défilement de la page (dégradé des 7 couleurs).
- **≤ 980 px** : sidebar masquée (`translateX(-100%)`), ouverte via le bouton flottant « ☰ Sommaire » ; un clic sur un lien la referme.

### 4.2 Contenu
- Encadrés typés : Définition (bleu), Propriété (vert), Attention (rouge), Exemple (ambre), Renforcement (dégradé violet/or, bordure pointillée), Astuce/Méthode (gris).
- Tableaux (`table.t`), blocs de code Python commentés (`pre.py`, ch.1 : produit cartésien et somme).
- Couleurs de chapitre : `--c1 #2f6fed`, `--c2 #f2711c`, `--c3 #10a37f`, `--c4 #8b4fe0`, `--c5 #e5394a`, `--c6 #0aa5c2`, `--c7 #e0408f`, `--cR #c8930a`, `--cQ #1d1b2e`.

### 4.3 Mini-quiz
- Un par chapitre + un pour ★ Renforcement (`div.mini[data-cat]`).
- **4 questions tirées au hasard** dans la banque, catégorie du chapitre ; options mélangées.
- Clic sur une option → verrouillage, bonne réponse en vert, mauvaise en rouge, explication affichée immédiatement.
- Bouton « 🔄 Nouvelles questions » → nouveau tirage.

### 4.4 QCM
- **Nombre de questions** : champ `#nq` (défaut 20, min 10) + presets 10/20/30/50/100/200.
- **Choix des chapitres** (`#chapsel`) : cases 1–7 **cochées par défaut** ; ★ Renforcement **décoché par défaut** (optionnel). Raccourcis « Tout cocher » et « Chapitres du cours uniquement ». Affichage « · N questions disponibles » (190 par défaut, 200 avec R).
- **Génération** :
  1. erreur « ⚠️ Coche au moins un chapitre. » si aucune case ;
  2. `n` borné à `[10, taille du pool]` (valeur corrigée dans le champ) ;
  3. **1 question garantie par chapitre coché**, puis complément aléatoire sans doublon ;
  4. mélange final de l'ordre des questions et des options.
- Chaque carte affiche une puce colorée du chapitre. Compteur « Répondu : x / n ».
- **Correction** (bouton collant « ✅ Corriger ») : bonne réponse en vert, choix faux en rouge, explications affichées, score global `ok / n · %`, message selon le score (≥90 🏆, ≥70 🎉, ≥50 👍, sinon 💪), **barres de score par chapitre** (vert ≥70 %, jaune ≥50 %, rouge sinon), bouton « 🔁 Nouveau QCM ». Une question sans réponse compte comme fausse.

---

## 5. Modèles de données

### 5.1 Format source de la banque (`bank.txt`)
Une question par ligne, 7 champs séparés par `§` :

```
cat§question§bonne_réponse§mauvaise_1§mauvaise_2§mauvaise_3§explication
```

- `cat` ∈ `1`…`7`, `R` ; texte avec LaTeX MathJax (`\( … \)`).
- Répartition : ch1 = 29, ch2 = 28, ch3 = 28, ch4 = 26, ch5 = 28, ch6 = 26, ch7 = 25, R = 10 → **200**.
- Les 2 questions du renforcement vecteurs sont classées en `3` (préfixe « (Renforcement) »).

Exemple réel :
```
1§Quelle affirmation est vraie ?§\(\{2\}\subset\{2,3\}\)§\(\{2\}\in\{2,3\}\)§\(2\subset\{2,3\}\)§\(\{2,3\}\subset\{2\}\)§\(\in\) relie un élément à un ensemble, \(\subset\) relie deux ensembles. …
```

### 5.2 Objet question en mémoire (après parsing)
```js
{
  id: 2,                         // index de ligne
  cat: "1",                      // "1".."7" | "R"
  q: "Quelle affirmation est vraie ?",
  good: "\\(\\{2\\}\\subset\\{2,3\\}\\)",
  bad: ["\\(\\{2\\}\\in\\{2,3\\}\\)", "\\(2\\subset\\{2,3\\}\\)", "\\(\\{2,3\\}\\subset\\{2\\}\\)"],
  ex: "\\(\\in\\) relie un élément à un ensemble, …"
}
```
Tous les champs passent par `esc()` (`& < >` → entités) avant insertion via `innerHTML`.

### 5.3 Configuration des chapitres (JS)
```js
const CATS  = ['1','2','3','4','5','6','7','R'];
const NAMES = {'1':'1 · Notions de base','2':'2 · Trigonométrie','3':'3 · Géométrie','4':'4 · Fonctions',
               '5':'5 · Dérivées','6':'6 · Primitives','7':'7 · Complexes','R':'★ Renforcement'};
const COL   = {'1':'var(--c1)', … ,'R':'var(--cR)'};
```

### 5.4 Configuration déclarative dans le HTML
```html
<div class="mini" data-cat="5"></div>          <!-- mini-quiz du chapitre 5 -->
<li class="sb-ch" data-target="ch5" style="--k:var(--c5)">…</li>
<label style="--k:var(--cR)"><input type="checkbox" value="R"> ★ Renforcement (optionnel)</label>
```

---

## 6. Décisions finalisées et choix rejetés

| Décision retenue | Alternative rejetée | Raison |
|---|---|---|
| **Fichier HTML unique autonome** | Artifact claude.ai multi-fichiers (`index.html` + `ex/*.jpg`) | Demande explicite : « Je veux juste un fichier HTML » |
| **Pas d'exercices** dans la synthèse | Pages d'exercices du syllabus cachées derrière un bouton (v1–v3) | Demande explicite : « Finalement je veux sans les exercices » |
| MathJax inliné en base64 | MathJax via CDN jsDelivr | Fonctionnement hors ligne / en `file://` |
| MathJax **sortie SVG** | KaTeX ; MathJax CHTML | La CSP des artifacts n'autorisait les feuilles de style que depuis fonts.googleapis.com (CSS KaTeX bloquée) ; SVG n'a besoin d'aucune police externe |
| (v1–v3) Pages d'exercices en **images** du PDF | Retaper les exercices en texte | Extraction texte des formules illisible — décision devenue sans objet après le retrait des exercices |
| Séparateur `§` dans la banque | `|` | `|` entre en conflit avec la valeur absolue `|x|` |
| Banque en `<script type="text/plain">` | Objets JS littéraux | Évite d'échapper les antislashs LaTeX |
| Mini-quiz tirés de la banque QCM | Questions de mini-quiz séparées | Réutilisation, tirage renouvelable |
| Sommaire **latéral gauche** avec scrollspy | Barre de navigation horizontale en haut (v1) | Demande explicite de l'utilisateur |
| Renforcement **décoché par défaut** dans le QCM, chapitres 1–7 cochés | v1 : tous inclus, 1 question R garantie | Demande explicite de l'utilisateur |
| Renforcement intégré dans les chapitres correspondants + catégorie finale pour le reste | Section renforcement séparée unique | Consigne initiale de l'utilisateur |
| Page HTML construite à la main | Types d'artifact Docs / Slides / Design | Aucun type ne couvre quiz + QCM interactifs |

---

## 7. Extraits de code clés (version finale)

### 7.1 Parsing et échappement de la banque
```js
const esc = s => (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const BANK = document.getElementById('bank').textContent.trim().split('\n').map((l,i) => {
  const p = l.split('§').map(esc);
  return { id:i, cat:p[0].trim(), q:p[1], good:p[2], bad:[p[3],p[4],p[5]], ex:p[6]||'' };
});
const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const typeset = el => { if(window.MathJax&&MathJax.typesetPromise){MathJax.typesetPromise([el]).catch(()=>{});} else {setTimeout(()=>typeset(el),400);} };
```

### 7.2 Génération du QCM (≥ 1 question par chapitre coché)
```js
function selCats(){ return [...document.querySelectorAll('#chapsel input:checked')].map(i=>i.value); }
function generate(){
  const err=document.getElementById('qerr'); err.style.display='none';
  const cats=selCats();
  if(!cats.length){ err.textContent='⚠️ Coche au moins un chapitre.'; err.style.display='block'; return; }
  const pool=BANK.filter(q=>cats.includes(q.cat));
  let n=parseInt(nq.value,10); if(isNaN(n)) n=10; n=Math.max(10,Math.min(pool.length,n));
  nq.value=n;
  const chosen=[]; const used=new Set();
  cats.forEach(c=>{ const q=shuffle(pool.filter(x=>x.cat===c))[0]; if(q){ chosen.push(q); used.add(q.id); } });
  shuffle(pool.filter(x=>!used.has(x.id))).slice(0,Math.max(0,n-chosen.length)).forEach(q=>chosen.push(q));
  const qs=shuffle(chosen);
  list.innerHTML=''; score.style.display='none';
  qs.forEach((q,i)=>list.appendChild(qCard(q,i+1,'qcm')));
  actions.style.display='flex'; updateInfo(); typeset(list);
  list.scrollIntoView({behavior:'smooth',block:'start'});
}
```

### 7.3 Carte question (mini-quiz vs QCM)
```js
function qCard(q,n,mode){
  const d=document.createElement('div'); d.className='q'; d.style.setProperty('--k',COL[q.cat]);
  const opts=shuffle([{t:q.good,ok:true},...q.bad.map(t=>({t,ok:false}))]);
  d.innerHTML=`<div class="qt"><span class="qn">${n}</span>${mode==='qcm'?`<span class="chip" style="background:${COL[q.cat]}">${NAMES[q.cat]}</span>`:''}${q.q}</div>
  <div class="opts">${opts.map((o,i)=>`<button class="opt" data-ok="${o.ok?1:0}"><span class="l">${'ABCD'[i]}</span><span>${o.t}</span></button>`).join('')}</div>
  <div class="expl">${q.ex}</div>`;
  d._q=q;
  const bs=[...d.querySelectorAll('.opt')];
  bs.forEach(b=>b.addEventListener('click',()=>{
    if(d.dataset.done) return;
    if(mode==='mini'){                       // correction immédiate
      d.dataset.done=1;
      bs.forEach(x=>{x.disabled=true; if(x.dataset.ok==='1') x.classList.add('ok');});
      if(b.dataset.ok!=='1') b.classList.add('ko');
      d.querySelector('.expl').classList.add('show');
    } else {                                 // QCM : simple sélection
      bs.forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); updateInfo();
    }
  }));
  return d;
}
```

### 7.4 Scrollspy du sommaire
```js
function spy(){
  ticking=false; const y=window.scrollY+140;
  let cur=chs[0]; chs.forEach(li=>{ if(document.getElementById(li.dataset.target).offsetTop<=y) cur=li; });
  chs.forEach(li=>li.classList.toggle('active',li===cur));
  let tcur=null; topics.forEach(tp=>{ if(tp.offsetTop<=y && cur.contains(sb.querySelector('[data-t="'+tp.id+'"]'))) tcur=tp.id; });
  sb.querySelectorAll('.sb-sub a').forEach(a=>a.classList.toggle('on',a.dataset.t===tcur));
  const on=sb.querySelector('.sb-sub a.on')||cur.querySelector('.sb-link');
  const r=on.getBoundingClientRect();
  if(r.top<60||r.bottom>window.innerHeight-60) sb.scrollTo({top:on.offsetTop-sb.clientHeight/2,behavior:'smooth'});
  const h=document.documentElement;
  document.getElementById('sbbar').style.width=(100*h.scrollTop/Math.max(1,h.scrollHeight-h.clientHeight))+'%';
}
window.addEventListener('scroll',()=>{ if(!ticking){ ticking=true; requestAnimationFrame(spy); } },{passive:true});
```

### 7.5 Build (échappement des maths statiques + injection)
```python
fix = lambda m: m.group(0).replace('<','&lt;').replace('>','&gt;')
body = re.sub(r'\\\((.*?)\\\)', fix, body, flags=re.S)   # \( … \)
body = re.sub(r'\\\[(.*?)\\\]', fix, body, flags=re.S)   # \[ … \]
t = t.replace('{{BANK}}', open('bank.txt', encoding='utf8').read().strip())
# version autonome :
t = t.replace('<script defer src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js"></script>',
              '<script defer src="data:text/javascript;base64,' + b64(mathjax) + '"></script>')
```

---

## 8. Points ouverts / TODO

1. **Annotations manuscrites** des slides non intégrées (pas d'OCR) — à ajouter si l'étudiant fournit les pages importantes.
2. **Pas de persistance** (localStorage) : progression, scores et sélection du QCM perdus au rechargement.
3. **Polices Google Fonts** chargées en ligne : hors ligne, repli sur polices système.
4. **Poids** du fichier final ≈ 2,92 Mo, dont ≈ 2 Mo pour MathJax inliné ; piste : version de MathJax plus légère.
5. La légende « Infos pratiques » mentionne encore les exercices de l'examen (TP) — c'est une information du cours, pas une fonctionnalité de la page.
6. Pas de mode sombre, pas d'impression/export PDF (non demandés).
7. Banque QCM non relue par une personne externe.

Corrigés le 29/11/2026 : suppression de la ligne morte `if(n>parseInt(nq.value,10)){}` dans `generate()` ; `esc()` est désormais directement dans `template.html`.
