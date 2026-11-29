// Prototype de design uniquement (pas le moteur final).
// Charge la feuille de la direction choisie (?d=a|b) et gère le mode clair/sombre (?t=dark).
(function () {
  var q = new URLSearchParams(location.search);
  var d = q.get('d') === 'b' ? 'b' : 'a';
  var t = q.get('t');
  document.write('<link rel="stylesheet" href="direction-' + d + '.css">');
  if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
  document.documentElement.setAttribute('data-direction', d);
  document.addEventListener('DOMContentLoaded', function () {
    // garder ?d= dans les liens internes du prototype
    document.querySelectorAll('a[href$=".html"]').forEach(function (a) { a.href = a.getAttribute('href') + '?d=' + d + (t ? '&t=' + t : ''); });
    document.querySelectorAll('.proto-switch a[href^="?d="]').forEach(function (a) { if (t) a.href += '&t=' + t; });
    var b = document.querySelector('[data-theme-toggle]');
    if (b) b.addEventListener('click', function () {
      var root = document.documentElement;
      var dark = root.getAttribute('data-theme') === 'dark' ||
        (!root.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
      root.setAttribute('data-theme', dark ? 'light' : 'dark');
    });
    document.querySelectorAll('[aria-expanded]').forEach(function (h) {
      h.addEventListener('click', function () {
        var o = h.getAttribute('aria-expanded') !== 'true';
        h.setAttribute('aria-expanded', String(o));
        var p = document.getElementById(h.getAttribute('aria-controls'));
        if (p) p.hidden = !o;
      });
    });
  });
})();
