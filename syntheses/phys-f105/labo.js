/* Mini-labo de PHYS-F-105 : 8 calculateurs (6 repris tels quels de la page d'origine, 2 ajoutés : Doppler et loi de Hubble).
   Chargé par syntheses/phys-f105/index.html ; engine.js appelle window.initialiserLabo() une fois la page construite.
   Chaque calcul est refait à chaque saisie. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function fmt(x, d) { return Number(x).toLocaleString('fr-BE', { maximumFractionDigits: d }); }

  // Hauteur maximale : h = 90 − |λ| + δ (signe de δ selon l'hémisphère)
  function calcH() {
    var lat = parseFloat($('h-lat').value), dec = parseFloat($('h-dec').value);
    if (isNaN(lat) || isNaN(dec)) { $('h-out').textContent = 'Entre une latitude et une déclinaison.'; return; }
    var h = 90 - Math.abs(lat) + (lat >= 0 ? dec : -dec), note = '';
    if (h > 90) { h = 180 - h; note = " (l'astre culmine de l'autre côté du zénith)"; }
    if (h < 0) { $('h-out').textContent = 'h = ' + fmt(h, 1) + '° : l\'astre ne se lève jamais ici.'; return; }
    $('h-out').textContent = 'h max = 90 − ' + fmt(Math.abs(lat), 1) + ' + (' + fmt(lat >= 0 ? dec : -dec, 1) + ') = ' + fmt(h, 1) + '°' + note;
  }
  // 3e loi de Kepler : a = (M × P²)^(1/3)
  function calcK() {
    var P = parseFloat($('k-p').value), M = parseFloat($('k-m').value);
    if (!(P > 0 && M > 0)) { $('k-out').textContent = 'P et M doivent être positifs.'; return; }
    $('k-out').textContent = 'a = (M × P²)^(1/3) = ' + fmt(Math.cbrt(M * P * P), 3) + ' ua';
  }
  // Durée de vie : t = 10¹⁰ × M / L (valeurs du tableau du cours, pas de relation masse-luminosité)
  function calcL() {
    var M = parseFloat($('l-m').value), L = parseFloat($('l-l').value);
    if (!(M > 0 && L > 0)) { $('l-out').textContent = 'M et L doivent être positifs.'; return; }
    var t = 1e10 * M / L;
    var txt = t >= 1e9 ? fmt(t / 1e9, 2) + " milliards d'années" : fmt(t / 1e6, 1) + " millions d'années";
    $('l-out').textContent = 't = 10¹⁰ × ' + fmt(M, 2) + ' / ' + fmt(L, 2) + ' ≈ ' + txt;
  }
  // Parallaxe : d = 1/ϖ (pc), × 3,26 (al)
  function calcP() {
    var p = parseFloat($('p-p').value);
    if (!(p > 0)) { $('p-out').textContent = 'La parallaxe doit être positive.'; return; }
    var d = 1 / p;
    $('p-out').textContent = 'd = 1 / ' + fmt(p, 4) + ' = ' + fmt(d, 3) + ' pc = ' + fmt(d * 3.26, 2) + ' al';
  }
  // Période synodique → orbitale : 1/Po = 1/365,25 ± 1/Ps
  function calcS() {
    var Ps = parseFloat($('s-p').value), E = 365.25, inf = $('s-type').value === 'inf';
    if (!(Ps > 0)) { $('s-out').textContent = 'La période doit être positive.'; return; }
    var inv = inf ? (1 / E + 1 / Ps) : (1 / E - 1 / Ps);
    if (inv <= 0) { $('s-out').textContent = 'Pour une planète supérieure, la période synodique doit dépasser 365,25 j.'; return; }
    var Po = 1 / inv;
    $('s-out').textContent = 'P orbitale = ' + fmt(Po, 1) + ' j = ' + fmt(Po / E, 2) + ' ans';
  }
  // Magnitudes : rapport d'éclat 10^(0,4·|Δm|)
  function calcM() {
    var a = parseFloat($('m-a').value), b = parseFloat($('m-b').value);
    if (isNaN(a) || isNaN(b)) { $('m-out').textContent = 'Entre deux magnitudes.'; return; }
    if (a === b) { $('m-out').textContent = 'Même éclat apparent.'; return; }
    var r = Math.pow(10, 0.4 * Math.abs(b - a)), br = a < b ? 'A' : 'B';
    $('m-out').textContent = br + ' est ' + fmt(r, r < 10 ? 2 : 0) + ' fois plus brillante (Δm = ' + fmt(Math.abs(b - a), 2) + ')';
  }

  // Effet Doppler : v = (λo − λs) / λs × c (c = 300 000 km/s comme dans le cours)
  function calcD() {
    var ls = parseFloat($('d-ls').value), lo = parseFloat($('d-lo').value);
    if (!(ls > 0 && lo > 0)) { $('d-out').textContent = 'Les deux longueurs d\'onde doivent être positives.'; return; }
    var v = (lo - ls) / ls * 300000;
    var sens = v > 0 ? "l'astre s'éloigne (décalage vers le rouge)" : (v < 0 ? "l'astre s'approche (décalage vers le bleu)" : 'pas de mouvement radial');
    $('d-out').textContent = 'v = (' + fmt(lo, 3) + ' − ' + fmt(ls, 3) + ') / ' + fmt(ls, 3) + ' × 300 000 = ' + fmt(v, Math.abs(v) < 10 ? 3 : 1) + ' km/s : ' + sens;
  }
  // Loi de Hubble : v = H0 × d ; z ≈ v/c ; âge ≈ 1/H0 (1 Mpc = 3,086 × 10¹⁹ km, 1 an = 3,156 × 10⁷ s)
  function calcU() {
    var d = parseFloat($('u-d').value), H = parseFloat($('u-h').value);
    if (!(d >= 0 && H > 0)) { $('u-out').textContent = 'La distance doit être positive et H₀ strictement positive.'; return; }
    var v = H * d, age = 3.086e19 / H / 3.156e7 / 1e9;
    $('u-out').textContent = 'v = ' + fmt(H, 1) + ' × ' + fmt(d, 1) + ' = ' + fmt(v, 0) + ' km/s · z ≈ v/c ≈ ' + fmt(v / 300000, 4) + ' · âge ≈ 1/H₀ ≈ ' + fmt(age, 1) + " milliards d'années";
  }

  window.initialiserLabo = function () {
    if (!$('h-lat')) return;
    $('h-preset').addEventListener('change', function () { if (this.value !== 'custom') $('h-dec').value = this.value; calcH(); });
    ['h-lat', 'h-dec'].forEach(function (i) { $(i).addEventListener('input', calcH); });
    ['k-p', 'k-m'].forEach(function (i) { $(i).addEventListener('input', calcK); });
    $('l-preset').addEventListener('change', function () { var v = this.value.split(','); $('l-m').value = v[0]; $('l-l').value = v[1]; calcL(); });
    ['l-m', 'l-l'].forEach(function (i) { $(i).addEventListener('input', calcL); });
    $('p-p').addEventListener('input', calcP);
    $('s-type').addEventListener('change', function () { $('s-p').value = this.value === 'inf' ? '583.9' : '398.8'; calcS(); });
    $('s-p').addEventListener('input', calcS);
    ['m-a', 'm-b'].forEach(function (i) { $(i).addEventListener('input', calcM); });
    ['d-ls', 'd-lo'].forEach(function (i) { $(i).addEventListener('input', calcD); });
    ['u-d', 'u-h'].forEach(function (i) { $(i).addEventListener('input', calcU); });
    calcH(); calcK(); calcL(); calcP(); calcS(); calcM(); calcD(); calcU();
  };
})();
