// Outils communs aux tests Playwright.
import { readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

export const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CAPTURES = join(RACINE, 'tests', 'captures');
mkdirSync(CAPTURES, { recursive: true });

export const url = (chemin) => pathToFileURL(join(RACINE, chemin)).href;

export function catalogue() {
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(join(RACINE, 'catalogue.js'), 'utf8'), ctx);
  return ctx.window.CATALOGUE;
}
export function synthese(id) {
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(join(RACINE, 'syntheses', id, 'data.js'), 'utf8'), ctx);
  return ctx.window.SYNTHESE;
}

/**
 * Prépare une page : collecte les erreurs console / exceptions et bloque toute requête réseau
 * (le site doit marcher hors ligne en file://). Renvoie { erreurs, externes }.
 */
export async function surveiller(page) {
  const suivi = { erreurs: [], externes: [] };
  page.on('console', (m) => { if (m.type() === 'error') suivi.erreurs.push(m.text()); });
  page.on('pageerror', (e) => suivi.erreurs.push(String(e)));
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('file:') || u.startsWith('data:')) return route.continue();
    suivi.externes.push(u);
    return route.abort();
  });
  return suivi;
}
