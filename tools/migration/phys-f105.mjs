// Migration unique de PHYS-F-105 : sources/phys-f105.html → syntheses/phys-f105/{index.html,data.js}
// (+ labo.js, écrit à la main : les 6 calculateurs) + tools/reference/phys-f105.json.
// Usage : node tools/migration/phys-f105.mjs [--force]
//
// Ids : intro → mode-emploi (partie 0), roses → formules (★), ch1…ch5 → c1…c5 (ch2-1 → c2-1…),
// memo, lab → labo, mini → mini-quiz, qcm. Catégorie QCM 6 (« formules roses ») → chapitre « formules ».
import {
  lireSource, extraireLitteral, evaluer, texte, convertirCouleurs, renommerIds,
  ecrireData, ecrireIndex, ecrireReference, compterPar, couleursNonConverties,
} from '../lib/migration.mjs';

const ID = 'phys-f105';
const forcer = process.argv.includes('--force');
const src = lireSource(ID);

/* ---------- 1. Données ---------- */
const MINI = evaluer(extraireLitteral(src, 'MINI'));
const QCM = evaluer(extraireLitteral(src, 'QCM'));
// correctif appliqué au chargement par la page d'origine (QCM.forEach après le tableau) : on l'intègre aux données
const PARALLAXE = 'd = 1/ϖ = 1/0,1 = 10 pc, soit environ 32,6 al.';
QCM.forEach((q) => { if (q.q.indexOf('parallaxe de 0,1') > -1) q.e = PARALLAXE; });

const vraiFaux = MINI.flatMap((c, i) => c.q.map(([texteVF, vrai, explication]) => ({ ch: 'c' + (i + 1), texte: texteVF, vrai, explication })));
const qcm = QCM.map((q) => ({
  ch: q.c === 6 ? 'formules' : 'c' + q.c, q: q.q, bonne: q.o[q.a], mauvaises: q.o.filter((_, i) => i !== q.a), explication: q.e,
}));

// chapitres : libellés du sommaire d'origine ; libellés courts du filtre du QCM d'origine ; couleurs choisies
// (la page d'origine n'avait qu'une couleur d'accent)
const nav = src.slice(src.indexOf('<nav class="toc"'), src.indexOf('</nav>'));
const titresToc = Object.fromEntries([...nav.matchAll(/<li><a href="#(\w+)"><span class="num"[^>]*>([^<]*)<\/span>(?:<b>)?([^<]*)/g)].map(([, id, num, t]) => [id, { num, titre: texte(t) }]));
const COURTS = { 1: 'Notre place', 2: 'Apparences', 3: 'Étoiles', 4: 'Évolution et formation', 5: 'Système solaire' };
const chapitres = [
  { id: 'mode-emploi', ...titresToc.intro, court: "Mode d'emploi", couleur: '#64748b' },
  { id: 'formules', ...titresToc.roses, court: 'Formules roses', couleur: '#c2188f' },
  { id: 'c1', ...titresToc.ch1, court: COURTS[1], couleur: '#4f46e5' },
  { id: 'c2', ...titresToc.ch2, court: COURTS[2], couleur: '#0284c7' },
  { id: 'c3', ...titresToc.ch3, court: COURTS[3], couleur: '#d97706' },
  { id: 'c4', ...titresToc.ch4, court: COURTS[4], couleur: '#dc2626' },
  { id: 'c5', ...titresToc.ch5, court: COURTS[5], couleur: '#16a34a' },
  { id: 'memo', ...titresToc.memo, court: 'Aide-mémoire', couleur: '#475569' },
  { id: 'labo', ...titresToc.lab, court: 'Mini-labo', couleur: '#0d9488' },
  { id: 'mini-quiz', ...titresToc.mini, court: 'Vrai/faux', couleur: '#7c3aed', type: 'quiz' },
  { id: 'qcm', ...titresToc.qcm, court: 'QCM', couleur: '#be185d', type: 'quiz' },
];

/* ---------- 2. Contenu ---------- */
const table = { intro: 'mode-emploi', roses: 'formules', ch1: 'c1', ch2: 'c2', ch3: 'c3', ch4: 'c4', ch5: 'c5', lab: 'labo', mini: 'mini-quiz' };
for (const [, id] of src.matchAll(/\sid="(ch\d-[\w-]+)"/g)) table[id] = 'c' + id.slice(2);
// libellés courts du sommaire pour les sous-sujets (data-court)
const libellesToc = Object.fromEntries([...nav.matchAll(/<li><a href="#(ch\d-[\w-]+)">\d\.\d ([^<]*)<\/a><\/li>/g)].map(([, id, t]) => [id, texte(t)]));

// variables CSS de la page d'origine → jetons du nouveau design
const VARIABLES = {
  '--muted': '--texte-doux', '--ink': '--texte', '--line': '--bordure', '--font-body': '--font-texte',
  '--accent': '--p-blue-700', '--pink': '--p-pink-700', '--sun': '--p-amber-700', '--warn': '--p-red-700', '--info': '--p-teal-700', '--ok': '--p-green-700',
};
const CALLOUTS = { key: 'retenir', trap: 'attention', cs: 'informaticien', plus: 'complement' };

function convertirCorps(html) {
  html = html.replace(/var\((--[\w-]+)\)/g, (tout, v) => (VARIABLES[v] ? `var(${VARIABLES[v]})` : tout));
  html = html.replace(/<div class="callout (\w+)"><span class="tag">([\s\S]*?)<\/span>/g, (_, t, lib) => {
    if (!CALLOUTS[t]) throw new Error('Type d\'encadré inconnu : ' + t);
    return `<div class="encadre ${CALLOUTS[t]}"><span class="encadre-titre">${lib}</span>`;
  });
  if (/class="callout /.test(html)) throw new Error('Encadré non converti');
  html = html.replace(/<div class="formula is-pink">/g, '<div class="encadre formule rose">').replace(/<div class="formula">/g, '<div class="encadre formule">');
  html = html.replace(/class="table-wrap"/g, 'class="tableau"');
  html = html.replace(/<h3 id="(ch\d-[\w-]+)">(\d\.\d) ([\s\S]*?)<\/h3>/g, (_, id, sn, titre) => {
    const court = libellesToc[id] && libellesToc[id] !== texte(titre) ? ` data-court="${libellesToc[id].replace(/"/g, '&quot;')}"` : '';
    return `<h3 id="${id}"${court}><span class="sn">${sn}</span>${titre}</h3>`;
  });
  // formules roses : la barre « Cacher / Tout révéler » est désormais créée par le moteur
  html = html.replace(/<div class="fcount">[\s\S]*?<\/div>\s*/, '');
  html = html.replace(/<div id="fwrap">/, '<div id="fiches" class="fiches-formules" data-revision-formules>');
  html = html.replace(/<div class="out" id="/g, '<div class="out" aria-live="polite" id="');
  return convertirCouleurs(html.replace(/<!--[\s\S]*?-->\s*/g, ''));
}

const reSection = /<section class="chap" id="(\w+)">\s*<div class="kicker"[^>]*>([\s\S]*?)<\/div>\s*<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g;
const sections = {};
for (const [, id, kicker, h2, corps] of src.matchAll(reSection)) sections[id] = { kicker, h2, corps };
for (const id of ['roses', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'memo', 'lab', 'mini', 'qcm']) if (!sections[id]) throw new Error('Section absente : ' + id);
const chapitre = (id, s, corps) => `<section class="chapitre" id="${id}">
<h2>${s.h2}</h2>
<p class="chapitre-meta">${s.kicker}</p>
${corps.trim()}
</section>`;

// en-tête : intro + « Mode d'emploi » (partie 0 du sommaire d'origine)
const hero = /<header class="hero" id="intro">([\s\S]*?)<\/header>/.exec(src)[1];
const kicker = /<div class="kicker">([\s\S]*?)<\/div>/.exec(hero)[1];
const h1 = /<h1>([\s\S]*?)<\/h1>/.exec(hero)[1];
const lead = /<p class="lead">([\s\S]*?)<\/p>/.exec(hero)[1];
const meta = [.../<div class="meta">([\s\S]*?)<\/div>/.exec(hero)[1].matchAll(/<span>([\s\S]*?)<\/span>/g)].map((m) => m[1]).join(' · ');
const modeEmploi = hero.slice(hero.indexOf('<h3>')).replace('<h3>', '<h3 id="mode-emploi-intro">');

const qcmIntro = 'Une seule bonne réponse par question. Choisis le nombre de questions et les chapitres (★ Formules roses comprises). ' +
  'Coche « Correction immédiate » pour voir l\'explication après chaque choix ; sinon, tout est corrigé à la fin, et tu peux refaire seulement tes erreurs.';
const miniIntro = /<p>([\s\S]*?)<\/p>/.exec(sections.mini.corps)[1];

let corps = `<header class="intro">
<span class="code-cours">${kicker}</span>
<h1>${h1}</h1>
<p class="lead">${lead}</p>
<p class="meta">${meta}</p>
</header>

<section class="chapitre" id="intro">
<h2>Mode d'emploi</h2>
${convertirCorps(modeEmploi).trim()}
</section>

${chapitre('roses', sections.roses, convertirCorps(sections.roses.corps))}

${['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'memo', 'lab'].map((id) => chapitre(id, sections[id], convertirCorps(sections[id].corps))).join('\n\n')}

${chapitre('mini', { ...sections.mini, kicker: sections.mini.kicker }, `<p>${miniIntro}</p>\n<div data-mini-quiz data-type="vf" data-titre="Vrai ou faux ? — onglets par chapitre"></div>`).replace('class="chapitre"', 'class="chapitre quiz"')}

${chapitre('qcm', sections.qcm, `<p>${qcmIntro}</p>\n<div data-qcm></div>`).replace('class="chapitre"', 'class="chapitre quiz"')}`;
corps = renommerIds(corps, table);

/* ---------- 3. Écriture ---------- */
ecrireData(ID, {
  id: ID, code: 'PHYS-F-105', titre: "La structure de l'Univers", accent: '#be185d', math: false, nomChapitres: 'parties', motsCles: 'physique astronomie univers étoiles',
  chapitres,
  qcmConfig: { min: 10, max: 81, defaut: 20, presets: [10, 20, 30, 50, 81] },
}, { qcm, vraiFaux }, forcer);
ecrireIndex(ID, { titrePage: "PHYS-F-105 · La structure de l'Univers — Synthèse", corps, scripts: ['labo.js'] }, forcer);

const contenuOrigine = src.slice(src.indexOf('<main>'), src.indexOf('<section class="chap" id="mini">'));
ecrireReference(ID, {
  source: 'sources/phys-f105.html',
  qcm: { total: qcm.length, parChapitre: compterPar(qcm) },
  vraiFaux: { total: vraiFaux.length, parChapitre: compterPar(vraiFaux) },
  titres: [...contenuOrigine.matchAll(/<(h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , t]) => texte(t.replace(/^\d\.\d /, ''))),
  svg: (contenuOrigine.match(/<svg\b/g) || []).length,
  fichesFormules: (contenuOrigine.match(/class="fcard"/g) || []).length,
  calculateurs: (contenuOrigine.match(/class="tool"/g) || []).length,
  encadres: (contenuOrigine.match(/class="callout /g) || []).length,
  idsRenommes: table,
});

console.log(`PHYS-F-105 : ${qcm.length} QCM`, compterPar(qcm), `· ${vraiFaux.length} V/F`, compterPar(vraiFaux));
const nc = couleursNonConverties();
if (nc.length) console.log('Couleurs approchées ou non converties :', nc);
