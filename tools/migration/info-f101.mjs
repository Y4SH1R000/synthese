// Migration unique d'INFO-F101 : sources/info-f101.html → syntheses/info-f101/{index.html,data.js}
// + tools/reference/info-f101.json. Usage : node tools/migration/info-f101.mjs [--force]
//
// Ids : bases…complexite → c1…c11 ; les h3 (sans id à l'origine) reçoivent c<N>-<n> d'après leur numéro « N.n ».
import {
  lireSource, extraireLitteral, evaluer, texte, convertirCouleurs, renommerIds,
  ecrireData, ecrireIndex, ecrireReference, compterPar, couleursNonConverties,
} from '../lib/migration.mjs';

const ID = 'info-f101';
const forcer = process.argv.includes('--force');
const src = lireSource(ID);

/* ---------- 1. Données ---------- */
const racine = /:root\{([\s\S]*?)\}/.exec(src)[1];
const COULEURS = Object.fromEntries([...racine.matchAll(/--(c\d+):\s*(#\w+)/g)].map((m) => [m[1], m[2]]));

const nav = src.slice(src.indexOf('<nav class="toc">'), src.indexOf('</nav>'));
const entrees = [...nav.matchAll(/<a href="#(\w+)"><i style="background:([^"]+)">([^<]*)<\/i>([^<]*)<\/a>/g)];
const NOUVEAU = {};
const chapitres = entrees.map(([, ancien, fond, num, titre]) => {
  const m = /var\(--(c\d+)\)/.exec(fond);
  if (m) {
    NOUVEAU[ancien] = m[1];
    return { id: m[1], num, titre: texte(titre), court: texte(titre), couleur: COULEURS[m[1]] };
  }
  NOUVEAU[ancien] = ancien; // quiz, qcm : on garde leur nom
  return { id: ancien, num, titre: texte(titre), court: ancien === 'quiz' ? 'Mini-quiz' : 'QCM', couleur: ancien === 'quiz' ? '#1e3a8a' : '#be123c', type: 'quiz' };
});

const VF = evaluer(extraireLitteral(src, 'VF'));
const BANK = evaluer(extraireLitteral(src, 'BANK'));
const vraiFaux = VF.map((v) => ({ ch: 'c' + v.ch, texte: v.s, vrai: v.ok, explication: v.e }));
const qcm = BANK.map((q) => ({ ch: 'c' + q.ch, q: q.q, bonne: q.good, mauvaises: q.bad, explication: q.expl }));

/* ---------- 2. Contenu ---------- */
const ENCADRES = { def: 'definition', warn: 'attention', tip: 'astuce', keep: 'retenir' };
// émoji de type en tête des étiquettes d'origine (📘 Définition…) : le nouveau design les remplace par la couleur ;
// les émojis porteurs de sens (❌ print / ✅ return) sont conservés.
const EMOJI_TYPE = /^(?:📘|📌|💡|⚠️|⚠)\s*/u;

function convertirCorps(html, num) {
  html = html.replace(/<div class="box (\w+)"><span class="t">([\s\S]*?)<\/span>/g, (_, t, lib) => {
    if (!ENCADRES[t]) throw new Error('Type d\'encadré inconnu : ' + t);
    return `<div class="encadre ${ENCADRES[t]}"><span class="encadre-titre">${lib.replace(EMOJI_TYPE, '')}</span>`;
  });
  if (/class="box /.test(html)) throw new Error('Encadré sans étiquette non converti');
  // sous-sujets : « 1.10 Le module <code>turtle</code> <span class="tag">dessin</span> »
  html = html.replace(/<h3>(\d+\.\d+) ([\s\S]*?)<\/h3>/g, (_, sn, titre) => {
    const [n1, n2] = sn.split('.');
    if (n1 !== String(num)) throw new Error(`h3 ${sn} dans le chapitre ${num}`);
    const sansTag = titre.replace(/\s*<span class="tag">[^<]*<\/span>/, '');
    const court = sansTag !== titre ? ` data-court="${texte(sansTag).replace(/"/g, '&quot;')}"` : '';
    return `<h3 id="c${num}-${n2}"${court}><span class="sn">${sn}</span>${titre}</h3>`;
  });
  if (/<h3>/.test(html)) throw new Error('h3 sans numéro dans le chapitre ' + num);
  html = html.replace(/<pre class="py" data-title="/g, '<pre class="py" data-titre="');
  html = html.replace(/<table>([\s\S]*?)<\/table>/g, '<div class="tableau"><table>$1</table></div>');
  return convertirCouleurs(html);
}

const sections = [];
for (const m of src.matchAll(/<section class="topic" id="(\w+)" style="--accent:var\(--c(\d+)\)">\s*<div class="topic-head"[^>]*><span class="num">[^<]*<\/span><div><h2>([\s\S]*?)<\/h2><p>([\s\S]*?)<\/p><\/div><\/div>\s*<div class="topic-body">([\s\S]*?)<\/div>\s*<\/section>/g)) {
  const [, ancien, num, h2, sousTitre, corps] = m;
  sections.push(`<section class="chapitre" id="${ancien}">
<h2>${h2}</h2>
<p class="chapitre-sous-titre">${sousTitre}</p>
${convertirCorps(corps, num).trim()}
</section>`);
}
if (sections.length !== 11) throw new Error(`11 chapitres attendus, ${sections.length} trouvés`);

// sections de quiz : on garde les titres et le texte d'introduction, le moteur fournit l'interactivité
function enteteQuiz(id) {
  const m = new RegExp(`<section class="topic" id="${id}"[^>]*>\\s*<div class="topic-head"[^>]*><span class="num">[^<]*<\\/span><div><h2>([\\s\\S]*?)<\\/h2><p>([\\s\\S]*?)<\\/p>`).exec(src);
  return { h2: m[1], sous: m[2] };
}
const qz = enteteQuiz('quiz'), qc = enteteQuiz('qcm');
const introQuiz = /<section class="topic" id="quiz"[\s\S]*?<div class="topic-body">\s*(<p>[\s\S]*?<\/p>)/.exec(src)[1];
const introQcm = /<div id="qcm-intro">\s*(<p>[\s\S]*?<\/p>)/.exec(src)[1];

const hero = /<header class="hero"><div class="wrap">([\s\S]*?)<\/div><\/header>/.exec(src)[1];
const h1 = /<h1>([\s\S]*?)<\/h1>/.exec(hero)[1].replace(/^🐍\s*/, '');
const intro = /<p>([\s\S]*?)<\/p>/.exec(hero)[1];
const pied = /<footer>([\s\S]*?)<\/footer>/.exec(src)[1];

let corps = `<header class="intro">
<span class="code-cours">INFO-F101 · ULB</span>
<h1>${h1}</h1>
<p class="lead">${intro}</p>
</header>

${sections.join('\n\n')}

<section class="chapitre quiz" id="quiz">
<h2>${qz.h2}</h2>
<p class="chapitre-sous-titre">${qz.sous}</p>
${introQuiz}
<div data-mini-quiz data-type="vf" data-titre="Vrai ou faux ? — onglets par chapitre"></div>
</section>

<section class="chapitre quiz" id="qcm">
<h2>${qc.h2}</h2>
<p class="chapitre-sous-titre">${qc.sous}</p>
${introQcm}
<div data-qcm></div>
</section>

<footer class="pied-synthese">${pied}</footer>`;
corps = renommerIds(corps, NOUVEAU);

/* ---------- 3. Écriture ---------- */
ecrireData(ID, {
  id: ID, code: 'INFO-F101', titre: 'Programmation (Python)', accent: '#2563eb', math: false, python: true, motsCles: 'python programmation',
  chapitres,
  qcmConfig: { min: 10, max: 50, defaut: 20, presets: [10, 20, 30, 40, 50] },
}, { qcm, vraiFaux }, forcer);
ecrireIndex(ID, { titrePage: 'INFO-F101 · Programmation (Python) — Synthèse', corps, scripts: ['../../assets/js/python-highlight.js'] }, forcer);

const contenuOrigine = src.slice(src.indexOf('<main>'), src.indexOf('<section class="topic" id="quiz"'));
ecrireReference(ID, {
  source: 'sources/info-f101.html',
  qcm: { total: qcm.length, parChapitre: compterPar(qcm) },
  vraiFaux: { total: vraiFaux.length, parChapitre: compterPar(vraiFaux) },
  titres: [...contenuOrigine.matchAll(/<(h2|h3|h4)[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , t]) => texte(t.replace(/^\d+\.\d+ /, ''))),
  svg: (contenuOrigine.match(/<svg\b/g) || []).length,
  blocsCode: (contenuOrigine.match(/<pre\b/g) || []).length,
  encadres: (contenuOrigine.match(/class="box /g) || []).length,
  idsRenommes: NOUVEAU,
});

console.log(`INFO-F101 : ${chapitres.length} entrées, ${qcm.length} QCM, ${vraiFaux.length} V/F.`, compterPar(qcm), compterPar(vraiFaux));
const nc = couleursNonConverties();
if (nc.length) console.log('Couleurs approchées ou non converties :', nc);
