// Génère catalogue.js (cartes de l'accueil) à partir de syntheses/*/data.js.
//   node tools/catalogue.mjs             → réécrit catalogue.js
//   node tools/catalogue.mjs --verifier  → échoue si catalogue.js n'est pas à jour (utilisé par `npm run check`)
// Date de mise à jour = date du dernier commit qui touche le dossier de la synthèse
// (ou la date du jour si le dossier contient des modifications non commitées).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chargerSynthese } from './lib/synthese.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const verifier = process.argv.includes('--verifier');

function git(args) {
  try { return execFileSync('git', args, { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; }
}
const aujourdhui = () => new Date().toISOString().slice(0, 10);
function dateMaj(id) {
  const dossier = `syntheses/${id}`;
  if (git(['status', '--porcelain', '--', dossier])) return aujourdhui();
  return git(['log', '-1', '--format=%cs', '--', dossier]) || aujourdhui();
}

const ids = readdirSync(join(RACINE, 'syntheses'), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(RACINE, 'syntheses', d.name, 'data.js'))).map((d) => d.name);

const cartes = ids.map((id) => {
  const s = chargerSynthese(id);
  const autres = [];
  if (s.vraiFaux?.length) autres.push({ n: s.vraiFaux.length, libelle: 'Vrai/Faux' });
  if (s.cartes?.length) autres.push({ n: s.cartes.length, libelle: 'cartes' });
  const mini = Object.values(s.miniQuiz || {}).reduce((t, l) => t + l.length, 0);
  if (mini) autres.push({ n: mini, libelle: 'questions de mini-quiz' });
  const c = {
    id, code: s.code, titre: s.titre, accent: s.accent,
    chapitres: s.chapitres.filter((ch) => !ch.type).length,
    qcm: (s.qcm || []).length,
    autres,
    chemin: `syntheses/${id}/index.html`,
  };
  if (s.nomChapitres) c.libelleChapitres = s.nomChapitres;
  if (s.motsCles) c.motsCles = s.motsCles;
  return c;
}).sort((a, b) => a.code.localeCompare(b.code));

// en mode vérification, on ignore les dates (elles changent au commit) et on compare le reste
const ancien = existsSync(join(RACINE, 'catalogue.js')) ? readFileSync(join(RACINE, 'catalogue.js'), 'utf8') : '';
const datesAnciennes = Object.fromEntries([...ancien.matchAll(/"id":"([^"]+)"[^\n]*"maj":"([^"]+)"/g)].map((m) => [m[1], m[2]]));
cartes.forEach((c) => { c.maj = verifier ? (datesAnciennes[c.id] || '') : dateMaj(c.id); });

const contenu = `// Catalogue des synthèses affichées sur l'accueil — GÉNÉRÉ par \`node tools/catalogue.mjs\`, ne pas éditer.\n` +
  `window.CATALOGUE = [\n${cartes.map((c) => '  ' + JSON.stringify(c)).join(',\n')}\n];\n`;

if (verifier) {
  if (contenu !== ancien) { console.error('✗ catalogue.js n\'est pas à jour : lance `node tools/catalogue.mjs`.'); process.exit(1); }
  console.log('✓ catalogue.js à jour');
} else {
  writeFileSync(join(RACINE, 'catalogue.js'), contenu);
  console.log(`catalogue.js : ${cartes.length} synthèse(s).`);
}
