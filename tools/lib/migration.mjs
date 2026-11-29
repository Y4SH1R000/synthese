// Outils partagés par les scripts de migration (tools/migration/*.mjs).
// Ces scripts transforment une page d'origine (sources/*.html, non publiée) en
// syntheses/<id>/{index.html, data.js} + tools/reference/<id>.json. Ils ne servent qu'une fois.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { nomPalette } from './palette.mjs';

export const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function lireSource(id) {
  const f = join(RACINE, 'sources', id + '.html');
  if (!existsSync(f)) throw new Error(`Source introuvable : ${f} (le dossier sources/ n'est pas versionné)`);
  return readFileSync(f, 'utf8');
}

/** Évalue un littéral JavaScript (tableau/objet) extrait d'une page d'origine, dans un bac à sable. */
export function evaluer(code) {
  return vm.runInNewContext('(' + code + ')', Object.create(null), { timeout: 2000 });
}

/** Extrait le littéral qui suit `const NOM=` (ou var/let) en équilibrant crochets et accolades, chaînes comprises. */
export function extraireLitteral(src, nom) {
  const m = new RegExp(`(?:const|let|var)\\s+${nom}\\s*=\\s*`).exec(src);
  if (!m) throw new Error('Littéral introuvable : ' + nom);
  let i = m.index + m[0].length;
  const ouvrant = src[i];
  const fermant = { '[': ']', '{': '}' }[ouvrant];
  if (!fermant) throw new Error(`${nom} ne commence pas par [ ou {`);
  let prof = 0, chaine = null;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (chaine) {
      if (c === '\\') { j++; continue; }
      if (c === chaine) chaine = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { chaine = c; continue; }
    if (c === '/' && src[j + 1] === '/') { j = src.indexOf('\n', j); continue; }
    if (c === '/' && src[j + 1] === '*') { j = src.indexOf('*/', j) + 1; continue; }
    if (c === '[' || c === '{') prof++;
    else if (c === ']' || c === '}') { prof--; if (prof === 0) return src.slice(i, j + 1); }
  }
  throw new Error('Littéral non fermé : ' + nom);
}

/** Texte brut d'un fragment HTML (entités courantes décodées, espaces normalisés). */
export function texte(html) {
  return html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

/* ---------- Couleurs → variables de palette ---------- */
const rapportCouleurs = new Map();
function versVar(hex) {
  if (/^#(fff|ffffff)$/i.test(hex)) return '#fff'; // le blanc reste blanc (texte sur fond coloré)
  // seules les couleurs EXACTEMENT dans la palette sont converties : les autres (dégradés de température,
  // Soleil…) gardent leur valeur d'origine, identique en clair et en sombre
  const r = nomPalette(hex, 0);
  if (!r) { rapportCouleurs.set(hex, (rapportCouleurs.get(hex) || 0) + 1); return hex; }
  if (!r.exact) rapportCouleurs.set(`${hex}≈${r.nom}`, (rapportCouleurs.get(`${hex}≈${r.nom}`) || 0) + 1);
  return `var(--p-${r.nom})`;
}
export function couleursNonConverties() { return [...rapportCouleurs.entries()]; }

/** Remplace les couleurs hexadécimales d'une déclaration CSS en ligne par des variables de palette. */
function convertirStyle(style) {
  return style.replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g, (h) => versVar(h));
}

/**
 * Convertit les couleurs d'un fragment HTML :
 *  - attributs style="…" (partout) ;
 *  - attributs SVG fill / stroke / stop-color → déplacés dans style (var() n'est pas permis dans un attribut de présentation).
 * Le blanc reste blanc sur du texte SVG (texte sur fond coloré) mais devient var(--p-blanc) pour les fonds.
 */
export function convertirCouleurs(html) {
  // 1) dans les SVG : réécrire chaque balise
  html = html.replace(/<svg\b[\s\S]*?<\/svg>/g, (svg) => svg.replace(/<([a-zA-Z]+)(\s[^<>]*?)?(\/?)>/g, (tout, tag, attrs = '', fin) => {
    if (!attrs) return tout;
    let style = '';
    const m = /\sstyle="([^"]*)"/.exec(attrs);
    if (m) { style = m[1]; attrs = attrs.replace(m[0], ''); }
    attrs = attrs.replace(/\s(fill|stroke|stop-color)="(#[0-9a-fA-F]{3,6})"/g, (_, prop, hex) => {
      const blanc = /^#(fff|ffffff)$/i.test(hex);
      let val;
      if (blanc) val = (tag === 'text' || tag === 'tspan' || prop === 'stroke') ? '#fff' : 'var(--p-blanc)';
      else val = versVar(hex);
      style += (style && !style.trim().endsWith(';') ? ';' : '') + `${prop}:${val}`;
      return '';
    });
    if (style) style = convertirStyle(style);
    return `<${tag}${attrs}${style ? ` style="${style}"` : ''}${fin}>`;
  }));
  // 2) styles en ligne hors SVG (et restes dans les SVG)
  html = html.replace(/\sstyle="([^"]*)"/g, (_, s) => ` style="${convertirStyle(s)}"`);
  return html;
}

/**
 * Police des SVG : on garde la police d'origine (les cadres ont été dimensionnés pour elle, une police
 * plus large ferait déborder les textes), hébergée dans assets/fonts, avec un repli.
 */
export function policesSvg(html) {
  return html
    .replace(/font-family="Nunito, sans-serif"/g, 'font-family="Nunito, Inter, system-ui, sans-serif"')
    .replace(/font-family="JetBrains Mono, monospace"/g, 'font-family="JetBrains Mono, Consolas, monospace"');
}

/** Renomme les ids et met à jour toutes les ancres internes (#…). `table` : ancien id → nouvel id. */
export function renommerIds(html, table) {
  const nouveau = (id) => table[id] ?? id;
  return html
    .replace(/\sid="([^"]+)"/g, (_, id) => ` id="${nouveau(id)}"`)
    .replace(/\shref="#([^"]+)"/g, (_, id) => ` href="#${nouveau(id)}"`);
}

/* ---------- Écriture des fichiers ---------- */
function verifierEcrasement(fichier, forcer) {
  if (existsSync(fichier) && !forcer) throw new Error(`${fichier} existe déjà : relance avec --force pour l'écraser (le contenu modifié à la main serait perdu).`);
}

/** Écrit data.js : une entrée par ligne pour des diffs lisibles. */
export function ecrireData(id, meta, tableaux, forcer) {
  const dossier = join(RACINE, 'syntheses', id);
  mkdirSync(dossier, { recursive: true });
  const fichier = join(dossier, 'data.js');
  verifierEcrasement(fichier, forcer);
  const j = (v) => JSON.stringify(v);
  let out = `// Données de la synthèse ${meta.code} — chargées par index.html avant assets/js/engine.js.\n` +
    `// Format décrit dans docs/specs/SPEC.md (§ Modèle de données). Généré à la migration, puis édité à la main.\n` +
    `window.SYNTHESE = {\n`;
  for (const [k, v] of Object.entries(meta)) {
    if (k === 'chapitres') {
      out += `  chapitres: [\n${v.map((c) => '    ' + j(c)).join(',\n')}\n  ],\n`;
    } else out += `  ${k}: ${j(v)},\n`;
  }
  for (const [k, liste] of Object.entries(tableaux)) {
    if (Array.isArray(liste)) out += `  ${k}: [\n${liste.map((x) => '    ' + j(x)).join(',\n')}\n  ],\n`;
    else {
      out += `  ${k}: {\n` + Object.entries(liste).map(([cle, qs]) => `    ${j(cle)}: [\n${qs.map((x) => '      ' + j(x)).join(',\n')}\n    ]`).join(',\n') + '\n  },\n';
    }
  }
  out = out.replace(/,\n$/, '\n') + '};\n';
  writeFileSync(fichier, out);
  return fichier;
}

export function ecrireIndex(id, { titrePage, corps, scripts = [] }, forcer) {
  const fichier = join(RACINE, 'syntheses', id, 'index.html');
  verifierEcrasement(fichier, forcer);
  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${titrePage}</title>
<link rel="stylesheet" href="../../assets/css/synthese.css">
<script src="data.js"></script>
${scripts.map((s) => `<script src="${s}"></script>\n`).join('')}<script src="../../assets/js/engine.js"></script>
</head>
<body data-page="synthese">
<main id="contenu">
${corps.trim()}
</main>
</body>
</html>
`;
  writeFileSync(fichier, html);
  return fichier;
}

/** Référence figée de l'original (comptes et titres) : permet de vérifier la migration sans sources/. */
export function ecrireReference(id, ref) {
  const dossier = join(RACINE, 'tools', 'reference');
  mkdirSync(dossier, { recursive: true });
  const fichier = join(dossier, id + '.json');
  writeFileSync(fichier, JSON.stringify(ref, null, 2) + '\n');
  return fichier;
}

export function compterPar(liste, cle = 'ch') {
  const r = {};
  for (const x of liste) r[x[cle]] = (r[x[cle]] || 0) + 1;
  return r;
}
