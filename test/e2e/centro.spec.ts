/** RF-32 a RF-36 · Centro de inteligencia SI en el build estático (sin la API de PYROS). */
import { test, expect, type Page } from '@playwright/test';

async function openCentro(page: Page) {
  await page.addInitScript(() => localStorage.setItem('pyros-pyro', JSON.stringify({hidden: false, voice: false, still: true, seen: ['tip-centro']})));
  await page.goto('/');
  await page.getByRole('navigation', {name: 'Módulos'}).getByRole('button', {name: 'Análisis SI', exact: true}).click();
  await expect(page.getByRole('heading', {name: 'Comprende los hallazgos'})).toBeVisible();
}
const header = (page: Page) => page.locator('section:has(#centro-tabla) thead th');

test('RF-32/RF-33/RF-35 · filtrar un programa coordina tabla, gráficas, comparables, clasificaciones y resumen', async ({page}) => {
  await openCentro(page);
  await expect(page.locator('.centro-status')).toContainText('20 archivos ingeridos');
  await expect(header(page)).toHaveCount(7);
  await page.getByLabel(/^Programa/).selectOption('FLEX');
  await expect(header(page)).toHaveText(['Variable', 'FLEX-005', 'FLEX-006']);
  // La tabla experimental original de PSI-69 (FLEX), ingerida con su sha256, se grafica sin servidor.
  await expect(page.getByRole('img', {name: /PSI-69: Burning rate frente a O initial ambient composition/})).toBeVisible();
  await expect(page.locator('.centro-psi')).toContainText('Sin graficar porque la fuente mezcla números');
  const fuente = page.locator('section:has(#centro-tabla) a.cite').first();
  await expect(fuente).toHaveAttribute('href', /ntrs\.nasa\.gov/);
  await expect(page.getByRole('img', {name: /Diámetro de gota al cuadrado/})).toBeVisible();
  await expect(page.locator('.d2-block')).toContainText('publicada 9.6 s');
  await expect(page.locator('.groups')).toContainText('FLEX-005 · FLEX-006');
  await expect(page.locator('#rk-sim')).toContainText('Similitud');
  await expect(page.locator('#rk-cov')).toContainText('Cobertura de la evidencia');
  await expect(page.locator('#rk-risk')).toContainText('Riesgo: no disponible');
  const summary = page.locator('.claims.summary');
  await expect(summary).toContainText('Ley d² con K publicado: FLEX-006');
  await expect(summary.locator('li').filter({hasText: 'Tiempo de combustión'}).locator('a').first()).toHaveAttribute('href', /ntrs/);
  await expect(page.locator('.centro-si')).toContainText('Sin servidor de PYROS');
});

test('RF-32/RF-33 · un programa sin corridas grafica solo su tabla PSI publicada y muestra qué falta', async ({page}) => {
  await openCentro(page);
  await page.getByLabel(/^Programa/).selectOption('ACME');
  await expect(page.locator('.centro-filters')).toContainText('El programa ACME no tiene corridas');
  await expect(page.locator('section:has(#centro-graficas) .chart')).toHaveCount(0);
  const psi = page.locator('.centro-psi');
  await expect(psi).toContainText('PSI-10 · tabla experimental');
  await expect(psi).toContainText('DATO PUBLICADO');
  await expect(psi.getByRole('link', {name: /PSI-10/}).first()).toHaveAttribute('href', /psi\.nasa\.gov\/physci\/repo\/data\/investigations\/PSI-10$/);
  await expect(psi.locator('.status-integrado').first()).toBeVisible();
  await expect(psi.locator('.status-pendiente').first()).toBeVisible();
  await expect(page.locator('#rk-risk')).toContainText('no disponible');
});

test('RF-32/RF-33 · desmarcar una corrida actualiza la tabla y los ensayos comparables', async ({page}) => {
  await openCentro(page);
  await page.getByLabel(/^Combustible o material/).selectOption('SIBAL');
  await expect(header(page)).toHaveText(['Variable', 'SAFFIRE-I-1', 'SAFFIRE-III-1', 'SAFFIRE-IV-1']);
  await expect(page.locator('.singles')).toContainText('SAFFIRE-IV-1');
  await page.locator('.centro-filters').getByRole('checkbox').nth(2).uncheck();
  await expect(header(page)).toHaveText(['Variable', 'SAFFIRE-I-1', 'SAFFIRE-III-1']);
  await expect(page.locator('.groups')).toContainText('SAFFIRE-I-1 · SAFFIRE-III-1');
  await expect(page.locator('.singles')).toHaveCount(0);
  await page.locator('section:has(#centro-graficas)').getByLabel('Eje Y').selectOption('maxLength');
  await expect(page.locator('.centro-psi')).toContainText(/PSI-(98|99|100) · tabla experimental/);
  await expect(page.getByRole('img', {name: /Longitud máxima de llama frente a Velocidad de aire/})).toBeVisible();
});

test('RF-36 · la escena 3D compara dos corridas lado a lado, rotuladas como no validadas', async ({page}, info) => {
  test.skip(info.project.name !== 'escritorio', 'dos escenas 3D con renderizado por software: basta un proyecto');
  test.setTimeout(120_000);
  // Con movimiento reducido las escenas se pausan y solo redibujan bajo demanda: dos escenas animadas con
  // renderizado por software saturan el hilo principal del navegador de prueba.
  await page.emulateMedia({reducedMotion: 'reduce'});
  await openCentro(page);
  await page.getByLabel(/^Programa/).selectOption('FLEX');
  await expect(page.locator('.centro-3d .lab3d')).toHaveCount(0);
  await page.getByRole('button', {name: 'Lado a lado'}).click();
  await expect(page.getByRole('heading', {name: 'Escena A · FLEX-005'})).toBeVisible({timeout: 60_000});
  await expect(page.getByRole('heading', {name: 'Escena B · FLEX-006'})).toBeVisible({timeout: 60_000});
  await expect(page.locator('.scene-pair .mode-off')).toHaveCount(2);
  await expect(page.locator('.scene-pair .mode-off').first()).toContainText('validada');
  await page.getByRole('combobox', {name: 'Escena B', exact: true}).selectOption('FLEX-005');
  // Elegir en B la corrida de A intercambia las dos escenas.
  await expect(page.getByRole('heading', {name: 'Escena B · FLEX-005'})).toBeVisible({timeout: 60_000});
  await expect(page.getByRole('heading', {name: 'Escena A · FLEX-006'})).toBeVisible({timeout: 60_000});
});

test('RF-46 · Análisis SI ordena las 19 investigaciones por hábitat con desglose y sin hablar de riesgo', async ({page}) => {
  await openCentro(page);
  const panel = page.locator('section.habitat');
  await expect(panel.getByRole('heading', {name: 'Investigaciones más relevantes por hábitat'})).toBeVisible();
  await expect(panel.locator('tbody tr')).toHaveCount(19);
  await expect(panel.locator('tbody tr').first()).toContainText('PSI-25');
  await panel.getByLabel('Hábitat tripulado').selectOption({label: 'Base lunar y rover presurizado'});
  await expect(panel.locator('.habitat-atm')).toContainText('30 %');
  await expect(panel.locator('.habitat-atm')).toContainText('70,3 kPa');
  const first = panel.locator('tbody tr').first();
  await expect(first).toContainText('PSI-69');
  await first.locator('summary').click();
  await expect(first).toContainText('gravedad parcial');
  await expect(panel).toContainText('No es un riesgo');
});

test('RF-47 · Análisis SI vincula controles de seguridad con investigaciones según el reto y cita las aplicaciones en la Tierra', async ({page}) => {
  await openCentro(page);
  const panel = page.locator('section.safety');
  await expect(panel.getByRole('heading', {name: 'Investigación por control y equipo de seguridad'})).toBeVisible();
  for (const eje of ['Prevención', 'Detección', 'Supresión']) await expect(panel.getByRole('heading', {name: eje, exact: true})).toBeVisible();
  const deteccion = panel.locator('section.safety-axis', {has: page.getByRole('heading', {name: 'Detección', exact: true})});
  await expect(deteccion.getByRole('link', {name: 'PSI-102'})).toHaveAttribute('href', /psi\.nasa\.gov/);
  await expect(deteccion).toContainText('CLASIFICACIÓN PYROS');
  await expect(panel.getByRole('link', {name: /^Reto · BACKGROUND/}).first()).toHaveAttribute('href', /spaceappschallenge\.org/);
  await expect(panel.locator('li', {hasText: 'Control de fuentes de ignición'})).toContainText('vacío de evidencia');
  await expect(panel.locator('li', {hasText: 'Supresión por dilución'})).toContainText('tabla ingerida');
  await expect(panel).toContainText('Extintores de niebla de agua fina');
  await expect(panel).toContainText('tanques de aire');
  await expect(panel).toContainText('no vincula estas aplicaciones');
});

test('RF-49 · Análisis SI interpreta sin servidor la selección y el hábitat, con su método y advertencias', async ({page}) => {
  await openCentro(page);
  const si = page.locator('section.centro-si');
  await page.getByLabel(/^Programa/).selectOption('FLEX');
  const ia = si.locator('.insights');
  await expect(ia).toContainText('reglas deterministas en el navegador, sin modelo');
  await expect(ia.locator('[data-evidence="INTERPRETACIÓN DE IA"]')).toBeVisible();
  await expect(ia).toContainText('solo cambió diámetro inicial de gota');
  await expect(ia).toContainText('covariación');
  await expect(ia).toContainText('Advertencia:');
  const habitat = page.locator('section.habitat');
  await habitat.getByLabel('Hábitat tripulado').selectOption({label: 'Base lunar y rover presurizado'});
  await expect(habitat.locator('.insights')).toContainText('Ninguna tabla ingerida de materiales sólidos llega a 30 %');
  await expect(habitat.locator('.insights').getByRole('link', {name: 'PSI-25'})).toBeVisible();
  for (const box of await page.locator('.insights').all()) await expect(box).not.toContainText(/\bporque\b|probablemente|es seguro|peligros/);
});
