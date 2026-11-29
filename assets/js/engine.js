/* ==========================================================================
   Synthèses ULB — moteur commun (JavaScript vanilla, aucune dépendance)

   Chargé dans le <head> de l'accueil et de chaque synthèse (après data.js) :
     - applique tout de suite le thème clair/sombre (pas de flash) ;
     - au chargement du DOM, construit soit l'accueil (body[data-page="accueil"]),
       soit la synthèse (body[data-page="synthese"]) à partir de window.SYNTHESE.

   Marqueurs déclaratifs reconnus dans le contenu d'une synthèse :
     <div data-mini-quiz data-type="qcm|dedie|vf|cartes" data-ch="c3" data-n="5" data-cle="limB" data-titre="…"></div>
     <div data-qcm></div>
     <div data-exercices data-pages="16-24"></div>

   Seules deux valeurs sont stockées dans localStorage (dans un try/catch) :
     syntheses.theme (« light » | « dark ») et syntheses.derniere (id de la dernière synthèse ouverte).
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Outils ---------- */
  var script = document.currentScript;
  // racine du site (dossier qui contient assets/), déduite de l'adresse de ce script : marche en file:// et en http
  var RACINE = script && script.src ? script.src.replace(/assets\/js\/engine\.js(\?.*)?$/, '') : '';

  var stockage = {
    lire: function (cle) { try { return window.localStorage.getItem(cle); } catch (e) { return null; } },
    ecrire: function (cle, val) { try { window.localStorage.setItem(cle, val); } catch (e) { /* stockage indisponible : on ignore */ } }
  };
  var CLE_THEME = 'syntheses.theme', CLE_DERNIERE = 'syntheses.derniere';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /** Mélange de Fisher-Yates (renvoie une copie). */
  function melanger(tab) {
    var a = tab.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /**
   * Met en forme un texte de question : échappe le HTML, puis `code` → <code>, ```bloc``` → bloc de code.
   * Si `html` est vrai, le texte est déjà du HTML écrit par nous (ex. MATH-F-114 : .binom, .frac) et passe tel quel.
   * Le LaTeX \( … \) traverse sans modification ; MathJax le rend ensuite.
   */
  function fmt(s, html) {
    if (s == null) return '';
    s = String(s);
    if (html) return s;
    return s.split('```').map(function (morceau, i) {
      if (i % 2) return '<span class="qcode">' + esc(morceau.replace(/^\n+|\n+$/g, '')) + '</span>';
      return esc(morceau).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, ' ');
    }).join('');
  }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'style') e.style.cssText = attrs[k];
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    if (html != null) e.innerHTML = html;
    return e;
  }
  var compteurId = 0;
  function nouvelId(prefixe) { compteurId += 1; return prefixe + '-' + compteurId; }
  function pourcent(a, b) { return b ? Math.round(100 * a / b) : 0; }
  var petitEcran = window.matchMedia('(max-width: 960px)');
  var mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  function defiler(cible, bloc) { if (cible) cible.scrollIntoView({ behavior: mouvementReduit.matches ? 'auto' : 'smooth', block: bloc || 'start' }); }

  /* ---------- Thème clair / sombre ---------- */
  var mqSombre = window.matchMedia('(prefers-color-scheme: dark)');
  var themeChoisi = stockage.lire(CLE_THEME);
  if (themeChoisi !== 'light' && themeChoisi !== 'dark') themeChoisi = null;
  function themeCourant() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function appliquerTheme(t) { document.documentElement.setAttribute('data-theme', t); majBoutonsTheme(); }
  function majBoutonsTheme() {
    var sombre = themeCourant() === 'dark';
    document.querySelectorAll('[data-action="theme"]').forEach(function (b) {
      b.setAttribute('aria-label', sombre ? 'Passer en mode clair' : 'Passer en mode sombre');
      b.setAttribute('title', sombre ? 'Mode clair' : 'Mode sombre');
      b.textContent = sombre ? '☀' : '☾';
    });
  }
  appliquerTheme(themeChoisi || (mqSombre.matches ? 'dark' : 'light'));
  mqSombre.addEventListener('change', function (e) { if (!themeChoisi) appliquerTheme(e.matches ? 'dark' : 'light'); });
  function basculerTheme() {
    themeChoisi = themeCourant() === 'dark' ? 'light' : 'dark';
    stockage.ecrire(CLE_THEME, themeChoisi);
    appliquerTheme(themeChoisi);
  }
  // l'impression se fait toujours en clair, puis on revient au thème d'avant
  var themeAvantImpression = null;
  window.addEventListener('beforeprint', function () { themeAvantImpression = themeCourant(); document.documentElement.setAttribute('data-theme', 'light'); });
  window.addEventListener('afterprint', function () { if (themeAvantImpression) appliquerTheme(themeAvantImpression); themeAvantImpression = null; });

  /* ---------- MathJax (chargé seulement si SYNTHESE.math) ---------- */
  var mathActive = false, aComposer = [];
  function chargerMathJax() {
    mathActive = true;
    window.MathJax = {
      tex: { inlineMath: [['\\(', '\\)']], displayMath: [['\\[', '\\]']] },
      svg: { fontCache: 'global' },
      options: { enableMenu: false },
      startup: {
        pageReady: function () {
          return window.MathJax.startup.defaultPageReady().then(function () {
            var liste = aComposer; aComposer = [];
            if (liste.length) return window.MathJax.typesetPromise(liste);
          });
        }
      }
    };
    var s = document.createElement('script');
    s.src = RACINE + 'assets/vendor/mathjax/tex-svg.js';
    s.async = true;
    document.head.appendChild(s);
  }
  /** Rend les formules d'un élément ajouté dynamiquement (quiz, QCM…). */
  function composerMaths(elt) {
    if (!mathActive || !elt) return;
    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetClear && window.MathJax.typesetClear([elt]);
      window.MathJax.typesetPromise([elt]).catch(function () { /* formule invalide : laissée en texte */ });
    } else aComposer.push(elt);
  }

  /* ==========================================================================
     QUESTIONS (rendu commun aux mini-quiz et au QCM)
     Question normalisée : { ch, q, bonne, mauvaises:[…], explication, indice, html }
     ========================================================================== */
  var S = null;           // window.SYNTHESE
  var CHAP = {};          // id → chapitre

  function couleurCh(ch) { return CHAP[ch] ? CHAP[ch].couleur : 'var(--accent)'; }
  function libelleCh(ch) {
    var c = CHAP[ch];
    if (!c) return ch;
    return (c.num && c.num !== '?' ? c.num + ' · ' : '') + (c.court || c.titre);
  }

  /**
   * Crée la carte d'une question.
   *   mode « immediat » : la réponse est corrigée dès le clic ;
   *   mode « differe »  : la réponse reste modifiable jusqu'à corriger().
   * opts : { numero, puce (afficher le chapitre), indice (bouton 💡), surReponse(item) }
   */
  function creerQuestion(src, opts) {
    var item = { src: src, choix: -1, corrigee: false, juste: false };
    var options = melanger([{ t: src.bonne, ok: true }].concat(src.mauvaises.map(function (m) { return { t: m, ok: false }; })));
    item.options = options;
    var d = el('div', { class: 'question', style: '--c:' + couleurCh(src.ch), 'data-ch': src.ch });
    var idRetour = nouvelId('retour');
    d.innerHTML =
      '<div class="q-tete"><span class="q-num">' + opts.numero + '</span>' +
      '<div class="q-enonce">' + fmt(src.q, src.html) + '</div>' +
      (opts.puce ? '<span class="puce-ch">' + esc(libelleCh(src.ch)) + '</span>' : '') + '</div>' +
      '<div class="options" role="group" aria-label="Réponses de la question ' + opts.numero + '"></div>' +
      (opts.indice && src.indice ? '<button type="button" class="btn btn-petit indice-btn" aria-expanded="false">💡 Indice</button><p class="indice" hidden>' + fmt(src.indice, src.html) + '</p>' : '') +
      '<div class="retour" id="' + idRetour + '" hidden></div>';
    var zone = d.querySelector('.options');
    options.forEach(function (o, i) {
      var b = el('button', { type: 'button', class: 'option', 'aria-pressed': 'false' },
        '<span class="opt-l" aria-hidden="true">' + 'ABCDEFGH'[i] + '</span><span>' + fmt(o.t, src.html) + '</span>');
      b.addEventListener('click', function () {
        if (item.corrigee) return;
        item.choix = i;
        if (opts.mode === 'immediat') corriger(item);
        else zone.querySelectorAll('.option').forEach(function (x, j) { x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        d.classList.remove('manquante');
        if (opts.surReponse) opts.surReponse(item);
      });
      zone.appendChild(b);
    });
    navigationFleches(zone, '.option');
    var bIndice = d.querySelector('.indice-btn');
    if (bIndice) bIndice.addEventListener('click', function () {
      var p = d.querySelector('.indice'), ouvert = p.hidden;
      p.hidden = !ouvert; bIndice.setAttribute('aria-expanded', String(ouvert));
    });
    item.el = d;
    return item;
  }
  /** Affiche la correction d'une question (vert/rouge + explication). */
  function corriger(item) {
    if (item.corrigee) return;
    item.corrigee = true;
    item.juste = item.choix >= 0 && item.options[item.choix].ok;
    var d = item.el, bonne = '';
    d.classList.remove('manquante');
    d.querySelectorAll('.option').forEach(function (b, i) {
      b.disabled = true; b.removeAttribute('aria-pressed');
      if (item.options[i].ok) { b.classList.add('juste'); bonne = item.options[i].t; }
      else if (i === item.choix) b.classList.add('fausse');
      else b.classList.add('estompee');
    });
    var r = d.querySelector('.retour'), src = item.src, tete;
    if (item.juste) tete = '<strong>✅ Correct !</strong> ';
    else if (item.choix < 0) tete = '<strong>⏭️ Pas de réponse.</strong> Bonne réponse : ' + fmt(bonne, src.html) + '. ';
    else tete = '<strong>❌ Pas tout à fait.</strong> Bonne réponse : ' + fmt(bonne, src.html) + '. ';
    r.className = 'retour ' + (item.juste ? 'juste' : (item.choix < 0 ? 'vide' : 'faux'));
    r.innerHTML = tete + fmt(src.explication, src.html);
    r.hidden = false;
    r.setAttribute('role', 'status');
    composerMaths(r);
  }
  /** Flèches haut/bas/gauche/droite, Début/Fin pour passer d'un bouton à l'autre dans un groupe. */
  function navigationFleches(groupe, selecteur) {
    groupe.addEventListener('keydown', function (e) {
      var cles = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: 'debut', End: 'fin' };
      if (!(e.key in cles)) return;
      var liste = Array.prototype.slice.call(groupe.querySelectorAll(selecteur)).filter(function (b) { return !b.disabled; });
      var i = liste.indexOf(document.activeElement);
      if (i < 0 || !liste.length) return;
      e.preventDefault();
      var c = cles[e.key];
      var j = c === 'debut' ? 0 : c === 'fin' ? liste.length - 1 : (i + c + liste.length) % liste.length;
      liste[j].focus();
    });
  }
  function messageScore(p, seuils) {
    seuils = seuils || [[90, 'Excellent, tu maîtrises ! 🏆'], [70, 'Très bien, encore quelques points à revoir 💪'], [50, 'Pas mal, révise les chapitres en rouge 📚'], [0, 'Courage : relis la synthèse et refais un QCM 🔁']];
    for (var i = 0; i < seuils.length; i++) if (p >= seuils[i][0]) return seuils[i][1];
    return '';
  }
  var SEUILS_MINI = [[80, '🎉 Bravo, c\'est maîtrisé !'], [60, '👍 Bien, encore un petit effort.'], [0, '📚 Relis cette partie et réessaie.']];

  /* ==========================================================================
     MINI-QUIZ (repliables, repliés par défaut) — 4 types
     ========================================================================== */
  function miniQuiz(hote) {
    var type = hote.getAttribute('data-type') || 'qcm';
    var ch = hote.getAttribute('data-ch') || '';
    var n = parseInt(hote.getAttribute('data-n'), 10) || 5;
    var cle = hote.getAttribute('data-cle') || '';
    var titre = hote.getAttribute('data-titre');
    var desc, rendu;
    var chap = CHAP[ch];

    if (type === 'qcm') {
      var pool = S.qcm.filter(function (q) { return q.ch === ch; });
      n = Math.min(n, pool.length);
      titre = titre || 'Mini-quiz · ' + (chap ? chap.titre : '');
      desc = n + ' questions tirées au hasard · correction immédiate';
      rendu = function (corps) { rendreSerie(corps, function () { return melanger(pool).slice(0, n); }, '🔄 Nouvelles questions', false); };
    } else if (type === 'dedie') {
      var liste = (S.miniQuiz && S.miniQuiz[cle]) || [];
      liste = liste.map(function (q) { var c = Object.assign({}, q); c.ch = c.ch || ch; return c; });
      titre = titre || 'Mini-quiz';
      desc = liste.length + ' questions · indices disponibles · correction immédiate';
      rendu = function (corps) { rendreSerie(corps, function () { return melanger(liste); }, '↺ Recommencer (ordre mélangé)', true); };
    } else if (type === 'vf') {
      var items = (S.vraiFaux || []).filter(function (v) { return !ch || v.ch === ch; });
      titre = titre || 'Vrai ou faux ?';
      desc = items.length + ' affirmations · correction immédiate';
      rendu = function (corps) { rendreVraiFaux(corps, items); };
    } else if (type === 'cartes') {
      var cartes = (S.cartes || []).filter(function (c) { return !ch || c.ch === ch; });
      titre = titre || 'Cartes question / réponse';
      desc = cartes.length + ' cartes · la réponse est cachée : clique pour la voir';
      rendu = function (corps) { rendreCartes(corps, cartes); };
    } else return;

    var idCorps = nouvelId('mq');
    var bloc = el('div', { class: 'mini-quiz', style: chap ? '--c:' + chap.couleur : null, id: hote.id || null });
    bloc.innerHTML = '<button type="button" class="mq-tete" aria-expanded="false" aria-controls="' + idCorps + '">' +
      '<span class="mq-ic" aria-hidden="true">' + (type === 'cartes' ? '🃏' : '🧠') + '</span>' +
      '<span class="mq-tt"><b>' + esc(titre) + '</b><small>' + esc(desc) + '</small></span>' +
      '<span class="mq-tog">Afficher</span></button><div class="mq-corps" id="' + idCorps + '" hidden></div>';
    hote.replaceWith(bloc);
    var tete = bloc.querySelector('.mq-tete'), corps = bloc.querySelector('.mq-corps'), construit = false;
    tete.addEventListener('click', function () {
      var ouvrir = corps.hidden;
      if (ouvrir && !construit) { rendu(corps); construit = true; }
      corps.hidden = !ouvrir;
      tete.setAttribute('aria-expanded', String(ouvrir));
      tete.querySelector('.mq-tog').textContent = ouvrir ? 'Masquer' : 'Afficher';
    });
  }

  /** Série de questions à correction immédiate (mini-quiz « qcm » et « dédié »). */
  function rendreSerie(corps, tirer, libelleRejouer, avecIndice) {
    corps.innerHTML = '';
    var liste = tirer(), items = [], faites = 0, justes = 0;
    var bilan = el('p', { class: 'bilan', role: 'status', hidden: true });
    liste.forEach(function (src, i) {
      var it = creerQuestion(src, {
        numero: i + 1, mode: 'immediat', indice: avecIndice,
        surReponse: function (x) {
          faites += 1; if (x.juste) justes += 1;
          if (faites === items.length) {
            var p = pourcent(justes, items.length);
            bilan.textContent = 'Résultat : ' + justes + ' / ' + items.length + ' (' + p + ' %) — ' + messageScore(p, SEUILS_MINI);
            bilan.hidden = false;
          }
        }
      });
      items.push(it); corps.appendChild(it.el);
    });
    corps.appendChild(bilan);
    var actions = el('div', { class: 'quiz-actions' });
    var b = el('button', { type: 'button', class: 'btn btn-petit' }, esc(libelleRejouer));
    b.addEventListener('click', function () { rendreSerie(corps, tirer, libelleRejouer, avecIndice); var q = corps.querySelector('.option'); if (q) q.focus(); });
    actions.appendChild(b);
    corps.appendChild(actions);
    composerMaths(corps);
  }

  /** Vrai/Faux : onglets par chapitre (si plusieurs), correction immédiate, total global. */
  function rendreVraiFaux(corps, items) {
    var etat = items.map(function () { return null; });
    var chs = [];
    items.forEach(function (v) { if (chs.indexOf(v.ch) < 0) chs.push(v.ch); });
    var actif = chs[0];
    corps.innerHTML = '';
    var onglets = null;
    if (chs.length > 1) {
      onglets = el('div', { class: 'onglets', role: 'tablist', 'aria-label': 'Chapitres' });
      corps.appendChild(onglets);
    }
    var total = el('p', { class: 'vf-total', 'aria-live': 'polite' });
    var panneau = el('div', { role: chs.length > 1 ? 'tabpanel' : null, id: nouvelId('vf') });
    corps.appendChild(total); corps.appendChild(panneau);
    var actions = el('div', { class: 'quiz-actions' });
    var reset = el('button', { type: 'button', class: 'btn btn-petit' }, '↺ Tout recommencer');
    reset.addEventListener('click', function () { etat = etat.map(function () { return null; }); rendrePanneau(); majTotal(); });
    actions.appendChild(reset); corps.appendChild(actions);

    function majTotal() {
      var rep = 0, ok = 0;
      etat.forEach(function (e, i) { if (e !== null) { rep += 1; if (e === items[i].vrai) ok += 1; } });
      total.textContent = 'Total : ' + ok + ' juste' + (ok > 1 ? 's' : '') + ' sur ' + rep + ' répondue' + (rep > 1 ? 's' : '') + ' · ' + items.length + ' questions';
      if (onglets) majOnglets();
    }
    function majOnglets() {
      onglets.innerHTML = '';
      chs.forEach(function (c) {
        var idx = items.map(function (v, i) { return v.ch === c ? i : -1; }).filter(function (i) { return i >= 0; });
        var rep = idx.filter(function (i) { return etat[i] !== null; }).length;
        var b = el('button', { type: 'button', class: 'onglet', role: 'tab', 'aria-selected': String(c === actif), 'aria-controls': panneau.id,
          tabindex: c === actif ? '0' : '-1', style: '--c:' + couleurCh(c) },
          esc(libelleCh(c)) + '<span class="compte">' + rep + '/' + idx.length + '</span>');
        b.addEventListener('click', function () { actif = c; rendrePanneau(); majOnglets(); onglets.querySelector('[aria-selected="true"]').focus(); });
        onglets.appendChild(b);
      });
    }
    if (onglets) navigationFleches(onglets, '.onglet');
    function rendrePanneau() {
      panneau.innerHTML = '';
      items.forEach(function (v, i) {
        if (onglets && v.ch !== actif) return;
        var d = el('div', { class: 'vf-item', style: '--c:' + couleurCh(v.ch) });
        d.innerHTML = '<p class="vf-texte">' + fmt(v.texte, v.html) + '</p><div class="vf-btns" role="group" aria-label="Ta réponse">' +
          '<button type="button" class="btn btn-petit" data-v="1">Vrai</button><button type="button" class="btn btn-petit" data-v="0">Faux</button></div>' +
          '<div class="retour" hidden></div>';
        var montrer = function () {
          var a = etat[i]; if (a === null) return;
          var ok = a === v.vrai;
          d.classList.add(ok ? 'juste' : 'faux');
          d.querySelectorAll('.vf-btns .btn').forEach(function (b) {
            var val = b.getAttribute('data-v') === '1';
            b.disabled = true;
            if (val === a) b.classList.add(ok ? 'juste' : 'fausse');
            else if (val === v.vrai) b.classList.add('verite');
          });
          var r = d.querySelector('.retour');
          r.className = 'retour ' + (ok ? 'juste' : 'faux');
          r.innerHTML = (ok ? '<strong>✅ Bien joué !</strong> ' : '<strong>❌ Raté :</strong> c\'est <strong>' + (v.vrai ? 'Vrai' : 'Faux') + '</strong>. ') + fmt(v.explication, v.html);
          r.hidden = false;
        };
        d.querySelectorAll('.vf-btns .btn').forEach(function (b) {
          b.addEventListener('click', function () { if (etat[i] !== null) return; etat[i] = b.getAttribute('data-v') === '1'; montrer(); majTotal(); });
        });
        montrer();
        panneau.appendChild(d);
      });
      composerMaths(panneau);
    }
    rendrePanneau(); majTotal();
  }

  /** Cartes question/réponse : filtre par chapitre, réponse révélée au clic. */
  function rendreCartes(corps, cartes) {
    var chs = [];
    cartes.forEach(function (c) { if (chs.indexOf(c.ch) < 0) chs.push(c.ch); });
    var filtre = 'tout';
    corps.innerHTML = '';
    var barre = null;
    if (chs.length > 1) { barre = el('div', { class: 'filtres', role: 'group', 'aria-label': 'Filtrer par chapitre' }); corps.appendChild(barre); }
    var liste = el('div'); corps.appendChild(liste);
    function majFiltres() {
      barre.innerHTML = '';
      ['tout'].concat(chs).forEach(function (c) {
        var b = el('button', { type: 'button', class: 'btn btn-petit', 'aria-pressed': String(filtre === c) }, c === 'tout' ? 'Tout' : esc(libelleCh(c)));
        b.addEventListener('click', function () { filtre = c; majFiltres(); rendre(); });
        barre.appendChild(b);
      });
    }
    function rendre() {
      liste.innerHTML = '';
      var n = 0;
      cartes.forEach(function (c) {
        if (filtre !== 'tout' && c.ch !== filtre) return;
        n += 1;
        var idR = nouvelId('rep');
        var d = el('div', { class: 'carte', style: '--c:' + couleurCh(c.ch) });
        d.innerHTML = '<div class="carte-q"><span class="q-num">' + n + '</span><div class="q-enonce">' + fmt(c.question, c.html) + '</div>' +
          '<button type="button" class="btn btn-petit" aria-expanded="false" aria-controls="' + idR + '">Voir la réponse</button></div>' +
          '<div class="carte-r" id="' + idR + '" hidden>' + fmt(c.reponse, c.html) + '</div>';
        var b = d.querySelector('button'), r = d.querySelector('.carte-r');
        b.addEventListener('click', function () {
          var ouvrir = r.hidden; r.hidden = !ouvrir;
          b.setAttribute('aria-expanded', String(ouvrir)); b.textContent = ouvrir ? 'Cacher la réponse' : 'Voir la réponse';
        });
        liste.appendChild(d);
      });
      composerMaths(liste);
    }
    if (barre) majFiltres();
    rendre();
  }

  /* ==========================================================================
     QCM PERSONNALISABLE (identique dans tous les cours)
     ========================================================================== */
  function qcm(hote) {
    var cfg = Object.assign({ min: 10, max: 50, defaut: 20, presets: [10, 20, 30, 40, 50] }, S.qcmConfig || {});
    var banque = S.qcm || [];
    var compte = {};
    banque.forEach(function (q) { compte[q.ch] = (compte[q.ch] || 0) + 1; });
    var chapitres = S.chapitres.filter(function (c) { return compte[c.id]; });
    var coches = {};
    chapitres.forEach(function (c) { coches[c.id] = c.qcmDefaut !== false; });
    var id = nouvelId('qcm');

    var racine = el('div', { class: 'qcm' });
    racine.innerHTML =
      '<div class="qcm-config">' +
      '<h4>⚙️ Configure ton QCM</h4>' +
      '<p class="qcm-info">Banque : ' + banque.length + ' questions au total. Les réponses sont mélangées à chaque tirage.</p>' +
      '<div class="qcm-ligne"><label class="lab" for="' + id + '-n">Nombre de questions</label>' +
      '<input type="range" id="' + id + '-n" min="' + cfg.min + '" max="' + cfg.max + '" step="1">' +
      '<input type="number" id="' + id + '-nn" min="' + cfg.min + '" max="' + cfg.max + '" step="1" aria-label="Nombre de questions (saisie)">' +
      '<div class="presets" role="group" aria-label="Valeurs rapides"></div></div>' +
      '<div class="qcm-ligne"><span class="lab" id="' + id + '-chl">Chapitres</span>' +
      '<button type="button" class="btn btn-petit" data-tout="1">Tout cocher</button><button type="button" class="btn btn-petit" data-tout="0">Tout décocher</button></div>' +
      '<div class="qcm-chapitres" role="group" aria-labelledby="' + id + '-chl"></div>' +
      '<div class="qcm-ligne"><label><input type="checkbox" class="qcm-immediat"> Correction immédiate <span class="qcm-info">(sinon : correction à la fin, quand tu as tout répondu)</span></label></div>' +
      '<p class="qcm-info qcm-etat" aria-live="polite"></p>' +
      '<button type="button" class="btn btn-principal qcm-lancer"></button>' +
      '</div>' +
      '<div class="qcm-resultat" tabindex="-1" hidden></div>' +
      '<div class="qcm-run" hidden></div>';
    hote.replaceWith(racine);

    var curseur = racine.querySelector('#' + id + '-n'), saisie = racine.querySelector('#' + id + '-nn');
    var zonePresets = racine.querySelector('.presets'), zoneChap = racine.querySelector('.qcm-chapitres');
    var etat = racine.querySelector('.qcm-etat'), lancer = racine.querySelector('.qcm-lancer');
    var immediat = racine.querySelector('.qcm-immediat');
    var zoneRes = racine.querySelector('.qcm-resultat'), zoneRun = racine.querySelector('.qcm-run');
    var N = cfg.defaut;

    cfg.presets.forEach(function (p) {
      var b = el('button', { type: 'button', class: 'btn btn-petit', 'data-n': p }, String(p));
      b.addEventListener('click', function () { regler(p); });
      zonePresets.appendChild(b);
    });
    chapitres.forEach(function (c) {
      var l = el('label', { class: 'qcm-chap', style: '--c:' + c.couleur });
      l.innerHTML = '<input type="checkbox" value="' + esc(c.id) + '"' + (coches[c.id] ? ' checked' : '') + '><span>' + esc(libelleCh(c.id)) + '</span><span class="nb">' + compte[c.id] + '</span>';
      l.querySelector('input').addEventListener('change', function (e) { coches[c.id] = e.target.checked; majEtat(); });
      zoneChap.appendChild(l);
    });
    racine.querySelectorAll('[data-tout]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-tout') === '1';
        zoneChap.querySelectorAll('input').forEach(function (i) { i.checked = v; coches[i.value] = v; });
        majEtat();
      });
    });
    function borner(v) { v = Math.round(Number(v)); if (!isFinite(v)) v = cfg.defaut; return Math.max(cfg.min, Math.min(cfg.max, v)); }
    function regler(v) {
      N = borner(v);
      curseur.value = N; saisie.value = N;
      zonePresets.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-n')) === N)); });
      majEtat();
    }
    curseur.addEventListener('input', function () { regler(curseur.value); });
    saisie.addEventListener('change', function () { regler(saisie.value); });
    saisie.addEventListener('input', function () { var v = Number(saisie.value); if (saisie.value !== '' && v >= cfg.min && v <= cfg.max) regler(v); });

    function choixCoches() { return chapitres.filter(function (c) { return coches[c.id]; }).map(function (c) { return c.id; }); }
    /** Nombre de questions réellement tirées : au moins 1 par chapitre coché, au plus la taille du pool. */
    function calcul() {
      var chs = choixCoches();
      var dispo = chs.reduce(function (t, c) { return t + compte[c]; }, 0);
      return { chs: chs, dispo: dispo, n: Math.min(Math.max(N, chs.length), dispo) };
    }
    function majEtat() {
      var c = calcul();
      lancer.disabled = c.chs.length === 0;
      lancer.textContent = '🎲 Lancer un QCM de ' + c.n + ' question' + (c.n > 1 ? 's' : '');
      etat.classList.toggle('alerte', c.chs.length === 0 || c.dispo < N || c.chs.length > N);
      if (!c.chs.length) { etat.textContent = 'Coche au moins un chapitre.'; lancer.textContent = '🎲 Lancer le QCM'; }
      else if (c.dispo < N) etat.textContent = 'Seulement ' + c.dispo + ' questions disponibles dans ces chapitres : le QCM en contiendra ' + c.dispo + '.';
      else if (c.chs.length > N) etat.textContent = 'Tu as coché ' + c.chs.length + ' chapitres : le QCM contiendra ' + c.n + ' questions (au moins 1 par chapitre).';
      else etat.textContent = c.dispo + ' questions disponibles.';
    }
    regler(cfg.defaut);

    /* --- tirage et passage --- */
    var items = [], averti = false, corrige = false, mode = 'differe';
    function tirer() {
      var c = calcul();
      var pool = melanger(banque.filter(function (q) { return c.chs.indexOf(q.ch) >= 0; }));
      var pris = [];
      c.chs.forEach(function (ch) { for (var i = 0; i < pool.length; i++) if (pool[i].ch === ch) { pris.push(pool[i]); break; } });
      var reste = pool.filter(function (q) { return pris.indexOf(q) < 0; });
      return melanger(pris.concat(reste.slice(0, Math.max(0, c.n - pris.length))));
    }
    function demarrer(liste) {
      mode = immediat.checked ? 'immediat' : 'differe';
      items = []; averti = false; corrige = false;
      zoneRes.hidden = true; zoneRes.innerHTML = '';
      zoneRun.innerHTML = ''; zoneRun.hidden = false;
      var msg = el('div', { class: 'qcm-message', role: 'alert', hidden: true });
      liste.forEach(function (src, i) {
        var it = creerQuestion(src, { numero: i + 1, mode: mode, puce: true, surReponse: majBarre });
        items.push(it); zoneRun.appendChild(it.el);
      });
      zoneRun.appendChild(msg);
      var fin = el('div', { class: 'quiz-actions' });
      var bFin = el('button', { type: 'button', class: 'btn btn-principal' }, mode === 'immediat' ? '📊 Voir le résultat' : '✅ Terminer et voir la correction');
      bFin.addEventListener('click', terminer);
      fin.appendChild(bFin); zoneRun.appendChild(fin);
      var barre = el('div', { class: 'qcm-barre' });
      barre.innerHTML = '<span class="txt" aria-live="polite"></span><span class="piste" aria-hidden="true"><span class="rempli"></span></span>';
      var bCorr = el('button', { type: 'button', class: 'btn btn-petit' }, mode === 'immediat' ? 'Résultat' : 'Corriger');
      bCorr.addEventListener('click', terminer);
      barre.appendChild(bCorr); zoneRun.appendChild(barre);
      majBarre();
      composerMaths(zoneRun);
      defiler(zoneRun);
      var premier = zoneRun.querySelector('.option'); if (premier) premier.focus({ preventScroll: true });
    }
    function majBarre() {
      var rep = items.filter(function (x) { return x.choix >= 0; }).length;
      var justes = items.filter(function (x) { return x.juste; }).length;
      var barre = zoneRun.querySelector('.qcm-barre');
      if (!barre) return;
      barre.querySelector('.txt').innerHTML = corrige
        ? '<b>Score : ' + justes + ' / ' + items.length + '</b>'
        : '<b>' + rep + ' / ' + items.length + '</b> répondues' + (mode === 'immediat' ? ' · ' + justes + ' juste' + (justes > 1 ? 's' : '') : '');
      barre.querySelector('.rempli').style.width = pourcent(corrige ? justes : rep, items.length) + '%';
    }
    function terminer() {
      if (corrige) { defiler(zoneRes); return; }
      var manquantes = items.filter(function (x) { return x.choix < 0; });
      var msg = zoneRun.querySelector('.qcm-message');
      if (manquantes.length && !averti) {
        averti = true;
        manquantes.forEach(function (x) { x.el.classList.add('manquante'); });
        msg.textContent = 'Il te reste ' + manquantes.length + ' question' + (manquantes.length > 1 ? 's' : '') + ' sans réponse (encadrée' + (manquantes.length > 1 ? 's' : '') +
          ' en orange). Clique encore sur « Corriger » pour corriger quand même : ' + (manquantes.length > 1 ? 'elles compteront comme fausses.' : 'elle comptera comme fausse.');
        msg.hidden = false;
        defiler(manquantes[0].el, 'center');
        return;
      }
      msg.hidden = true;
      corrige = true;
      items.forEach(corriger);
      majBarre();
      zoneRun.querySelectorAll('.quiz-actions').forEach(function (a) { a.remove(); });
      var bBarre = zoneRun.querySelector('.qcm-barre .btn');
      if (bBarre) bBarre.textContent = 'Voir le bilan';
      afficherResultat();
    }
    function afficherResultat() {
      var justes = items.filter(function (x) { return x.juste; }).length, p = pourcent(justes, items.length);
      var erreurs = items.length - justes;
      var parCh = {};
      items.forEach(function (x) { var c = x.src.ch; parCh[c] = parCh[c] || [0, 0]; parCh[c][1] += 1; if (x.juste) parCh[c][0] += 1; });
      var lignes = S.chapitres.filter(function (c) { return parCh[c.id]; }).map(function (c) {
        var v = parCh[c.id], pc = pourcent(v[0], v[1]), niveau = pc >= 80 ? 'bon' : pc >= 50 ? 'moyen' : 'faible';
        return '<tr><td><span class="puce-ch" style="--c:' + c.couleur + '">' + esc(libelleCh(c.id)) + '</span></td><td>' + v[0] + ' / ' + v[1] + '</td>' +
          '<td><span class="mini-barre" role="img" aria-label="' + pc + ' %"><i class="' + niveau + '" style="width:' + pc + '%"></i></span></td>' +
          '<td><a href="#' + esc(c.id) + '">revoir le chapitre</a></td></tr>';
      }).join('');
      zoneRes.innerHTML = '<h4>Résultat</h4><p class="score-grand">' + justes + ' / ' + items.length + '<small>(' + p + ' %)</small></p>' +
        '<p><strong>' + esc(messageScore(p)) + '</strong></p>' +
        '<div class="tableau par-chapitre"><table><tr><th>Chapitre</th><th>Bonnes réponses</th><th></th><th></th></tr>' + lignes + '</table></div>' +
        '<div class="filtres" role="group" aria-label="Afficher les questions">' +
        '<button type="button" class="btn btn-petit" data-f="toutes" aria-pressed="true">Toutes</button>' +
        '<button type="button" class="btn btn-petit" data-f="erreurs" aria-pressed="false">❌ Mes erreurs (' + erreurs + ')</button>' +
        '<button type="button" class="btn btn-petit" data-f="reussies" aria-pressed="false">✅ Réussies (' + justes + ')</button></div>' +
        '<div class="quiz-actions">' +
        (erreurs ? '<button type="button" class="btn btn-principal" data-a="erreurs">🔁 Refaire mes ' + erreurs + ' erreur' + (erreurs > 1 ? 's' : '') + '</button>' : '') +
        '<button type="button" class="btn' + (erreurs ? '' : ' btn-principal') + '" data-a="nouveau">🎲 Nouveau QCM (mêmes réglages)</button>' +
        '<button type="button" class="btn" data-a="reglages">⚙️ Modifier les réglages</button></div>';
      zoneRes.hidden = false;
      zoneRes.querySelectorAll('[data-f]').forEach(function (b) {
        b.addEventListener('click', function () {
          var f = b.getAttribute('data-f');
          zoneRes.querySelectorAll('[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          items.forEach(function (x) { x.el.hidden = (f === 'erreurs' && x.juste) || (f === 'reussies' && !x.juste); });
        });
      });
      var a = function (nom, fn) { var b = zoneRes.querySelector('[data-a="' + nom + '"]'); if (b) b.addEventListener('click', fn); };
      a('erreurs', function () { demarrer(melanger(items.filter(function (x) { return !x.juste; }).map(function (x) { return x.src; }))); });
      a('nouveau', function () { demarrer(tirer()); });
      a('reglages', function () { defiler(racine.querySelector('.qcm-config')); curseur.focus({ preventScroll: true }); });
      defiler(zoneRes);
      zoneRes.focus({ preventScroll: true });
    }
    lancer.addEventListener('click', function () { if (calcul().chs.length) demarrer(tirer()); });
  }

  /* ==========================================================================
     EXERCICES (pages du syllabus en images, chargées seulement au clic)
     ========================================================================== */
  function exercices(hote) {
    var m = /^(\d+)-(\d+)$/.exec(hote.getAttribute('data-pages') || '');
    if (!m) return;
    var a = +m[1], b = +m[2], idP = nouvelId('ex');
    var bloc = el('div', { class: 'exercices' });
    bloc.innerHTML = '<div class="exercices-tete"><span>📝 Exercices du syllabus — pages ' + a + ' à ' + b + '</span>' +
      '<button type="button" class="btn btn-petit" aria-expanded="false" aria-controls="' + idP + '">👁️ Afficher les exercices</button></div>' +
      '<div class="exercices-pages" id="' + idP + '" hidden></div>';
    hote.replaceWith(bloc);
    var btn = bloc.querySelector('button'), pages = bloc.querySelector('.exercices-pages');
    btn.addEventListener('click', function () {
      if (!pages.childElementCount) {
        for (var p = a; p <= b; p++) {
          var num = String(p).padStart(2, '0');
          pages.appendChild(el('img', { src: 'exercices/p-' + num + '.jpg', alt: 'Syllabus d\'exercices, page ' + p, loading: 'lazy', decoding: 'async', width: '820', height: '1160' }));
        }
      }
      var ouvrir = pages.hidden; pages.hidden = !ouvrir;
      btn.setAttribute('aria-expanded', String(ouvrir));
      btn.textContent = ouvrir ? '🙈 Cacher les exercices' : '👁️ Afficher les exercices';
    });
  }

  /* ==========================================================================
     RÉVISION DE FORMULES (<div data-revision-formules> contenant des .fcard > .feq)
     « Cacher les formules » les floute ; un clic (ou Entrée / Espace) en révèle une.
     ========================================================================== */
  function revisionFormules(conteneur) {
    var cartes = conteneur.querySelectorAll('.fcard');
    if (!cartes.length) return;
    var barre = el('div', { class: 'revision-barre' });
    barre.innerHTML = '<button type="button" class="btn btn-principal" aria-pressed="false">Cacher les formules</button>' +
      '<button type="button" class="btn">Tout révéler</button><span class="revision-compte" aria-live="polite"></span>';
    conteneur.parentNode.insertBefore(barre, conteneur);
    var bCacher = barre.children[0], bTout = barre.children[1], compteur = barre.children[2];
    function compter() {
      compteur.textContent = conteneur.classList.contains('recall')
        ? conteneur.querySelectorAll('.fcard.shown').length + ' / ' + cartes.length + ' révélées'
        : cartes.length + ' formules';
    }
    bCacher.addEventListener('click', function () {
      var cacher = !conteneur.classList.contains('recall');
      conteneur.classList.toggle('recall', cacher);
      cartes.forEach(function (c) { c.classList.remove('shown'); });
      bCacher.textContent = cacher ? 'Afficher les formules' : 'Cacher les formules';
      bCacher.setAttribute('aria-pressed', String(cacher));
      compter();
    });
    bTout.addEventListener('click', function () { cartes.forEach(function (c) { c.classList.add('shown'); }); compter(); });
    cartes.forEach(function (c) {
      var eq = c.querySelector('.feq');
      if (!eq) return;
      var nom = c.querySelector('.fname');
      eq.setAttribute('tabindex', '0');
      eq.setAttribute('role', 'button');
      eq.setAttribute('aria-label', 'Formule « ' + (nom ? nom.textContent : '') + ' » : clique pour la révéler ou la cacher');
      var basculer = function () { if (conteneur.classList.contains('recall')) { c.classList.toggle('shown'); compter(); } };
      eq.addEventListener('click', basculer);
      eq.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basculer(); } });
    });
    compter();
  }

  /* ==========================================================================
     PAGE DE SYNTHÈSE : en-tête, sommaire « Tu es ici », scrollspy
     ========================================================================== */
  function construireSynthese() {
    S = window.SYNTHESE;
    if (!S) { console.error('SYNTHESE manquante : data.js n\'est pas chargé.'); return; }
    S.qcm = S.qcm || [];
    S.chapitres.forEach(function (c) { CHAP[c.id] = c; });
    document.body.style.setProperty('--accent', S.accent);
    stockage.ecrire(CLE_DERNIERE, S.id);
    if (S.math) chargerMathJax();

    var main = document.querySelector('main');
    main.id = main.id || 'contenu';
    main.classList.add('contenu');

    // en-tête collant
    var barre = el('header', { class: 'barre' });
    barre.innerHTML =
      '<a class="barre-retour" href="' + RACINE + 'index.html" aria-label="Toutes les synthèses (accueil)">← <span class="long">Toutes les synthèses</span></a>' +
      '<button type="button" class="btn btn-petit btn-sommaire" aria-expanded="false" aria-controls="toc">☰ <span class="ici">Sommaire</span></button>' +
      '<p class="barre-cours"><span class="code-cours">' + esc(S.code) + '</span><span class="titre">' + esc(S.titre) + '</span></p>' +
      '<div class="barre-actions"><button type="button" class="btn btn-petit btn-icone" data-action="theme"></button>' +
      '<button type="button" class="btn btn-petit btn-impression" data-action="imprimer" aria-label="Imprimer ou enregistrer en PDF">🖨 <span class="long">Imprimer / PDF</span></button></div>';
    var evitement = el('a', { class: 'lien-evitement', href: '#' + main.id }, 'Aller au contenu');
    var mise = el('div', { class: 'mise-en-page' });
    var toc = el('nav', { class: 'toc', id: 'toc', 'aria-label': 'Sommaire' });
    var voile = el('div', { class: 'voile-toc', hidden: true });
    main.parentNode.insertBefore(evitement, main);
    main.parentNode.insertBefore(barre, main);
    main.parentNode.insertBefore(mise, main);
    mise.appendChild(toc); mise.appendChild(main);
    document.body.appendChild(voile);

    // chapitres : couleur, en-tête décoré, sous-sujets
    var parties = [];
    Array.prototype.forEach.call(main.querySelectorAll(':scope > section.chapitre'), function (sec) {
      var c = CHAP[sec.id];
      if (!c) { console.warn('Chapitre sans entrée dans data.js : #' + sec.id); return; }
      sec.style.setProperty('--c', c.couleur);
      var h2 = sec.querySelector(':scope > h2');
      if (h2 && !sec.querySelector(':scope > .chapitre-tete')) {
        var meta = sec.querySelector(':scope > .chapitre-meta');
        var tete = el('header', { class: 'chapitre-tete' });
        var num = c.num || '';
        tete.appendChild(el('span', { class: 'chapitre-num' + (num.length > 2 ? ' long' : ''), 'aria-hidden': 'true' }, esc(num)));
        var sousTitre = sec.querySelector(':scope > .chapitre-sous-titre');
        var bloc = el('div');
        if (meta) bloc.appendChild(meta);
        h2.parentNode.insertBefore(tete, h2);
        bloc.appendChild(h2);
        if (sousTitre) bloc.appendChild(sousTitre);
        tete.appendChild(bloc);
      }
      var subs = Array.prototype.map.call(sec.querySelectorAll('h3[id], h4[id]'), function (h) {
        var sn = h.querySelector('.sn');
        var texte = h.getAttribute('data-court') || Array.prototype.filter.call(h.childNodes, function (n) { return !(n.classList && n.classList.contains('sn')); })
          .map(function (n) { return n.textContent; }).join('').trim();
        return { el: h, niveau: h.tagName === 'H4' ? 4 : 3, sn: sn ? sn.textContent.trim() : '', texte: texte };
      });
      parties.push({ el: sec, c: c, subs: subs });
    });

    // sommaire
    var html = '<p class="toc-titre">Sommaire</p><div class="here" aria-live="polite"><span class="here-lab">Tu es ici</span>' +
      '<span class="here-ch"></span><span class="here-sub"></span></div><ol>';
    var groupe = null;
    parties.forEach(function (p) {
      // libellé de groupe (ex. « Partie A · Sciences de la Terre ») quand chapitres[].partie change
      if (p.c.partie && p.c.partie !== groupe) html += '<li class="toc-groupe">' + esc(p.c.partie) + '</li>';
      groupe = p.c.partie || groupe;
      html += '<li class="toc-partie" style="--c:' + p.c.couleur + '"><a href="#' + p.el.id + '"><span class="toc-n" aria-hidden="true">' + esc(p.c.num || '•') + '</span><span>' + esc(p.c.titre) + '</span></a>';
      if (p.subs.length) {
        html += '<ul>' + p.subs.map(function (s) {
          return '<li class="niv' + s.niveau + '"><a href="#' + s.el.id + '">' + (s.sn ? esc(s.sn) + ' ' : '') + esc(s.texte) + '</a></li>';
        }).join('') + '</ul>';
      }
      html += '</li>';
    });
    toc.innerHTML = html + '</ol>';
    parties.forEach(function (p, i) {
      var li = toc.querySelectorAll('.toc-partie')[i];
      p.li = li; p.a = li.querySelector(':scope > a');
      var liens = li.querySelectorAll('ul a');
      p.subs.forEach(function (s, j) { s.a = liens[j]; });
    });

    // sommaire imprimable (masqué à l'écran)
    var impr = el('nav', { class: 'sommaire-impression', 'aria-hidden': 'true' });
    impr.innerHTML = '<h2>Sommaire</h2><ol>' + parties.filter(function (p) { return !p.el.classList.contains('quiz'); }).map(function (p) {
      return '<li><strong>' + esc((p.c.num ? p.c.num + ' · ' : '') + p.c.titre) + '</strong>' +
        (p.subs.length ? '<br><span class="subs">' + p.subs.filter(function (s) { return s.niveau === 3; }).map(function (s) { return esc((s.sn ? s.sn + ' ' : '') + s.texte); }).join(' · ') + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
    var intro = main.querySelector(':scope > .intro');
    if (intro) intro.after(impr); else main.prepend(impr);

    // tiroir du sommaire (petits écrans)
    var btnSom = barre.querySelector('.btn-sommaire');
    function ouvrirToc(ouvrir) {
      toc.classList.toggle('ouvert', ouvrir);
      voile.hidden = !ouvrir;
      btnSom.setAttribute('aria-expanded', String(ouvrir));
      if (ouvrir) { var a = toc.querySelector('.actif a, .toc-partie.active > a, a'); if (a) a.focus({ preventScroll: true }); }
    }
    btnSom.addEventListener('click', function () { ouvrirToc(!toc.classList.contains('ouvert')); });
    voile.addEventListener('click', function () { ouvrirToc(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && toc.classList.contains('ouvert')) { ouvrirToc(false); btnSom.focus(); } });
    toc.addEventListener('click', function (e) { if (e.target.closest('a') && petitEcran.matches) ouvrirToc(false); });
    petitEcran.addEventListener('change', function () { ouvrirToc(false); });

    // « Tu es ici » + scrollspy
    var here = toc.querySelector('.here'), hereCh = here.querySelector('.here-ch'), hereSub = here.querySelector('.here-sub');
    var ici = barre.querySelector('.ici'), derniereCle = '';
    function espion() {
      var seuil = 140, ci = -1;
      parties.forEach(function (p, i) { if (p.el.getBoundingClientRect().top <= seuil) ci = i; });
      var si = -1;
      if (ci >= 0) parties[ci].subs.forEach(function (s, j) { if (s.el.getBoundingClientRect().top <= seuil) si = j; });
      var cle = ci + ':' + si;
      if (cle === derniereCle) return;
      derniereCle = cle;
      parties.forEach(function (p, i) {
        p.li.classList.toggle('active', i === ci || (ci < 0 && i === 0));
        p.li.classList.toggle('lue', i < ci);
        p.subs.forEach(function (s, j) {
          var actif = i === ci && j === si;
          s.a.parentNode.classList.toggle('actif', actif);
          s.a.parentNode.classList.toggle('lu', i < ci || (i === ci && j < si));
          if (actif) s.a.setAttribute('aria-current', 'location'); else s.a.removeAttribute('aria-current');
        });
        if (i === ci && si < 0) p.a.setAttribute('aria-current', 'location'); else p.a.removeAttribute('aria-current');
      });
      if (ci < 0) {
        here.style.setProperty('--c', S.accent);
        hereCh.textContent = 'Introduction'; hereSub.textContent = ''; ici.textContent = 'Sommaire';
        return;
      }
      var p = parties[ci], s = si >= 0 ? p.subs[si] : null;
      here.style.setProperty('--c', p.c.couleur);
      hereCh.textContent = (p.c.num && p.c.num !== '?' ? p.c.num + ' · ' : '') + p.c.titre;
      hereSub.textContent = s ? '↳ ' + (s.sn ? s.sn + ' ' : '') + s.texte : '';
      ici.textContent = s ? (s.sn ? s.sn + ' ' : '') + s.texte : p.c.titre;
      // garder l'entrée active visible dans le sommaire (grand écran)
      if (!petitEcran.matches) {
        var cible = s ? s.a : p.a, rc = cible.getBoundingClientRect(), rt = toc.getBoundingClientRect();
        if (rc.top < rt.top + 110 || rc.bottom > rt.bottom - 24) toc.scrollTo({ top: toc.scrollTop + (rc.top - rt.top) - rt.height / 2, behavior: mouvementReduit.matches ? 'auto' : 'smooth' });
      }
    }
    var enAttente = false;
    window.addEventListener('scroll', function () { if (!enAttente) { enAttente = true; requestAnimationFrame(function () { enAttente = false; espion(); }); } }, { passive: true });
    window.addEventListener('resize', function () { derniereCle = ''; espion(); });
    espion();

    // composants
    barre.querySelector('[data-action="imprimer"]').addEventListener('click', function () { window.print(); });
    main.querySelectorAll('[data-mini-quiz]').forEach(miniQuiz);
    main.querySelectorAll('[data-qcm]').forEach(qcm);
    main.querySelectorAll('[data-exercices]').forEach(exercices);
    main.querySelectorAll('[data-revision-formules]').forEach(revisionFormules);
    if (window.colorerPython) window.colorerPython(main);
    if (typeof window.initialiserLabo === 'function') window.initialiserLabo();

    // la page a été réorganisée : si l'adresse contient une ancre (#c3-flot), on y retourne
    if (location.hash.length > 1) {
      var cible = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (cible) cible.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    espion();
  }

  /* ==========================================================================
     ACCUEIL : cartes des synthèses, filtre, « dernière synthèse ouverte »
     ========================================================================== */
  function normaliser(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function dateFr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }

  function construireAccueil() {
    var cat = window.CATALOGUE || [];
    var grille = document.querySelector('.grille-cours');
    if (!grille) return;
    grille.innerHTML = cat.map(function (c) {
      var stats = '<span><b>' + c.chapitres + '</b> ' + (c.libelleChapitres || 'chapitres') + '</span><span><b>' + c.qcm + '</b> QCM</span>' +
        (c.autres || []).map(function (a) { return '<span><b>' + a.n + '</b> ' + esc(a.libelle) + '</span>'; }).join('');
      return '<li data-recherche="' + esc(normaliser(c.code + ' ' + c.titre + ' ' + (c.motsCles || ''))) + '">' +
        '<a class="carte-cours" href="' + esc(c.chemin) + '" style="--accent:' + esc(c.accent) + '">' +
        '<span class="code-cours">' + esc(c.code) + '</span><span class="titre">' + esc(c.titre) + '</span>' +
        '<span class="stats">' + stats + '</span>' + (c.maj ? '<span class="maj">Mis à jour le ' + dateFr(c.maj) + '</span>' : '') + '</a></li>';
    }).join('');

    var champ = document.querySelector('.recherche input'), vide = document.querySelector('.aucun-resultat');
    if (champ) champ.addEventListener('input', function () {
      var q = normaliser(champ.value), n = 0;
      grille.querySelectorAll('li').forEach(function (li) { var ok = !q || li.getAttribute('data-recherche').indexOf(q) >= 0; li.hidden = !ok; if (ok) n += 1; });
      if (vide) vide.hidden = n > 0;
    });

    var der = stockage.lire(CLE_DERNIERE), bloc = document.querySelector('.reprendre');
    var c = cat.filter(function (x) { return x.id === der; })[0];
    if (bloc && c) {
      bloc.innerHTML = '<p class="reprendre-lab">Reprendre là où tu t\'es arrêté</p><a href="' + esc(c.chemin) + '" style="--accent:' + esc(c.accent) + '">' +
        '<span class="code-cours">' + esc(c.code) + '</span><span class="titre">' + esc(c.titre) + '</span><span class="aller">Ouvrir →</span></a>';
      bloc.hidden = false;
    }
  }

  /* ---------- Démarrage ---------- */
  function demarrer() {
    var page = document.body.getAttribute('data-page');
    if (page === 'synthese') construireSynthese();
    else if (page === 'accueil') construireAccueil();
    document.querySelectorAll('[data-action="theme"]').forEach(function (b) { b.addEventListener('click', basculerTheme); });
    majBoutonsTheme();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();

  // petite API pour les scripts propres à un cours (ex. phys-f105/labo.js)
  window.Synthese = { esc: esc, fmt: fmt, melanger: melanger, composerMaths: composerMaths };
})();
