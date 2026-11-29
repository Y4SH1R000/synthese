/* Coloration syntaxique Python, reprise d'INFO-F101 (tokeniseur maison, sans bibliothèque).
   Chargé uniquement par les synthèses qui contiennent du Python (data.js : python: true).
   Colore chaque <pre class="py"> à partir de son texte brut ; engine.js appelle window.colorerPython(). */
(function () {
  'use strict';
  var MOTS_CLES = new Set('False None True and as assert break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
  var INTEGREES = new Set('print input int float str bool list tuple set dict len range type abs max min sum sorted open isinstance any all round enumerate zip self super'.split(' '));
  var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

  /** Renvoie le HTML coloré d'un code source Python. */
  function colorer(src) {
    // groupes : 1 commentaire · 2 chaîne triple · 3 chaîne (préfixes f/r/b) · 4 nombre · 5 identifiant
    var rx = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?''')|([fFrRbB]?"(?:\\.|[^"\\\n])*"|[fFrRbB]?'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
    var out = '', dernier = 0, m, motPrecedent = '';
    while ((m = rx.exec(src))) {
      out += esc(src.slice(dernier, m.index));
      var t = m[0], cls = '';
      if (m[1] || m[2]) cls = 'tk-c';
      else if (m[3]) cls = 'tk-s';
      else if (m[4]) cls = 'tk-n';
      else if (m[5]) {
        if (MOTS_CLES.has(t)) cls = 'tk-k';
        else if (motPrecedent === 'def' || motPrecedent === 'class') cls = 'tk-f';
        else if (INTEGREES.has(t)) cls = 'tk-b';
        else if (/^__\w+__$/.test(t)) cls = 'tk-f';
        motPrecedent = t;
      }
      out += cls ? '<span class="' + cls + '">' + esc(t) + '</span>' : esc(t);
      dernier = rx.lastIndex;
    }
    return out + esc(src.slice(dernier));
  }

  window.colorerPython = function (racine) {
    (racine || document).querySelectorAll('pre.py:not([data-colore])').forEach(function (pre) {
      pre.innerHTML = '<code>' + colorer(pre.textContent) + '</code>';
      pre.setAttribute('data-colore', '');
    });
  };
  window.colorerPython.html = colorer;
})();
