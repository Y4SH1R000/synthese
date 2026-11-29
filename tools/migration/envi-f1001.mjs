// Migration unique d'ENVI-F-1001 : sources/envi-f1001.html → syntheses/envi-f1001/{index.html,data.js}
// + tools/reference/envi-f1001.json. Usage : node tools/migration/envi-f1001.mjs [--force]
//
// Ids alignés sur les numéros affichés : ch1…ch6 → c1…c6, ch3a/ch3b → c3a/c3b, lp (« ES ») → es, final → qcm.
import {
  lireSource, extraireLitteral, evaluer, texte, convertirCouleurs, renommerIds,
  ecrireData, ecrireIndex, ecrireReference, compterPar, couleursNonConverties,
} from '../lib/migration.mjs';

const ID = 'envi-f1001';
const forcer = process.argv.includes('--force');
const src = lireSource(ID);

const NOUVEAU = { ch1: 'c1', ch2: 'c2', ch3a: 'c3a', ch3b: 'c3b', ch4: 'c4', ch5: 'c5', ch6: 'c6', lp: 'es', final: 'qcm' };

/* ---------- 1. Données ---------- */
const CH = evaluer(extraireLitteral(src, 'CH'));
const brutes = ['Q1', 'Q2', 'Q3', 'Q4', 'Q4b'].flatMap((nom) => evaluer(extraireLitteral(src, nom)));
const qcm = brutes.map(([ch, q, bonne, m1, m2, m3, explication]) => ({ ch: NOUVEAU[ch], q, bonne, mauvaises: [m1, m2, m3], explication }));

// chapitres : titres du menu latéral d'origine, libellés courts du QCM (sans le numéro), groupes Partie A / B
const nav = src.slice(src.indexOf('<nav class="toc"'), src.indexOf('</nav>'));
const PARTIES = { A: 'Partie A · Sciences de la Terre', B: 'Partie B · Environnement & Société' };
const chapitres = [];
let partie = null;
for (const m of nav.matchAll(/<div class="part">Partie (\w)[^<]*<\/div>|<summary><span class="dot" style="background:(#\w+)"><\/span>([^<]+?) · ([\s\S]*?)<\/summary><ul><li><a href="#(\w+)">/g)) {
  if (m[1]) { partie = PARTIES[m[1]]; continue; }
  const [, , couleur, num, titre, ancien] = m;
  chapitres.push({ id: NOUVEAU[ancien], num: num.trim(), titre: texte(titre), court: CH[ancien][0].replace(/^[^·]+ · /, ''), couleur, partie });
}
chapitres.push({ id: 'qcm', num: '?', titre: 'QCM final', court: 'QCM', couleur: '#7c3aed', type: 'quiz' });

/* ---------- 2. Contenu ---------- */
const table = { ...NOUVEAU };
for (const [, id] of src.matchAll(/\sid="((?:ch\d[ab]?|lp)-[\w-]+)"/g)) {
  const [pref, ...reste] = id.split('-');
  table[id] = NOUVEAU[pref] + '-' + reste.join('-');
}

const ENCADRES = { def: 'definition', key: 'retenir', info: 'info', warn: 'attention', bad: 'attention', ok: 'ok', formula: 'formule' };
function convertirCorps(html) {
  html = html.replace(/<div class="box (\w+)">/g, (_, t) => {
    if (!ENCADRES[t]) throw new Error('Type d\'encadré inconnu : ' + t);
    // « À retenir » était ajouté par le CSS d'origine (::before) : on l'écrit dans le HTML
    return `<div class="encadre ${ENCADRES[t]}">` + (t === 'key' ? '<span class="encadre-titre">À retenir</span>' : '');
  });
  html = html.replace(/class="two"/g, 'class="grid2"').replace(/class="grid4"/g, 'class="grid2"');
  html = html.replace(/<table>([\s\S]*?)<\/table>/g, '<div class="tableau"><table>$1</table></div>');
  html = html.replace(/<div class="miniquiz" id="([\w-]+)" data-chap="(\w+)"><\/div>/g,
    (_, id, ch) => `<div data-mini-quiz data-type="qcm" data-ch="${NOUVEAU[ch]}" data-n="5" id="${id}"></div>`);
  return convertirCouleurs(html);
}

const sections = [];
const reSection = /(?:<div class="partbanner">([\s\S]*?)<\/div>\s*)?(?:<!--[^>]*-->\s*)?<section class="chap" id="(\w+)" style="--c:#\w+;--cl:#\w+">\s*<div class="chap-head"><span class="chap-num">[^<]*<\/span><div><h2>([\s\S]*?)<\/h2><p class="sub">([\s\S]*?)<\/p><\/div><\/div>([\s\S]*?)<\/section>/g;
for (const [, banniere, ancien, h2, sousTitre, corps] of src.matchAll(reSection)) {
  sections.push((banniere ? `<p class="partie-banniere">${banniere.trim()}</p>\n\n` : '') +
`<section class="chapitre" id="${ancien}">
<h2>${h2}</h2>
<p class="chapitre-sous-titre">${sousTitre}</p>
${convertirCorps(corps).trim()}
</section>`);
}
if (sections.length !== 8) throw new Error(`8 chapitres attendus, ${sections.length} trouvés`);

const hero = /<header class="hero">([\s\S]*?)<\/header>/.exec(src)[1];
const h1 = /<h1>([\s\S]*?)<\/h1>/.exec(hero)[1];
const [pMeta, pIntro] = [...hero.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => m[1].replace(/ style="color:#fff"/g, ''));
const code = /<b>([^<]*)<\/b>/.exec(pMeta)[1];
const meta = pMeta.replace(/<b>[^<]*<\/b>\s*·\s*/, '');
const final = /<section id="final">\s*<div class="chap-head"><span class="chap-num">[^<]*<\/span><div><h2>([\s\S]*?)<\/h2><p class="sub">([\s\S]*?)<\/p>/.exec(src);
const pied = /<footer>([\s\S]*?)<\/footer>/.exec(src)[1];

let corps = `<header class="intro">
<span class="code-cours">${code}</span>
<h1>${h1}</h1>
<p class="meta">${meta}</p>
<p class="lead">${pIntro}</p>
</header>

${sections.join('\n\n')}

<section class="chapitre quiz" id="final">
<h2>${final[1]}</h2>
<p class="chapitre-sous-titre">${final[2]}</p>
<div data-qcm></div>
</section>

<footer class="pied-synthese">${pied}</footer>`;
corps = renommerIds(corps, table);

/* ---------- 3. Écriture ---------- */
ecrireData(ID, {
  id: ID, code: 'ENVI-F-1001', titre: texte(h1), accent: '#15803d', math: false, motsCles: 'BING-F-1001 environnement climat',
  chapitres,
  qcmConfig: { min: 10, max: 50, defaut: 20, presets: [10, 20, 30, 40, 50] },
}, { qcm }, forcer);
ecrireIndex(ID, { titrePage: 'ENVI-F-1001 · Sciences de la Terre, Environnement & Société — Synthèse', corps }, forcer);

const contenuOrigine = src.slice(src.indexOf('<main>'), src.indexOf('<section id="final">'));
ecrireReference(ID, {
  source: 'sources/envi-f1001.html',
  qcm: { total: qcm.length, parChapitre: compterPar(qcm) },
  titres: [...contenuOrigine.matchAll(/<(h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , t]) => texte(t)).filter((t) => t !== 'Sommaire'),
  svg: 0,
  encadres: (contenuOrigine.match(/class="box /g) || []).length,
  idsRenommes: table,
});

console.log(`ENVI-F-1001 : ${chapitres.length} entrées de sommaire, ${qcm.length} QCM.`, compterPar(qcm));
const nc = couleursNonConverties();
if (nc.length) console.log('Couleurs approchées ou non converties :', nc);
