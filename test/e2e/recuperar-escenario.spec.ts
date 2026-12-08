import { expect, test } from '@playwright/test';

test('RF-64 · el cuaderno recupera la plantilla, los valores, la nota y el ranking tras recargar', async ({page}) => {
  await page.goto('/#escenarios');
  const template = page.getByRole('combobox', {name: 'Plantilla'});
  const pressure = page.getByRole('spinbutton', {name: 'Presión (kPa)'});
  const oxygenWeight = page.locator('label.weight').filter({hasText: 'Oxígeno'}).getByRole('slider');
  const note = page.getByRole('textbox', {name: 'Nota sobre este escenario'});
  const results = page.locator('.rank-list');
  await template.selectOption('LUNA-EXPLORACION');
  await pressure.fill('88');
  await oxygenWeight.press('End');
  await note.fill('Comparar el escenario con los ensayos orbitales.');
  await expect(oxygenWeight).toHaveValue('5');
  const ranking = await results.innerText();
  await page.getByRole('button', {name: 'Guardar en cuaderno'}).click();
  await expect(page.locator('.scenario-panel').getByRole('status').filter({hasText: 'guardados en el cuaderno'})).toBeVisible();

  await page.goto('/#explorar');
  await page.reload();
  const item = page.locator('.session-list li').filter({hasText: 'Base lunar y rover presurizado'});
  await expect(item).toContainText('Comparar el escenario con los ensayos orbitales.');
  await item.getByRole('button', {name: 'Abrir escenario'}).click();
  await expect(page).toHaveURL(/#escenarios$/);
  await expect(template).toHaveValue('LUNA-EXPLORACION');
  await expect(pressure).toHaveValue('88');
  await expect(page.locator('.param').filter({has: pressure})).toContainText('SUPUESTO');
  await expect(oxygenWeight).toHaveValue('5');
  await expect(note).toHaveValue('Comparar el escenario con los ensayos orbitales.');
  await expect(results).toHaveText(ranking.replace(/\s+/g, ' ').trim(), {useInnerText: true});
  await page.getByRole('button', {name: 'Restaurar plantilla'}).click();
  await expect(pressure).toHaveValue('70.3');
});
