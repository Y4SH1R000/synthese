// Lecture d'une synthèse (syntheses/<id>/data.js) depuis Node, dans un bac à sable.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function chargerSynthese(id) {
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(join(RACINE, 'syntheses', id, 'data.js'), 'utf8'), ctx, { filename: `syntheses/${id}/data.js` });
  return ctx.window.SYNTHESE;
}
