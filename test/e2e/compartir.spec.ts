import { expect, test } from '@playwright/test';

test('RF-62 · un enlace restaura el orden A/B incluso con otro par local', async ({page, browser}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {value: {writeText: () => Promise.reject(new Error('sin permiso'))}});
  });
  const a = page.getByRole('combobox', {name: 'Registro A'});
  const b = page.getByRole('combobox', {name: 'Registro B'});
  await page.goto('/#comparador');
  await page.getByRole('button', {name: 'Guardar comparación'}).click();
  await expect(page.getByText('Comparación guardada en tu cuaderno.')).toBeVisible();
  await a.selectOption('FLEX-006');
  await page.getByRole('button', {name: 'Compartir comparación'}).click();
  const dialog = page.getByRole('dialog', {name: 'Compartir comparación'});
  const link = dialog.getByRole('textbox', {name: 'Enlace de la comparación'});
  const href = await link.inputValue();
  expect(new URL(href).search).toBe('');
  expect(new URL(href).hash).toBe('#comparador/FLEX-006/FLEX-005');
  await dialog.getByRole('button', {name: 'Copiar enlace'}).click();
  await expect(dialog.getByRole('status')).toContainText('Copia el enlace seleccionado');
  await expect(link).toBeFocused();
  expect(await link.evaluate(node => (node as HTMLInputElement).selectionEnd)).toBe(href.length);

  const guest = await browser.newPage();
  try {
    await guest.goto(href);
    await expect(guest.getByRole('combobox', {name: 'Registro A'})).toHaveValue('FLEX-006');
    await expect(guest.getByRole('combobox', {name: 'Registro B'})).toHaveValue('FLEX-005');
  } finally { await guest.close(); }

  await page.goto(href);
  await expect(a).toHaveValue('FLEX-006');
  await page.reload();
  await expect(a).toHaveValue('FLEX-006');
  await expect(b).toHaveValue('FLEX-005');
  await b.selectOption('FLEX-006');
  await expect(page).toHaveURL(/#comparador\/FLEX-005\/FLEX-006$/);
  await page.goto('/#comparador/FLEX-005/DESCONOCIDO');
  await expect(page.getByText(/El enlace de comparación no es válido/)).toBeVisible();
  await expect(a).toHaveValue('FLEX-005');
});
