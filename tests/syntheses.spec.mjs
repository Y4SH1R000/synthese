// Tests de chaque synthèse du catalogue + de l'accueil. Lancer : npx playwright test
// Les captures d'écran sont écrites dans tests/captures/.
import { test, expect } from '@playwright/test';
import { join } from 'node:path';
import { catalogue, synthese, url, surveiller, CAPTURES } from './outils.mjs';

async function attendreMaths(page, S) {
  if (S.math) await page.waitForFunction(() => window.MathJax && window.MathJax.startup && window.MathJax.startup.promise, null, { timeout: 20000 })
    .then(() => page.evaluate(() => window.MathJax.startup.promise));
}

for (const c of catalogue()) {
  const S = synthese(c.id);
  const chapitresQcm = [...new Set(S.qcm.map((q) => q.ch))].sort();

  test.describe(`${c.code}`, () => {
    test('se charge sans erreur, hors ligne, avec un sommaire complet', async ({ page }) => {
      const suivi = await surveiller(page);
      await page.goto(url(c.chemin));
      await expect(page.locator('.toc .toc-partie')).toHaveCount(S.chapitres.length);
      await expect(page.locator('.barre-retour')).toHaveAttribute('href', /index\.html$/);
      await attendreMaths(page, S);
      await page.waitForTimeout(300);
      expect(suivi.erreurs, 'erreurs console').toEqual([]);
      expect(suivi.externes, 'requêtes réseau').toEqual([]);
    });

    test('QCM de 10 questions avec tous les chapitres, puis correction', async ({ page }) => {
      const suivi = await surveiller(page);
      await page.goto(url(c.chemin));
      const qcm = page.locator('.qcm');
      await qcm.locator('[data-tout="1"]').click();
      await qcm.locator('input[type="number"]').fill('10');
      await qcm.locator('.qcm-lancer').click();
      const attendu = Math.max(10, chapitresQcm.length);
      const questions = qcm.locator('.qcm-run .question');
      await expect(questions).toHaveCount(attendu);
      const presents = await questions.evaluateAll((els) => [...new Set(els.map((e) => e.dataset.ch))].sort());
      expect(presents, 'chaque chapitre coché est représenté').toEqual(chapitresQcm);

      // 1er clic sans réponse : avertissement + questions encadrées
      await qcm.locator('.qcm-barre .btn').click();
      await expect(qcm.locator('.qcm-message')).toBeVisible();
      await expect(qcm.locator('.question.manquante')).toHaveCount(attendu);

      // on répond à tout (1re option), puis correction
      for (const q of await questions.all()) await q.locator('.option').first().click();
      await expect(qcm.locator('.question.manquante')).toHaveCount(0);
      await qcm.locator('.qcm-barre .btn').click();
      await expect(qcm.locator('.qcm-resultat')).toBeVisible();
      await expect(qcm.locator('.qcm-run .retour:visible')).toHaveCount(attendu);
      const justes = await qcm.locator('.qcm-run .retour.juste').count();
      await expect(qcm.locator('.score-grand')).toContainText(`${justes} / ${attendu}`);
      await qcm.locator('[data-f="erreurs"]').click();
      await expect(qcm.locator('.qcm-run .question:visible')).toHaveCount(attendu - justes);
      await qcm.locator('[data-f="toutes"]').click();
      await page.screenshot({ path: join(CAPTURES, `${c.id}-qcm-resultat.png`) });
      expect(suivi.erreurs).toEqual([]);
    });

    test('les mini-quiz s\'ouvrent et se corrigent', async ({ page }) => {
      const suivi = await surveiller(page);
      await page.goto(url(c.chemin));
      const blocs = page.locator('.mini-quiz');
      const n = await blocs.count();
      test.skip(n === 0, 'pas de mini-quiz');
      for (let i = 0; i < n; i++) {
        const b = blocs.nth(i), tete = b.locator('.mq-tete');
        await expect(tete).toHaveAttribute('aria-expanded', 'false');
        await tete.click();
        await expect(tete).toHaveAttribute('aria-expanded', 'true');
        const corps = b.locator('.mq-corps');
        if (await corps.locator('.option').count()) {
          await corps.locator('.question').first().locator('.option').first().click();
          await expect(corps.locator('.retour').first()).toBeVisible();
        } else if (await corps.locator('.vf-item').count()) {
          await corps.locator('.vf-item').first().locator('[data-v="1"]').click();
          await expect(corps.locator('.vf-item .retour').first()).toBeVisible();
        } else {
          await corps.locator('.carte button').first().click();
          await expect(corps.locator('.carte-r').first()).toBeVisible();
        }
      }
      expect(suivi.erreurs).toEqual([]);
    });

    test('composants propres au cours (formules, mini-labo, exercices)', async ({ page }) => {
      const suivi = await surveiller(page);
      await page.goto(url(c.chemin));
      const fiches = page.locator('[data-revision-formules]');
      const labo = page.locator('.tool .out');
      const exos = page.locator('.exercices');
      test.skip(!(await fiches.count()) && !(await labo.count()) && !(await exos.count()), 'aucun composant spécifique');
      if (await fiches.count()) {
        await page.locator('.revision-barre .btn').first().click();
        await expect(fiches.first()).toHaveClass(/recall/);
        const eq = fiches.first().locator('.feq').first();
        await eq.click();
        await expect(fiches.first().locator('.fcard').first()).toHaveClass(/shown/);
        await expect(page.locator('.revision-compte')).toContainText('1 /');
      }
      if (await labo.count()) {
        // chaque calculateur affiche un résultat dès le chargement, et recalcule à la saisie
        for (const o of await labo.all()) await expect(o).not.toBeEmpty();
        await page.locator('#p-p').fill('0.1');
        await expect(page.locator('#p-out')).toContainText('10 pc');
      }
      if (await exos.count()) {
        const bloc = exos.first();
        await bloc.locator('button').click();
        const img = bloc.locator('img').first();
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
        expect(await page.locator('.exercices img').count()).toBeGreaterThan(0);
      }
      expect(suivi.erreurs).toEqual([]);
    });

    test('mobile 390 px : pas de débordement, tiroir du sommaire', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await surveiller(page);
      await page.goto(url(c.chemin));
      const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(largeur, 'largeur de la page').toBeLessThanOrEqual(390);
      await page.screenshot({ path: join(CAPTURES, `${c.id}-mobile.png`) });
      const btn = page.locator('.btn-sommaire');
      await expect(btn).toBeVisible();
      await btn.click();
      await expect(page.locator('.toc')).toHaveClass(/ouvert/);
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
      await page.waitForTimeout(350); // fin de l'animation du tiroir
      await page.screenshot({ path: join(CAPTURES, `${c.id}-mobile-sommaire.png`) });
      await page.locator('.toc .toc-partie > a').nth(1).click();
      await expect(page.locator('.toc')).not.toHaveClass(/ouvert/);
    });

    test('mode clair et mode sombre (captures)', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' });
      await surveiller(page);
      await page.goto(url(c.chemin));
      await attendreMaths(page, S);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await page.screenshot({ path: join(CAPTURES, `${c.id}-clair.png`) });
      await page.locator('.barre [data-action="theme"]').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      const premier = S.chapitres.find((ch) => !ch.type);
      await page.locator('#' + premier.id).scrollIntoViewIfNeeded();
      await page.evaluate((id) => document.getElementById(id).scrollIntoView(), premier.id);
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(CAPTURES, `${c.id}-sombre.png`) });
      // le choix est mémorisé
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });
  });
}

test.describe('Accueil', () => {
  test('cartes, filtre et dernière synthèse ouverte', async ({ page }) => {
    const cat = catalogue();
    const suivi = await surveiller(page);
    await page.goto(url('index.html'));
    await expect(page.locator('.carte-cours')).toHaveCount(cat.length);
    await page.screenshot({ path: join(CAPTURES, 'accueil.png'), fullPage: true });
    const champ = page.locator('.recherche input');
    await champ.fill('zzz-introuvable');
    await expect(page.locator('.aucun-resultat')).toBeVisible();
    await champ.fill(cat[0].code.toLowerCase());
    await expect(page.locator('.grille-cours li:visible')).toHaveCount(cat.filter((c) => c.code === cat[0].code).length);
    // ouvrir une synthèse, revenir : elle est proposée en « Reprendre »
    await champ.fill('');
    await page.locator('.carte-cours').first().click();
    await page.locator('.barre-retour').click();
    await expect(page.locator('.reprendre')).toBeVisible();
    await expect(page.locator('.reprendre')).toContainText(cat[0].code);
    expect(suivi.erreurs).toEqual([]);
    expect(suivi.externes).toEqual([]);
  });

  test('accueil mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url('index.html'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: join(CAPTURES, 'accueil-mobile.png'), fullPage: true });
  });
});
