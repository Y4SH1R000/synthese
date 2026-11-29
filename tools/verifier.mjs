// Vérifications obligatoires avant chaque commit : node tools/verifier.mjs [id…]
//  - nombre de questions par chapitre identique à l'original (tools/reference/<id>.json) ;
//  - chaque question : énoncé et bonne réponse non vides, options toutes différentes, chapitre existant ;
//  - chaque titre h3/h4 de l'original existe dans la nouvelle page ;
//  - tous les liens internes #ancre pointent vers un id existant ;
//  - marqueurs data-mini-quiz / data-qcm / data-exercices valides, images d'exercices présentes ;
//  - règles du site : meta robots, pas d'alert/confirm/prompt, pas de onclick en ligne.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { chargerSynthese } from './lib/synthese.mjs';
import { RACINE, texte } from './lib/migration.mjs';

// totaux attendus (consigne du projet) : filet de sécurité en plus des références
const ATTENDUS = {
  'info-f101': { qcm: 200, vraiFaux: 65 },
  'info-f102': { qcm: 245, cartes: 31 },
  'math-f114': { qcm: 60, miniQuiz: 56 },
  'math-f117': { qcm: 200, images: 28 },
  'phys-f105': { qcm: 81, vraiFaux: 31 },
  'envi-f1001': { qcm: 200 },
};

let erreurs = 0, avertissements = 0;
const err = (id, msg) => { erreurs++; console.log(`  ✗ [${id}] ${msg}`); };
const avert = (id, msg) => { avertissements++; console.log(`  ⚠ [${id}] ${msg}`); };
const norm = (s) => texte(String(s)).toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const compter = (liste, cle = 'ch') => liste.reduce((r, x) => ((r[x[cle]] = (r[x[cle]] || 0) + 1), r), {});
const egal = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

function verifierQuestion(id, q, ou, chapitres, chObligatoire = true) {
  if (chObligatoire && !chapitres.has(q.ch)) err(id, `${ou} : chapitre inconnu « ${q.ch} »`);
  if (!q.q || !String(q.q).trim()) err(id, `${ou} : énoncé vide`);
  if (!q.bonne || !String(q.bonne).trim()) err(id, `${ou} : bonne réponse vide`);
  if (!Array.isArray(q.mauvaises) || !q.mauvaises.length) err(id, `${ou} : aucune mauvaise réponse`);
  else {
    // texte brut (sauf questions marquées html) : « `<class 'int'>` » n'est pas une balise
    // la casse compte (F'=f ≠ f'=F) : on ne compare qu'après normalisation des espaces
    const brut = (o) => (q.html ? texte(String(o)) : String(o).replace(/\s+/g, ' ').trim());
    const opts = [q.bonne, ...q.mauvaises].map(brut);
    if (new Set(opts).size !== opts.length) err(id, `${ou} : options en double (${opts.join(' | ')})`);
    if (q.mauvaises.some((m) => !String(m).trim())) err(id, `${ou} : mauvaise réponse vide`);
  }
  if (!q.explication || !String(q.explication).trim()) avert(id, `${ou} : pas d'explication`);
}

function verifierSynthese(id) {
  console.log(`• ${id}`);
  const dossier = join(RACINE, 'syntheses', id);
  let S;
  try { S = chargerSynthese(id); } catch (e) { err(id, 'data.js illisible : ' + e.message); return; }
  for (const champ of ['id', 'code', 'titre', 'accent', 'chapitres']) if (!S[champ]) err(id, `data.js : champ « ${champ} » manquant`);
  if (S.id !== id) err(id, `data.js : id « ${S.id} » ≠ dossier « ${id} »`);
  const chapitres = new Set();
  for (const c of S.chapitres) {
    if (chapitres.has(c.id)) err(id, `chapitre en double : ${c.id}`);
    chapitres.add(c.id);
    if (!c.titre || !/^#[0-9a-f]{6}$/i.test(c.couleur || '')) err(id, `chapitre ${c.id} : titre ou couleur (#rrggbb) manquant`);
  }

  // questions
  const qcm = S.qcm || [], vf = S.vraiFaux || [], cartes = S.cartes || [], mini = S.miniQuiz || {};
  qcm.forEach((q, i) => verifierQuestion(id, q, `qcm[${i}]`, chapitres));
  for (const [cle, liste] of Object.entries(mini)) liste.forEach((q, i) => verifierQuestion(id, q, `miniQuiz.${cle}[${i}]`, chapitres, false));
  vf.forEach((v, i) => {
    if (!chapitres.has(v.ch)) err(id, `vraiFaux[${i}] : chapitre inconnu « ${v.ch} »`);
    if (!v.texte || typeof v.vrai !== 'boolean') err(id, `vraiFaux[${i}] : texte ou réponse (vrai: true/false) manquant`);
  });
  cartes.forEach((c, i) => {
    if (!chapitres.has(c.ch)) err(id, `cartes[${i}] : chapitre inconnu « ${c.ch} »`);
    if (!c.question || !c.reponse) err(id, `cartes[${i}] : question ou réponse vide`);
  });
  const doublons = qcm.map((q) => q.q + '§' + q.bonne);
  void egal;
  const vus = new Set();
  doublons.forEach((d, i) => { if (vus.has(d)) avert(id, `qcm[${i}] : question en double`); vus.add(d); });

  // comptes : aucune PERTE par rapport à l'original (au moment de la migration, ils sont identiques) ;
  // ajouter des questions est permis et simplement signalé.
  const nbMini = Object.values(mini).reduce((t, l) => t + l.length, 0);
  console.log(`    ${qcm.length} QCM` + (vf.length ? `, ${vf.length} Vrai/Faux` : '') + (cartes.length ? `, ${cartes.length} cartes` : '') +
    (nbMini ? `, ${nbMini} questions de mini-quiz dédiés` : '') + ` · ${S.chapitres.length} entrées de sommaire`);
  const a = ATTENDUS[id] || {};
  const auMoins = (quoi, n, attendu) => {
    if (attendu == null) return;
    if (n < attendu) err(id, `${quoi} : ${n} au lieu de ${attendu} (perte par rapport à l'original)`);
    else if (n > attendu) console.log(`    ℹ ${quoi} : ${n} (${n - attendu} de plus que l'original)`);
  };
  auMoins('QCM', qcm.length, a.qcm);
  auMoins('Vrai/Faux', vf.length, a.vraiFaux);
  auMoins('cartes', cartes.length, a.cartes);
  auMoins('mini-quiz dédiés', nbMini, a.miniQuiz);

  // référence figée de l'original (tools/reference/<id>.json) : absente pour un cours écrit directement ici
  const fRef = join(RACINE, 'tools', 'reference', id + '.json');
  const ref = existsSync(fRef) ? JSON.parse(readFileSync(fRef, 'utf8')) : null;
  if (!ref) avert(id, 'pas de référence tools/reference/' + id + '.json (normal pour un nouveau cours)');
  else {
    const parChapitre = (quoi, actuel, origine) => {
      for (const [ch, n] of Object.entries(origine)) {
        const m = actuel[ch] || 0;
        if (m < n) err(id, `${quoi} du chapitre ${ch} : ${m} au lieu de ${n} (perte par rapport à l'original)`);
      }
    };
    if (ref.qcm) parChapitre('QCM', compter(qcm), ref.qcm.parChapitre);
    if (ref.cartes) parChapitre('cartes', compter(cartes), ref.cartes.parChapitre);
    if (ref.vraiFaux) parChapitre('Vrai/Faux', compter(vf), ref.vraiFaux.parChapitre);
    if (ref.miniQuiz) for (const [cle, n] of Object.entries(ref.miniQuiz)) if ((mini[cle] || []).length < n) err(id, `mini-quiz ${cle} : ${(mini[cle] || []).length} au lieu de ${n}`);
  }

  // page HTML
  const fHtml = join(dossier, 'index.html');
  if (!existsSync(fHtml)) { err(id, 'index.html absent'); return; }
  const html = readFileSync(fHtml, 'utf8');
  const doc = parse(html);
  if (!doc.querySelector('meta[name="robots"][content="noindex, nofollow"]')) err(id, 'meta robots noindex, nofollow absente');
  if (/\son[a-z]+="/i.test(html)) err(id, 'gestionnaire d\'événement en ligne (onclick=…) : à mettre dans le JS');
  if (!doc.querySelector('body[data-page="synthese"]')) err(id, 'body[data-page="synthese"] manquant');

  const ids = new Set(doc.querySelectorAll('[id]').map((e) => e.getAttribute('id')));
  const sections = doc.querySelectorAll('main > section.chapitre').map((s) => s.getAttribute('id'));
  for (const s of sections) if (!chapitres.has(s)) err(id, `section #${s} sans entrée dans chapitres`);
  for (const c of chapitres) if (!sections.includes(c)) err(id, `chapitre ${c} sans <section class="chapitre" id="${c}">`);
  const vuIds = new Set();
  doc.querySelectorAll('[id]').forEach((e) => { const i = e.getAttribute('id'); if (vuIds.has(i)) err(id, `id en double : ${i}`); vuIds.add(i); });
  for (const lien of doc.querySelectorAll('a[href^="#"]')) {
    const cible = decodeURIComponent(lien.getAttribute('href').slice(1));
    if (cible && !ids.has(cible)) err(id, `lien interne cassé : #${cible}`);
  }

  // titres de l'original présents
  if (ref?.titres) {
    const titres = new Set(doc.querySelectorAll('h2, h3, h4').map((h) => norm(h.innerHTML.replace(/<span class="sn">[^<]*<\/span>/, ''))));
    for (const t of ref.titres) if (!titres.has(norm(t))) err(id, `titre de l'original introuvable : « ${t} »`);
  }
  if (ref?.svg != null) {
    const n = doc.querySelectorAll('svg').length;
    if (n < ref.svg) err(id, `${n} schémas SVG au lieu de ${ref.svg}`);
  }

  // marqueurs
  const TYPES = ['qcm', 'dedie', 'vf', 'cartes'];
  for (const m of doc.querySelectorAll('[data-mini-quiz]')) {
    const t = m.getAttribute('data-type') || 'qcm', ch = m.getAttribute('data-ch'), cle = m.getAttribute('data-cle');
    if (!TYPES.includes(t)) err(id, `data-mini-quiz : type inconnu « ${t} »`);
    if (ch && !chapitres.has(ch)) err(id, `data-mini-quiz : data-ch inconnu « ${ch} »`);
    if (t === 'qcm' && !qcm.some((q) => q.ch === ch)) err(id, `mini-quiz qcm sans question pour « ${ch} »`);
    if (t === 'dedie' && !mini[cle]) err(id, `mini-quiz dédié : clé « ${cle} » absente de miniQuiz`);
  }
  let images = 0;
  for (const m of doc.querySelectorAll('[data-exercices]')) {
    const p = /^(\d+)-(\d+)$/.exec(m.getAttribute('data-pages') || '');
    if (!p) { err(id, 'data-exercices : data-pages invalide'); continue; }
    for (let i = +p[1]; i <= +p[2]; i++) {
      images++;
      const f = join(dossier, 'exercices', `p-${String(i).padStart(2, '0')}.jpg`);
      if (!existsSync(f)) err(id, `image d'exercice absente : exercices/p-${String(i).padStart(2, '0')}.jpg`);
    }
  }
  if (a.images != null && images !== a.images) err(id, `${images} pages d'exercices référencées au lieu de ${a.images}`);
  if (S.math && !html.includes('\\(') && !JSON.stringify(S).includes('\\\\(')) avert(id, 'math: true mais aucune formule \\( \\) trouvée');
}

// règles globales
function verifierGlobal() {
  console.log('• site');
  const idx = readFileSync(join(RACINE, 'index.html'), 'utf8');
  if (!idx.includes('<meta name="robots" content="noindex, nofollow">')) err('accueil', 'meta robots absente');
  if (!existsSync(join(RACINE, '.nojekyll'))) err('site', '.nojekyll absent');
  if (!/Disallow:\s*\/\s*$/m.test(readFileSync(join(RACINE, 'robots.txt'), 'utf8'))) err('site', 'robots.txt doit contenir Disallow: /');
  for (const f of readdirSync(join(RACINE, 'assets', 'js'))) {
    const js = readFileSync(join(RACINE, 'assets', 'js', f), 'utf8');
    if (/\b(alert|confirm|prompt)\s*\(/.test(js)) err('site', `assets/js/${f} utilise alert/confirm/prompt`);
  }
  if (!existsSync(join(RACINE, 'assets', 'vendor', 'mathjax', 'tex-svg.js'))) err('site', 'MathJax absent (npm run vendor)');
}

const demandes = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const tous = readdirSync(join(RACINE, 'syntheses'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
verifierGlobal();
for (const id of demandes.length ? demandes : tous) verifierSynthese(id);
console.log(erreurs ? `\n✗ ${erreurs} erreur(s), ${avertissements} avertissement(s)` : `\n✓ Tout est conforme (${avertissements} avertissement(s))`);
process.exit(erreurs ? 1 : 0);
