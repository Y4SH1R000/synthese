// Migration unique de MATH-F-114 : sources/math-f114.html → syntheses/math-f114/{index.html,data.js}
// + tools/reference/math-f114.json. Usage : node tools/migration/math-f114.mjs [--force]
//
// Ids : ch1…ch3 → c1…c3 ; s11 → c1-1, s31a → c3-1a, schema → c2-schema. Les questions (QCM et mini-quiz
// dédiés) contiennent du HTML (.binom, .frac) : elles sont marquées html: true.
// Maths : rendu Unicode + .binom/.frac conservé (passer à MathJax n'est ni trivial ni sans perte ici).
import {
  lireSource, extraireLitteral, evaluer, texte, convertirCouleurs, renommerIds,
  ecrireData, ecrireIndex, ecrireReference, compterPar, couleursNonConverties,
} from '../lib/migration.mjs';

const ID = 'math-f114';
const forcer = process.argv.includes('--force');
const src = lireSource(ID);

/** Aₙᵏ, Σₖ₌₀ⁿ… : indice et exposant écrits côte à côte (<sub>n</sub><sup>k</sup>) → superposés (TODO de la spec). */
const empiler = (s) => s.replace(/<sub>([^<]*)<\/sub><sup>([^<]*)<\/sup>/g, '<span class="indices"><sup>$2</sup><sub>$1</sub></span>');

/* ---------- 1. Données ---------- */
const DATA = evaluer(extraireLitteral(src, 'DATA'));
const CHAPS = evaluer(extraireLitteral(src, 'CHAPS'));
const versQuestion = (it) => {
  const q = {
    q: empiler(it.q), bonne: empiler(it.o[it.a]), mauvaises: it.o.filter((_, i) => i !== it.a).map(empiler),
    explication: empiler(it.e), html: true,
  };
  if (it.h) q.indice = empiler(it.h);
  return q;
};
const qcm = DATA.pool.map((it) => ({ ch: 'c' + it.c, ...versQuestion(it) }));
const miniQuiz = Object.fromEntries(Object.entries(DATA.mini).map(([cle, l]) => [cle, l.map(versQuestion)]));

const chapitres = [1, 2, 3].map((n) => ({ id: 'c' + n, num: String(n), titre: CHAPS[n].name, court: CHAPS[n].name, couleur: CHAPS[n].color }));
chapitres.push({ id: 'qcm', num: '?', titre: 'QCM final', court: 'QCM', couleur: '#334155', type: 'quiz' });

/* ---------- 2. Contenu ---------- */
const table = { ch1: 'c1', ch2: 'c2', ch3: 'c3', schema: 'c2-schema' };
for (const [, id, n, suite] of src.matchAll(/\sid="(s(\d)(\d[a-z]?))"/g)) table[id] = `c${n}-${suite.replace(/^(\d)/, '$1')}`;

const ENCADRES = { def: 'definition', thm: 'propriete', ex: 'exemple', tip: 'astuce', warn: 'attention', prof: 'annotation' };
function convertirCorps(html, num) {
  html = html.replace(/<div class="box (\w+)"><span class="lab">([\s\S]*?)<\/span>/g, (_, t, lib) => {
    if (!ENCADRES[t]) throw new Error('Type d\'encadré inconnu : ' + t);
    return `<div class="encadre ${ENCADRES[t]}"><span class="encadre-titre">${lib.replace(/^✍\s*/, '')}</span>`;
  });
  if (/class="box /.test(html)) throw new Error('Encadré sans étiquette non converti');
  html = html.replace(/<div class="proof"><span class="lab">([\s\S]*?)<\/span>/g, '<div class="encadre preuve"><span class="encadre-titre">$1</span>');
  html = html.replace(/<h3 id="(\w+)"><span class="num">([^<]*)<\/span>\s*/g, '<h3 id="$1"><span class="sn">$2</span>');
  html = html.replace(/<div class="quiz" data-quiz="(\w+)" data-title="([^"]*)"><\/div>/g,
    (_, cle, titre) => `<div data-mini-quiz data-type="dedie" data-cle="${cle}" data-ch="c${num}" data-titre="${titre}"></div>`);
  // tableaux : défilement horizontal (sauf tables de vérité .tt, étroites et centrées)
  html = html.replace(/<table(?! class="tt)([^>]*)>([\s\S]*?)<\/table>/g, '<div class="tableau"><table$1>$2</table></div>');
  html = html.replace(/(<table class="tt[^"]*">[\s\S]*?<\/table>)/g, '<div class="tableau tableau-centre">$1</div>');
  html = empiler(html);
  return convertirCouleurs(html);
}

// Schéma ε-δ : la légende du haut chevauchait la bande violette → on agrandit la zone de dessin vers le haut
// et on y place les deux lignes de légende (formes et positions du graphe inchangées).
const EPS_DELTA = [
  ['<svg viewBox="0 0 560 300" class="tree" style="max-width:640px;display:block;margin:12px auto"', '<svg viewBox="0 -38 560 338" class="tree" style="max-width:640px;display:block;margin:12px auto"'],
  ['<text x="62" y="36" class="t xs"', '<text x="62" y="-20" class="t xs"'],
  ['<text x="62" y="52" class="t xs"', '<text x="62" y="-4" class="t xs"'],
];
let srcCorrige = src;
for (const [avant, apres] of EPS_DELTA) {
  if (srcCorrige.split(avant).length !== 2) throw new Error('Correction ε-δ introuvable : ' + avant);
  srcCorrige = srcCorrige.replace(avant, apres);
}

const sections = [];
for (const [, n, h2, sous, corps] of srcCorrige.matchAll(/<section class="chapter \w+-s" id="ch(\d)">\s*<div class="chhead \w+">\s*<h2>([\s\S]*?)<\/h2>\s*<p>([\s\S]*?)<\/p>\s*<\/div>([\s\S]*?)<\/section>/g)) {
  sections.push(`<section class="chapitre" id="ch${n}">
<h2>${h2}</h2>
<p class="chapitre-sous-titre">${sous}</p>
${convertirCorps(corps, n).replace(/<!--[\s\S]*?-->\s*/g, '').trim()}
</section>`);
}
if (sections.length !== 3) throw new Error(`3 chapitres attendus, ${sections.length} trouvés`);

const hero = /<header class="hero"><div class="in">([\s\S]*?)<\/div><\/header>/.exec(src)[1];
const h1 = /<h1>([\s\S]*?)<\/h1>/.exec(hero)[1].replace(/<br>/, ' ');
const intro = /<p>([\s\S]*?)<\/p>/.exec(hero)[1];
const qcmTete = /<section class="chapter" id="qcm">\s*<div class="chhead qcmh">\s*<h2>([\s\S]*?)<\/h2>\s*<p>([\s\S]*?)<\/p>/.exec(src);
const pied = /<footer>([\s\S]*?)<\/footer>/.exec(src)[1];

let corps = `<header class="intro">
<span class="code-cours">MATH-F-114 · Synthèse</span>
<h1>${h1}</h1>
<p class="lead">${intro}</p>
</header>

${sections.join('\n\n')}

<section class="chapitre quiz" id="qcm">
<h2>${qcmTete[1]}</h2>
<p class="chapitre-sous-titre">${qcmTete[2]}</p>
<div data-qcm></div>
</section>

<footer class="pied-synthese">${pied}</footer>`;
corps = renommerIds(corps, table);

/* ---------- 3. Écriture ---------- */
ecrireData(ID, {
  id: ID, code: 'MATH-F-114', titre: 'Logique, combinatoire, limites & continuité', accent: '#c2410c', math: false, motsCles: 'mathématiques logique combinatoire limites',
  chapitres,
  qcmConfig: { min: 10, max: 50, defaut: 20, presets: [10, 20, 30, 40, 50] },
}, { qcm, miniQuiz }, forcer);
ecrireIndex(ID, { titrePage: 'MATH-F-114 · Logique, combinatoire, limites & continuité — Synthèse', corps }, forcer);

const contenuOrigine = src.slice(src.indexOf('<main>'), src.indexOf('<section class="chapter" id="qcm">'));
ecrireReference(ID, {
  source: 'sources/math-f114.html',
  qcm: { total: qcm.length, parChapitre: compterPar(qcm) },
  miniQuiz: Object.fromEntries(Object.entries(DATA.mini).map(([k, l]) => [k, l.length])),
  titres: [...contenuOrigine.matchAll(/<(h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , t]) => texte(t.replace(/<span class="num">[^<]*<\/span>/, ''))),
  svg: (contenuOrigine.match(/<svg\b/g) || []).length,
  encadres: (contenuOrigine.match(/class="box /g) || []).length + (contenuOrigine.match(/class="proof"/g) || []).length,
  idsRenommes: table,
});

console.log(`MATH-F-114 : ${qcm.length} QCM`, compterPar(qcm), `· mini-quiz : ${Object.values(miniQuiz).reduce((t, l) => t + l.length, 0)} questions`);
const nc = couleursNonConverties();
if (nc.length) console.log('Couleurs approchées ou non converties :', nc);
