// Migration unique de MATH-F-117 → syntheses/math-f117/{index.html,data.js,exercices/p-02…p-29.jpg}
// + tools/reference/math-f117.json. Usage : node tools/migration/math-f117.mjs [--force]
//
// Source : la version « multi-fichiers » AVEC exercices, extraite du zip dans
//   sources/math-f117-avec-exercices/{index.html, ex/p-02.jpg … p-29.jpg}
//   (unzip sources/math-f117-avec-exercices.zip -d sources/math-f117-avec-exercices).
// Son contenu est identique à sources/math-f117.html (version finale autonome), exercices en plus.
// Ids : ch1…ch7 → c1…c7, chR → cR ; les sous-sujets gardent leurs ids (c1-1, cR-2…), déplacés sur les h3.
import { readFileSync, existsSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  RACINE, texte, convertirCouleurs, renommerIds,
  ecrireData, ecrireIndex, ecrireReference, compterPar, couleursNonConverties,
} from '../lib/migration.mjs';

const ID = 'math-f117';
const forcer = process.argv.includes('--force');
const dossierSrc = join(RACINE, 'sources', 'math-f117-avec-exercices');
if (!existsSync(join(dossierSrc, 'index.html'))) throw new Error('Extraire d\'abord sources/math-f117-avec-exercices.zip dans sources/math-f117-avec-exercices/');
const src = readFileSync(join(dossierSrc, 'index.html'), 'utf8');

/* ---------- 1. Données ---------- */
const racine = /:root\{([\s\S]*?)\}/.exec(src)[1];
const COULEURS = Object.fromEntries([...racine.matchAll(/--(c\w+):\s*(#\w+)/g)].map((m) => [m[1], m[2]]));
const NOMS = { 1: 'Notions de base', 2: 'Trigonométrie', 3: 'Géométrie analytique', 4: 'Fonctions', 5: 'Dérivées', 6: 'Primitives', 7: 'Complexes' };
const COURTS = { 1: 'Notions de base', 2: 'Trigonométrie', 3: 'Géométrie', 4: 'Fonctions', 5: 'Dérivées', 6: 'Primitives', 7: 'Complexes' };

// banque : une question par ligne, 7 champs séparés par « § » (cat§question§bonne§m1§m2§m3§explication)
const banque = /<script type="text\/plain" id="bank">([\s\S]*?)<\/script>/.exec(src)[1].trim().split('\n');
const qcm = banque.map((l, i) => {
  const p = l.split('§');
  if (p.length !== 7) throw new Error(`Ligne ${i + 1} de la banque : ${p.length} champs`);
  return { ch: 'c' + p[0].trim(), q: p[1], bonne: p[2], mauvaises: [p[3], p[4], p[5]], explication: p[6] };
});

const chapitres = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ id: 'c' + n, num: String(n), titre: NOMS[n], court: COURTS[n], couleur: COULEURS['c' + n] }));
chapitres.push({ id: 'cR', num: '★', titre: 'Renforcement', court: 'Renforcement', couleur: COULEURS.cR, qcmDefaut: false });
chapitres.push({ id: 'qcm', num: '?', titre: 'QCM', court: 'QCM', couleur: '#334155', type: 'quiz' });

/* ---------- 2. Contenu ---------- */
const table = { ch1: 'c1', ch2: 'c2', ch3: 'c3', ch4: 'c4', ch5: 'c5', ch6: 'c6', ch7: 'c7', chR: 'cR' };
const ENCADRES = { def: 'definition', prop: 'propriete', warn: 'attention', ex: 'exemple', renf: 'renforcement', tip: 'astuce' };

function convertirCorps(html, cat) {
  html = html.replace(/var\(--(c\w+)\)/g, (_, v) => COULEURS[v]);
  html = html.replace(/style="--k:(#\w+)"/g, 'style="--c:$1"');
  html = html.replace(/<div class="box (\w+)"><b class="lbl">([\s\S]*?)<\/b>/g, (_, t, lib) => {
    if (!ENCADRES[t]) throw new Error('Type d\'encadré inconnu : ' + t);
    return `<div class="encadre ${ENCADRES[t]}"><span class="encadre-titre">${lib}</span>`;
  });
  if (/class="box /.test(html)) throw new Error('Encadré sans étiquette non converti');
  // sous-sujets : l'id passe de div.topic au h3, le numéro devient un badge
  html = html.replace(/<div class="topic" id="([\w-]+)"><h3 data-n="([^"]+)">/g, '<div class="topic"><h3 id="$1"><span class="sn">$2</span>');
  if (/data-n=/.test(html)) throw new Error('h3 numéroté non converti');
  html = html.replace(/class="tscroll"/g, 'class="tableau"').replace(/<table class="t"/g, '<table').replace(/class="two"/g, 'class="grid2"');
  html = html.replace(/<div class="mini" data-cat="(\w+)"><\/div>/g, '<div data-mini-quiz data-type="qcm" data-ch="c$1" data-n="4"></div>');
  html = html.replace(/<div class="exo" data-pages="(\d+-\d+)"><\/div>/g, '<div data-exercices data-pages="$1"></div>');
  return convertirCouleurs(html.replace(/<!--[\s\S]*?-->\s*/g, ''));
}

const sections = [];
const reChap = /<section class="chap" id="(ch\w+)" style="--k:var\(--c\w+\)">\s*<div class="chap-head">\s*<span class="num">([^<]*)<\/span>\s*<h2>([\s\S]*?)<\/h2>\s*<p>([\s\S]*?)<\/p>\s*(?:<div class="toc">[\s\S]*?<\/div>\s*)?<\/div>\s*<div class="chap-body">([\s\S]*?)<\/div><\/section>/g;
for (const [, ancien, , h2, sous, corps] of src.matchAll(reChap)) {
  sections.push(`<section class="chapitre" id="${ancien}">
<h2>${h2}</h2>
<p class="chapitre-sous-titre">${sous}</p>
${convertirCorps(corps, ancien.slice(2)).trim()}
</section>`);
}
if (sections.length !== 8) throw new Error(`8 chapitres attendus (7 + renforcement), ${sections.length} trouvés`);

const hero = /<header class="hero">([\s\S]*?)<\/header>/.exec(src)[1];
const [pCours, pSources] = [...hero.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1]);
const infos = /<section class="box tip" style="--k:var\(--cQ\)">\s*<b class="lbl">([^<]*)<\/b>([\s\S]*?)<\/section>/.exec(src);
// la ligne « Légende » des anciennes pastilles de couleur n'a plus d'objet (nouveau jeu d'encadrés)
const infosCorps = infos[2].replace(/\s*<p><b>Légende :<\/b>[\s\S]*?<\/p>/, '');
const qcmTete = /<section class="chap" id="qcm"[^>]*>\s*<div class="chap-head">\s*<span class="num">[^<]*<\/span>\s*<h2>([\s\S]*?)<\/h2>\s*<p>([\s\S]*?)<\/p>/.exec(src);
const pied = /<footer>([\s\S]*?)<\/footer>/.exec(src)[1];

let corps = `<header class="intro">
<span class="code-cours">MATH-F-117 · Synthèse</span>
<h1>Mathématiques élémentaires</h1>
<p class="meta">${pCours.replace(/^Mathématiques élémentaires · /, '')}</p>
<p class="lead">${pSources}</p>
<div class="encadre info"><span class="encadre-titre">${infos[1]}</span>${infosCorps.trim()}</div>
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
  id: ID, code: 'MATH-F-117', titre: 'Mathématiques élémentaires', accent: '#0f766e', math: true, python: true, motsCles: 'mathématiques trigonométrie dérivées primitives complexes',
  chapitres,
  qcmConfig: { min: 10, max: 200, defaut: 20, presets: [10, 20, 30, 50, 100, 200] },
}, { qcm }, forcer);
ecrireIndex(ID, { titrePage: 'MATH-F-117 · Mathématiques élémentaires — Synthèse', corps, scripts: ['../../assets/js/python-highlight.js'] }, forcer);

// images des exercices : ex/p-XX.jpg → syntheses/math-f117/exercices/p-XX.jpg
const dossierEx = join(RACINE, 'syntheses', ID, 'exercices');
mkdirSync(dossierEx, { recursive: true });
const images = readdirSync(join(dossierSrc, 'ex')).filter((f) => /^p-\d\d\.jpg$/.test(f));
images.forEach((f) => copyFileSync(join(dossierSrc, 'ex', f), join(dossierEx, f)));

const contenuOrigine = src.slice(src.indexOf('<main>'), src.indexOf('<section class="chap" id="qcm"'));
ecrireReference(ID, {
  source: 'sources/math-f117-avec-exercices/index.html (zip) — contenu identique à sources/math-f117.html + exercices',
  qcm: { total: qcm.length, parChapitre: compterPar(qcm) },
  titres: [...contenuOrigine.matchAll(/<(h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , t]) => texte(t)),
  svg: (contenuOrigine.match(/<svg\b/g) || []).length,
  encadres: (contenuOrigine.match(/class="box /g) || []).length,
  pagesExercices: images.length,
  idsRenommes: table,
});

console.log(`MATH-F-117 : ${qcm.length} QCM`, compterPar(qcm), `· ${images.length} images d'exercices copiées`);
const nc = couleursNonConverties();
if (nc.length) console.log('Couleurs approchées ou non converties :', nc);
