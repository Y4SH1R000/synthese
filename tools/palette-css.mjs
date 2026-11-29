// Régénère le bloc « PALETTE » de assets/css/synthese.css à partir de tools/lib/palette.mjs.
// Usage : node tools/palette-css.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cssPalette } from './lib/palette.mjs';

const fichier = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'css', 'synthese.css');
const css = readFileSync(fichier, 'utf8');
const debut = '/* PALETTE:DEBUT — bloc généré par `node tools/palette-css.mjs`, ne pas éditer à la main */';
const fin = '/* PALETTE:FIN */';
const i = css.indexOf(debut), j = css.indexOf(fin);
if (i < 0 || j < 0) throw new Error('Marqueurs PALETTE introuvables dans synthese.css');
const { clair, sombre } = cssPalette();
const bloc = `${debut}
/* En clair : couleurs d'origine des schémas. En sombre : nuance « miroir » (50↔950, 100↔900, 700→300…). */
:root{
  ${clair};
  --p-blanc:#fff;
}
:root[data-theme="dark"]{
  ${sombre};
  --p-blanc:var(--surface);
}
`;
writeFileSync(fichier, css.slice(0, i) + bloc + css.slice(j));
console.log('Palette régénérée dans synthese.css');
