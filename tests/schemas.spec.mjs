// Les textes des schémas SVG ne doivent pas déborder du cadre (rect, polygone…) qui les contient.
// Heuristique : pour chaque <text>, on prend la plus petite forme dont la boîte contient le centre du texte,
// puis on vérifie que la boîte du texte reste dans celle de la forme, avec une marge intérieure d'au moins
// MARGE unités SVG de chaque côté (un texte qui touche le bord du cadre est signalé).
import { test, expect } from '@playwright/test';
import { catalogue, url, surveiller } from './outils.mjs';

for (const c of catalogue()) {
  test(`${c.code} › les textes des schémas restent dans leur cadre`, async ({ page }) => {
    await surveiller(page);
    await page.goto(url(c.chemin));
    await page.evaluate(() => document.fonts.ready);
    const problemes = await page.evaluate(() => {
      const MARGE = 3, sortie = [];
      // les formules MathJax (mjx-container) sont aussi des SVG : on ne contrôle que les schémas
      [...document.querySelectorAll('main svg')].filter((svg) => !svg.closest('mjx-container')).forEach((svg, n) => {
        const nom = svg.getAttribute('aria-label') || `schéma n°${n + 1}`;
        const formes = [...svg.querySelectorAll('rect, polygon, ellipse, circle')].map((f) => ({ f, b: f.getBBox() }))
          .filter(({ b }) => b.width > 0 && b.height > 0);
        svg.querySelectorAll('text').forEach((t) => {
          const tb = t.getBBox();
          if (!tb.width || !t.textContent.trim()) return;
          const cx = tb.x + tb.width / 2, cy = tb.y + tb.height / 2;
          const cadres = formes.filter(({ b }) => cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height);
          if (!cadres.length) return;
          const { b } = cadres.reduce((a, x) => (a.b.width * a.b.height <= x.b.width * x.b.height ? a : x));
          const deborde = Math.max(b.x - tb.x, tb.x + tb.width - (b.x + b.width));
          if (deborde > -MARGE) sortie.push(`${nom} : « ${t.textContent.trim()} » ${deborde > 0 ? 'déborde de ' + deborde.toFixed(1) : 'touche le bord (marge ' + (-deborde).toFixed(1) + ')'}`);
        });
      });
      return sortie;
    });
    expect(problemes).toEqual([]);
  });
}
