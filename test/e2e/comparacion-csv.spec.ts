import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('RF-63 · el CSV guarda los IDs A/B, las unidades y las fuentes del comparador', async ({page}) => {
  await page.goto('/#comparador');
  await page.getByRole('combobox', {name: 'Registro A'}).selectOption('FLEX-006');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', {name: 'Descargar CSV'}).click(),
  ]);
  expect(download.suggestedFilename()).toBe('pyros-FLEX-006-FLEX-005.csv');
  const csv = await readFile(await download.path(), 'utf8');
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toMatch(/Condiciones,[^\r\n]*FLEX-006,760,mmHg,[^\r\n]*ntrs\.nasa\.gov[^\r\n]*FLEX-005,760,mmHg/);
  expect(csv).toMatch(/Observaciones,[^\r\n]*FLEX-006,9\.6,s,[^\r\n]*FLEX-005,6\.34,s/);
  expect(csv).toContain('Apéndice A');
});
