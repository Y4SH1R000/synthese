// Migration unique d'INFO-F102 : sources/info-f102.html → syntheses/info-f102/{index.html,data.js}
// + tools/reference/info-f102.json. Usage : node tools/migration/info-f102.mjs [--force]
//
// Renumérotation : p1…p7 → c1…c7 ; lm (« partie 8 ») → c8 ; p8 (« partie 9 », fiche) → revision.
import {
  lireSource, extraireLitteral, evaluer, texte, convertirCouleurs, policesSvg, renommerIds,
  ecrireData, ecrireIndex, ecrireReference, compterPar, couleursNonConverties,
} from '../lib/migration.mjs';

const ID = 'info-f102';
const forcer = process.argv.includes('--force');
const src = lireSource(ID);

/* ---------- 1. Données ---------- */
const COULEURS = { c1: '#6366f1', c2: '#0ea5e9', c3: '#a855f7', c4: '#14b8a6', c5: '#f97316', c6: '#ec4899', c7: '#10b981', c8: '#f59e0b', c9: '#ef4444', c10: '#2563eb' };
const ANCIEN_VERS_NOUVEAU = { p1: 'c1', p2: 'c2', p3: 'c3', p4: 'c4', p5: 'c5', p6: 'c6', p7: 'c7', lm: 'c8', p8: 'revision', quiz: 'quiz' };

const CH = evaluer(extraireLitteral(src, 'CH'));
const FLASH = evaluer(extraireLitteral(src, 'FLASH'));
const QBANK = evaluer(extraireLitteral(src, 'QBANK'));

const qcm = QBANK.map(([ch, q, bonne, mauvaises, explication]) => ({ ch: ANCIEN_VERS_NOUVEAU[ch], q, bonne, mauvaises, explication }));
const cartes = FLASH.map(([ch, question, reponse]) => ({ ch: ANCIEN_VERS_NOUVEAU[ch], question, reponse }));

// chapitres : titre = libellé du sommaire d'origine, court = libellé du QCM d'origine (sans le numéro)
const nav = src.slice(src.indexOf('<nav class="toc'), src.indexOf('</nav>'));
const entreesToc = [...nav.matchAll(/<li><a href="#(\w+)" style="--c:var\(--(c\d+)\)"><span class="n">([^<]*)<\/span>([^<]*)<\/a>/g)];
const chapitres = entreesToc.map(([, ancien, varC, num, titre]) => {
  const id = ANCIEN_VERS_NOUVEAU[ancien];
  const court = CH[ancien] ? CH[ancien][0].replace(/^\d+ · /, '') : { revision: 'Révision', quiz: 'Quiz' }[id];
  return id === 'quiz' ? { id, num, titre: texte(titre), court, couleur: COULEURS[varC], type: 'quiz' } : { id, num, titre: texte(titre), court, couleur: COULEURS[varC] };
});

/* ---------- 2. Contenu ---------- */
// table des ids : sections + sous-sujets (p3-flot → c3-flot, lm-def → c8-def, p8-ess → revision-ess)
const table = { ...ANCIEN_VERS_NOUVEAU, 'quiz-zone': 'quiz-cartes' };
for (const [, id] of src.matchAll(/\sid="((?:p\d|lm)-[\w-]+)"/g)) {
  const [pref, ...reste] = id.split('-');
  table[id] = ANCIEN_VERS_NOUVEAU[pref] + '-' + reste.join('-');
}

// libellés courts du sommaire d'origine pour chaque sous-sujet (data-court si différents du titre)
const libellesToc = {};
for (const [, href, lib] of nav.matchAll(/<li><a href="#([\w-]+)"(?: data-mode="\w+")?>([^<]*)<\/a><\/li>/g)) libellesToc[href] = texte(lib);

const ENCADRES = { retenir: 'retenir', piege: 'attention', exemple: 'exemple', astuce: 'astuce' };

// Corrections de mise en page (la forme des schémas est conservée) : [avant, après], chaque « avant » doit exister une fois.
const CORRECTIONS = [
  // « Les couches d'un ordinateur » : le texte du haut touchait les bords de son cadre → pyramide un peu plus large
  // (même escalier de 6 marches, pas de 24 au lieu de 30 de chaque côté ; la marche du bas ne change pas).
  ['<rect x="230" y="10" width="300" height="34"', '<rect x="200" y="10" width="360" height="34"'],
  ['<rect x="200" y="50" width="360" height="34"', '<rect x="176" y="50" width="408" height="34"'],
  ['<rect x="170" y="90" width="420" height="34"', '<rect x="152" y="90" width="456" height="34"'],
  ['<rect x="140" y="130" width="480" height="34"', '<rect x="128" y="130" width="504" height="34"'],
  ['<rect x="110" y="170" width="540" height="34"', '<rect x="104" y="170" width="552" height="34"'],
];

function convertirCorps(html) {
  for (const [avant, apres] of CORRECTIONS) {
    const n = html.split(avant).length - 1;
    if (n > 1) throw new Error('Correction ambiguë : ' + avant);
    if (n === 1) html = html.replace(avant, apres);
  }
  html = html.replace(/var\(--(c\d+)\)/g, (_, v) => COULEURS[v]);
  // encadrés : .box.TYPE + <span class="t"> → .encadre.TYPE + .encadre-titre
  html = html.replace(/<div class="box (\w+)"([^>]*)>\s*<span class="t">/g, (_, t, attrs) => {
    if (!ENCADRES[t]) throw new Error('Type d\'encadré inconnu : ' + t);
    return `<div class="encadre ${ENCADRES[t]}"${attrs}><span class="encadre-titre">`;
  });
  html = html.replace(/<div class="box (\w+)"/g, (_, t) => `<div class="encadre ${ENCADRES[t]}"`);
  // formules : fond propre à l'encadré « formule » (on retire le fond posé en ligne)
  html = html.replace(/<div class="formula"(?: style="background:#[0-9a-f]+")?>/g, '<div class="encadre formule">');
  html = html.replace(/class="tw"/g, 'class="tableau"');
  // titres : sous-sujets avec leur libellé court de sommaire
  html = html.replace(/<(h3|h4) id="([\w-]+)">([\s\S]*?)<\/\1>/g, (tout, h, id, contenu) => {
    const titre = texte(contenu.replace(/<span class="sn">[^<]*<\/span>/, ''));
    const court = libellesToc[id];
    return court && court !== titre ? `<${h} id="${id}" data-court="${court.replace(/"/g, '&quot;')}">${contenu}</${h}>` : tout;
  });
  html = convertirCouleurs(policesSvg(html));
  return html;
}

const sections = [];
for (const m of src.matchAll(/<section class="part" id="(\w+)" style="--c:var\(--c\d+\)">\s*<div class="part-head"><div class="num">([^<]*)<\/div><h2>([\s\S]*?)<\/h2><div class="big">[^<]*<\/div><\/div>\s*<div class="part-body">([\s\S]*?)<\/div>\s*<\/section>/g)) {
  const [, ancien, meta, h2, corps] = m;
  if (ancien === 'quiz') continue;
  sections.push(`<section class="chapitre" id="${ancien}">
<h2>${h2}</h2>
<p class="chapitre-meta">${meta}</p>
${convertirCorps(corps).trim()}
</section>`);
}
if (sections.length !== 9) throw new Error(`9 sections attendues, ${sections.length} trouvées`);
for (const [, apres] of CORRECTIONS) if (!sections.join('').includes(apres)) throw new Error('Correction non appliquée : ' + apres);

const hero = /<header class="hero" id="top">([\s\S]*?)<\/header>/.exec(src)[1];
const tag = /<span class="tag">([^<]*)<\/span>/.exec(hero)[1];
const h1 = /<h1>([\s\S]*?)<\/h1>/.exec(hero)[1].replace(/<br>/, ' — ');
const intro = /<p>([\s\S]*?)<\/p>/.exec(hero)[1];
const pied = /<footer>([\s\S]*?)<\/footer>/.exec(src)[1];

let corps = `<header class="intro">
<span class="code-cours">${tag}</span>
<h1>${h1}</h1>
<p class="lead">${intro}</p>
</header>

${sections.join('\n\n')}

<section class="chapitre quiz" id="quiz">
<h2>Quiz : teste-toi !</h2>
<p class="chapitre-meta">Entraînement</p>
<p class="lead">Deux modes : des <span class="hl">cartes</span> (question visible, réponse cachée : clique pour la révéler) et un <span class="hl">QCM personnalisable</span> : tu choisis le nombre de questions (10 à 50) et les chapitres, et les questions sont tirées au hasard dans une grande banque. Par défaut, la correction ne s'affiche qu'à la fin du QCM ; coche « Correction immédiate » pour la voir après chaque réponse.</p>
<h3 id="quiz-zone">Cartes question / réponse</h3>
<div data-mini-quiz data-type="cartes"></div>
<h3 id="quiz-qcm">QCM personnalisable</h3>
<div data-qcm></div>
</section>

<footer class="pied-synthese">${pied}</footer>`;
corps = renommerIds(corps, table);

/* ---------- 3. Écriture ---------- */
ecrireData(ID, {
  id: ID, code: 'INFO-F102', titre: 'Fonctionnement des ordinateurs', accent: '#7c3aed', math: false, nomChapitres: 'parties',
  chapitres,
  qcmConfig: { min: 10, max: 50, defaut: 20, presets: [10, 20, 30, 40, 50] },
}, { qcm, cartes }, forcer);
ecrireIndex(ID, { titrePage: 'INFO-F102 · Fonctionnement des ordinateurs — Synthèse', corps }, forcer);

// référence : comptes par chapitre et titres h3/h4 de l'original (hors zone de quiz)
const contenuOrigine = src.slice(src.indexOf('<main>'), src.indexOf('<section class="part" id="quiz"'));
ecrireReference(ID, {
  source: 'sources/info-f102.html',
  qcm: { total: qcm.length, parChapitre: compterPar(qcm) },
  cartes: { total: cartes.length, parChapitre: compterPar(cartes) },
  titres: [...contenuOrigine.matchAll(/<(h3|h4)[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , t]) => texte(t.replace(/<span class="sn">[^<]*<\/span>/, ''))),
  svg: (contenuOrigine.match(/<svg\b/g) || []).length,
  encadres: (contenuOrigine.match(/class="box /g) || []).length,
  idsRenommes: table,
});

console.log(`INFO-F102 : ${chapitres.length} parties, ${qcm.length} QCM, ${cartes.length} cartes.`);
const nc = couleursNonConverties();
if (nc.length) console.log('Couleurs approchées ou non converties :', nc);
