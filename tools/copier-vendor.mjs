// Copie les ressources tierces depuis node_modules vers assets/ (à relancer après `npm install`
// si on change de version). Le site publié n'utilise que les copies dans assets/.
//   - polices (woff2 variables, sous-ensembles utiles seulement) → assets/fonts/
//   - MathJax 3 (sortie SVG) + extensions TeX chargées à la demande → assets/vendor/mathjax/
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(racine, 'node_modules');

const polices = {
  // paquet @fontsource-variable/…  →  fichiers à garder
  inter: ['inter-latin-wght-normal', 'inter-latin-ext-wght-normal', 'inter-greek-wght-normal', 'inter-latin-wght-italic'],
  fraunces: ['fraunces-latin-opsz-normal'],
  'jetbrains-mono': ['jetbrains-mono-latin-wght-normal', 'jetbrains-mono-latin-wght-italic', 'jetbrains-mono-greek-wght-normal'],
  caveat: ['caveat-latin-wght-normal'],
  // schémas d'INFO-F102 : dessinés pour Nunito (Inter, plus large, ferait déborder les textes)
  nunito: ['nunito-latin-wght-normal'],
};

const dossierPolices = join(racine, 'assets', 'fonts');
mkdirSync(dossierPolices, { recursive: true });
for (const [paquet, fichiers] of Object.entries(polices)) {
  for (const f of fichiers) {
    const src = join(nm, '@fontsource-variable', paquet, 'files', f + '.woff2');
    if (!existsSync(src)) throw new Error('Police introuvable : ' + src);
    cpSync(src, join(dossierPolices, f + '.woff2'));
  }
  cpSync(join(nm, '@fontsource-variable', paquet, 'LICENSE'), join(dossierPolices, 'LICENSE-' + paquet + '.txt'));
}

const mj = join(nm, 'mathjax', 'es5');
const dossierMJ = join(racine, 'assets', 'vendor', 'mathjax');
rmSync(dossierMJ, { recursive: true, force: true });
mkdirSync(join(dossierMJ, 'input', 'tex'), { recursive: true });
cpSync(join(mj, 'tex-svg.js'), join(dossierMJ, 'tex-svg.js'));
cpSync(join(mj, 'input', 'tex', 'extensions'), join(dossierMJ, 'input', 'tex', 'extensions'), { recursive: true });
cpSync(join(nm, 'mathjax', 'LICENSE'), join(dossierMJ, 'LICENSE.txt'));

console.log('Polices et MathJax copiés dans assets/.');
