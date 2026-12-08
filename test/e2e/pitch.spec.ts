import { expect, test } from '@playwright/test';

test('RF-61 · guía de cinco pasos con teclado, datos, simulación y fuentes', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  const start = page.getByRole('button', {name: 'Recorrido de 90 segundos'});
  await start.focus();
  await start.press('Enter');
  await expect(page).toHaveURL(/#pitch$/);
  const main = page.getByRole('main');
  const title = main.getByRole('heading', {level: 2});
  const progress = main.locator('[aria-current="step"]');

  await expect(title).toHaveText('Un dato de la NASA');
  await expect(title).toBeFocused();
  await expect(progress).toHaveText('NASA');
  await expect(main.getByRole('link', {name: 'Fuente NASA'})).toHaveAttribute('href', /^https:\/\//);
  await title.press('ArrowRight');
  await expect(title).toHaveText('Compara dos corridas');
  await expect(main.getByRole('table')).toContainText('FLEX-005');
  await expect(main.getByRole('table')).toContainText('FLEX-006');

  await title.press('ArrowRight');
  await expect(title).toHaveText('Cambia la gravedad');
  await expect(main.getByRole('img', {name: /Tierra/})).toBeVisible();
  await expect(main.getByRole('img', {name: /Microgravedad/})).toBeVisible();
  await title.press('ArrowRight');
  await expect(title).toHaveText('Pregunta a Pyro');
  await expect(main.getByRole('link', {name: /^Fuente:/}).first()).toHaveAttribute('href', /^https:\/\//);
  await title.press('ArrowRight');
  await expect(title).toHaveText('Qué podemos concluir');
  await expect(main).toContainText('Modelo educativo simplificado');
  await title.press('ArrowLeft');
  await expect(title).toHaveText('Pregunta a Pyro');
  await main.getByRole('button', {name: 'Siguiente'}).click();
  await main.getByRole('button', {name: 'Volver al inicio del recorrido'}).click();
  await expect(title).toHaveText('Un dato de la NASA');

  await page.reload();
  await expect(title).toBeFocused();
  await page.getByRole('link', {name: 'Saltar al contenido'}).press('Enter');
  await expect(main).toBeFocused();
  await expect(page).toHaveURL(/#pitch$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
