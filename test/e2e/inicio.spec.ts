/** RF-37 a RF-41 · Página de inicio «Órbita» en escritorio y tableta: hero, rutas por hash, carrusel de programas,
 * previsualización y detalle. El estado del carrusel se lee de `data-estado` y del transform real de la pista. */
import { test, expect, type Page } from '@playwright/test';

const SEEN = ['tip-inicio', 'tip-comparador', 'tip-centro', 'tip-explorador', 'tip-escenarios', 'tip-camaras', 'tip-3d', 'tip-ia', 'tip-datos', 'tip-cuenta'];
test.beforeEach(async ({page, context}) => {
  await context.route(/^https?:\/\//, route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.addInitScript(seen => localStorage.setItem('pyros-pyro', JSON.stringify({v: 2, hidden: false, still: true, seen})), SEEN);
});
const region = (page: Page) => page.locator('.programas-region');
const card = (page: Page, id: string) => page.locator(`.programas-track button[data-programa="${id}"]`);
/** Desplazamiento real de la pista (px), leído del transform calculado. */
const offset = (page: Page) => page.locator('.programas-track').evaluate(t => -new DOMMatrixReadOnly(getComputedStyle(t).transform).m41);
/** Lleva el foco de teclado a la tarjeta n (1 = la primera) desde el botón Siguiente. */
async function tabToCard(page: Page, n: number) {
  await page.getByRole('button', {name: 'Programa siguiente'}).focus();
  for (let i = 0; i < n; i++) await page.keyboard.press('Tab');
}
async function setHidden(page: Page, hidden: boolean) {
  await page.evaluate(h => {
    Object.defineProperty(document, 'visibilityState', {value: h ? 'hidden' : 'visible', configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}

test('RF-37/RF-38 · el inicio abre análisis, investigaciones y simulador sin modo jurado, y atrás vuelve al inicio', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', {level: 1, name: 'PYROS'})).toBeVisible();
  await expect(page.locator('.logo-btn')).toHaveAttribute('aria-current', 'page');
  expect(await page.locator('.orbita-flame').evaluate(e => getComputedStyle(e).animationName)).toBe('llama-viva');
  await expect(page.getByRole('button', {name: /Modo jurado/})).toHaveCount(0);
  await page.getByRole('button', {name: 'Explorar investigaciones'}).click();
  await expect(page).toHaveURL(/#explorar$/);
  await expect(page.getByRole('heading', {name: 'Explora y compara corridas'})).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', {level: 1, name: 'PYROS'})).toBeVisible();
  await page.getByRole('button', {name: 'Abrir simulador'}).click();
  await expect(page).toHaveURL(/#simulacion$/);
  await page.goBack();
  await page.getByRole('button', {name: 'Abrir el laboratorio 3D'}).click();
  await expect(page).toHaveURL(/#laboratorio-3d$/);
  await expect(page.locator('.lab3d')).toBeVisible({timeout: 20_000});
  await page.goBack();
  await page.getByRole('button', {name: 'Preguntar al AI Scientist'}).click();
  await expect(page.getByRole('heading', {name: 'AI Scientist'})).toBeVisible();
  await page.goBack();
  await page.getByRole('button', {name: 'Abrir análisis SI'}).click();
  await expect(page.getByRole('heading', {name: 'Comprende los hallazgos'})).toBeVisible();
  await page.goBack();
  await page.goto('/#jurado');
  await expect(page.getByRole('button', {name: /Revelar comparación/})).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Cámaras 2D'})).toBeVisible();
});

test('RF-38 · un enlace #explorar/FLEX abre el Explorador filtrado y un hash desconocido abre el inicio', async ({page}) => {
  await page.goto('/#explorar/FLEX');
  await expect(page.getByRole('combobox', {name: /^Investigación/})).toHaveValue('FLEX');
  await expect(page.locator('.explorer .counter')).toContainText('2 de 6');
  await page.goto('/#no-existe');
  await expect(page.getByRole('heading', {level: 1, name: 'PYROS'})).toBeVisible();
  await page.goto('/#datos');
  await expect(page).toHaveURL(/#datos$/);
  await page.locator('.logo-btn').click();
  await expect(page).toHaveURL(/#inicio$/);
});

test('RF-39 · el carrusel recorre los 12 programas solo y se detiene con puntero, foco, Pausar y pestaña oculta', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('.programas-track > li:not([inert]) button')).toHaveCount(12);
  await expect(page.locator('.programas-track > li[inert][aria-hidden="true"]')).toHaveCount(12);
  await expect(page.locator('.programas-track > li[inert] button, .programas-track a[href="#"]')).toHaveCount(0);
  await expect(card(page, 'FLEX')).toContainText('2 corridas en PYROS');
  await expect(card(page, 'SAFFIRE')).toContainText('4 corridas en PYROS');
  await expect(card(page, 'ACME')).toContainText('Integrado · tabla PSI · 742 filas');
  await expect(region(page)).toHaveAttribute('data-estado', 'en-marcha');
  const start = await offset(page);
  await expect.poll(() => offset(page)).toBeGreaterThan(start + 8);

  await page.locator('.programas-viewport').hover();
  await expect(region(page)).toHaveAttribute('data-estado', 'en-pausa');
  const held = await offset(page);
  await page.waitForTimeout(500);
  expect(await offset(page)).toBeCloseTo(held, 0);
  await page.mouse.move(4, 4);
  await expect(region(page)).toHaveAttribute('data-estado', 'en-marcha');

  await page.getByRole('button', {name: 'Preferencias: tema y Pyro'}).click();
  await page.getByLabel('Detener avance automático de tarjetas').check();
  await page.keyboard.press('Escape');
  await expect(region(page)).toHaveAttribute('data-estado', 'en-pausa');
  await page.getByRole('button', {name: 'Preferencias: tema y Pyro'}).click();
  await page.getByLabel('Detener avance automático de tarjetas').uncheck();
  await page.keyboard.press('Escape');
  await expect(region(page)).toHaveAttribute('data-estado', 'en-marcha');

  // Aísla la pausa por teclado: el puntero no debe quedar sobre tarjetas al desplazarse la página.
  await page.mouse.move(4, 4);
  await tabToCard(page, 1);
  await expect(card(page, 'ACME')).toBeFocused();
  await expect(region(page)).toHaveAttribute('data-estado', 'en-pausa');
  await page.keyboard.press('Shift+Tab');
  await expect(region(page)).toHaveAttribute('data-estado', 'en-marcha');

  await setHidden(page, true);
  await expect(region(page)).toHaveAttribute('data-estado', 'en-pausa');
  await setHidden(page, false);
  await expect(region(page)).toHaveAttribute('data-estado', 'en-marcha');
});

test('RF-39 · Siguiente y Anterior encajan en el borde de una tarjeta', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button', {name: 'Preferencias: tema y Pyro'}).click();
  await page.getByLabel('Detener avance automático de tarjetas').check();
  await page.keyboard.press('Escape');
  const pitch = await page.locator('.programas-track > li').evaluateAll(li => (li[1] as HTMLElement).offsetLeft - (li[0] as HTMLElement).offsetLeft);
  const loop = pitch * 12;
  const before = await offset(page);
  await page.getByRole('button', {name: 'Programa siguiente'}).click();
  const next = (Math.floor(before / pitch + 1e-6) + 1) * pitch % loop;
  await expect.poll(async () => Math.round(await offset(page)) + 0).toBe(Math.round(next) + 0);
  await page.getByRole('button', {name: 'Programa anterior'}).click();
  await expect.poll(async () => Math.round(await offset(page)) + 0).toBe(Math.round((next - pitch + loop) % loop) + 0);
});

test('RF-37/RF-39 · con movimiento reducido el logo y el carrusel quedan quietos y los controles manuales siguen', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  expect(await page.locator('.orbita-flame').evaluate(e => getComputedStyle(e).animationName)).toBe('none');
  await expect(region(page)).toHaveAttribute('data-estado', 'en-pausa');
  const still = await offset(page);
  await page.waitForTimeout(600);
  expect(await offset(page)).toBe(still);
  await expect(page.getByRole('button', {name: /el carrusel$/})).toHaveCount(0);
  await page.getByRole('button', {name: 'Programa siguiente'}).click();
  await expect.poll(() => offset(page)).toBeGreaterThan(still + 100);
});

test('RF-40 · la previsualización se abre con el foco o tras un breve hover, marca «no reportado» y se cierra con Escape', async ({page}) => {
  await page.goto('/');
  await tabToCard(page, 4);
  const flex = card(page, 'FLEX'), preview = page.locator('#programa-preview');
  await expect(flex).toBeFocused();
  await expect(preview).toBeVisible();
  await expect(flex).toHaveAttribute('aria-describedby', 'programa-preview');
  for (const text of ['Flame Extinguishment Experiment', '1 investigación PSI', 'International Space Station', '2007–2016', '2 corridas en PYROS · tabla experimental PSI ingerida'])
    await expect(preview).toContainText(text);
  await expect(preview.getByRole('link', {name: /PSI-69 en PSI/})).toHaveAttribute('href', 'https://psi.nasa.gov/physci/repo/data/investigations/PSI-69');
  await expect(preview.getByRole('link', {name: /DOI 10\.60555\//})).toHaveAttribute('href', /^https:\/\/doi\.org\/10\.60555\//);
  const [c, p] = [await flex.boundingBox(), await preview.boundingBox()];
  expect(p!.y, 'anclada bajo la tarjeta').toBeGreaterThan(c!.y + c!.height - 1);
  expect(p!.y).toBeLessThan(c!.y + c!.height + 30);
  await page.keyboard.press('Escape');
  await expect(preview).toHaveCount(0);

  // SLICE no reporta fechas: el puntero abre su previsualización tras el retardo y la cierra al salir.
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  const slice = card(page, 'SLICE');
  await expect(slice).toBeFocused();
  await page.keyboard.press('Escape');
  await slice.hover();
  await expect(preview).toHaveCount(0);
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('SLICE');
  await expect(preview.locator('.missing')).toContainText('no reportado');
  await page.mouse.move(4, 4);
  await expect(preview).toHaveCount(0);
});

test('RF-41 · Enter abre el detalle, el foco pasa al panel, se cambia de programa y al cerrar vuelve a la tarjeta', async ({page}) => {
  await page.goto('/');
  await tabToCard(page, 4);
  const flex = card(page, 'FLEX'), detail = page.locator('#programa-detalle');
  await page.keyboard.press('Enter');
  await expect(detail).toBeFocused();
  await expect(flex).toHaveAttribute('aria-expanded', 'true');
  await expect(region(page)).toHaveAttribute('data-estado', 'en-pausa');
  await expect(page.locator('.programas [aria-live="polite"]')).toHaveText('Detalle de FLEX abierto debajo del carrusel.');
  await expect(detail.getByRole('link', {name: /PSI-69 en PSI/})).toHaveAttribute('href', 'https://psi.nasa.gov/physci/repo/data/investigations/PSI-69');
  await expect(detail.getByRole('button', {name: 'Ver sus corridas en el Explorador'})).toBeVisible();
  await expect(detail.getByRole('button', {name: 'Comparar sus corridas en el Centro SI'})).toBeVisible();

  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
  await expect(card(page, 'SAFFIRE')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(detail.getByRole('heading', {level: 3})).toContainText('SAFFIRE');
  await expect(detail.locator('.prog-invs li')).toHaveCount(3);
  await expect(flex).toHaveAttribute('aria-expanded', 'false');

  await detail.getByRole('button', {name: 'Cerrar detalle'}).click();
  await expect(detail).toHaveCount(0);
  await expect(card(page, 'SAFFIRE')).toBeFocused();
  await page.mouse.move(4, 4);
  await expect(region(page)).toHaveAttribute('data-estado', 'en-marcha');
});

test('RF-41 · las acciones del detalle abren el Explorador filtrado, el Centro SI y Datos PSI del programa', async ({page}) => {
  await page.goto('/');
  await tabToCard(page, 4);
  await page.keyboard.press('Enter');
  await page.getByRole('button', {name: 'Ver sus corridas en el Explorador'}).click();
  await expect(page).toHaveURL(/#explorar\/FLEX$/);
  await expect(page.locator('.explorer .counter')).toContainText('2 de 6');
  await page.goBack();
  await tabToCard(page, 4);
  await page.keyboard.press('Enter');
  await page.getByRole('button', {name: 'Comparar sus corridas en el Centro SI'}).click();
  await expect(page).toHaveURL(/#centro\/FLEX$/);
  await expect(page.getByLabel(/^Programa/)).toHaveValue('FLEX');
  await page.goBack();
  await tabToCard(page, 1);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', {name: 'Ver sus corridas en el Explorador'})).toHaveCount(0);
  await expect(page.locator('#programa-detalle')).toContainText('aún no están ingeridos');
  await page.getByRole('button', {name: 'Ver en Datos PSI'}).click();
  await expect(page).toHaveURL(/#datos\/ACME$/);
  await expect(page.locator('section:has(#psi-ACME)')).toBeFocused();
});

test('RF-37 · tema oscuro: el inicio usa los tokens oscuros y el detalle sigue legible', async ({page}) => {
  await page.emulateMedia({colorScheme: 'dark'});
  await page.goto('/');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(16, 18, 21)');
  expect(await card(page, 'FLEX').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(25, 28, 32)');
  await tabToCard(page, 4);
  await page.keyboard.press('Enter');
  const detail = page.locator('#programa-detalle');
  expect(await detail.evaluate(e => getComputedStyle(e).color)).toBe('rgb(245, 244, 238)');
});

test('RNF-12 · en el inicio Pyro no abre su burbuja solo y, si se abre, el carrusel la cierra al aparecer', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('pyros-pyro', JSON.stringify({v: 2, hidden: false, still: true, seen: []})));
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/');
  const pyro = page.getByRole('complementary', {name: 'Pyro, ayudante'});
  await expect(pyro.locator('.pyro-bubble')).toHaveCount(0);
  await pyro.getByRole('button', {name: 'Abrir el chat de Pyro'}).click();
  await expect(pyro.getByRole('dialog', {name: 'Pyro'})).toContainText('carrusel');
  await page.locator('.programas').scrollIntoViewIfNeeded();
  await expect(pyro.getByRole('dialog', {name: 'Pyro'})).toHaveCount(0);
});

test('RF-43 · Pyro responde con fuentes sobre los datos NASA y se abstiene sin evidencia', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('pyros-pyro', JSON.stringify({v: 2, hidden: false, still: true, seen: ['tip-comparador']})));
  await page.goto('/#comparador');
  const pyro = page.getByRole('complementary', {name: 'Pyro, ayudante'});
  await pyro.getByRole('button', {name: 'Abrir el chat de Pyro'}).click();
  const chat = pyro.getByRole('dialog', {name: 'Pyro'});
  await expect(chat.getByLabel('Pregunta a Pyro')).toBeFocused();
  // La sugerencia usa la pareja del comparador: dice qué cambió y qué se observó, con unidades y fuentes.
  await chat.getByRole('button', {name: '¿Qué pasó en la comparación?'}).click();
  const log = chat.getByRole('log', {name: 'Conversación con Pyro'});
  await expect(log).toContainText('Cambió · Diámetro inicial de gota: 1.92 mm (FLEX-005) / 2.54 mm (FLEX-006).');
  await expect(log).toContainText('Se observó · Tiempo de combustión: 6.34 s (FLEX-005) / 9.6 s (FLEX-006).');
  await expect(log.getByRole('link', {name: /^Fuente:/}).first()).toHaveAttribute('rel', 'noreferrer');
  // Pregunta libre sobre una tabla PSI ingerida y seguimiento con memoria.
  await chat.getByLabel('Pregunta a Pyro').fill('¿Cuántos ensayos tiene PSI-69?');
  await chat.getByLabel('Pregunta a Pyro').press('Enter');
  await expect(log).toContainText('274 filas de datos');
  await chat.getByLabel('Pregunta a Pyro').fill('¿Por qué se apagó la llama de FLEX-005?');
  await chat.getByRole('button', {name: 'Enviar'}).click();
  await expect(log.locator('.is-abstention').last()).toContainText('no hay evidencia suficiente');
  await expect(log.locator('.is-abstention').last()).toContainText('Haría falta:');
  // Escape cierra el chat y devuelve el foco a Pyro.
  await chat.getByLabel('Pregunta a Pyro').press('Escape');
  await expect(chat).toHaveCount(0);
  await expect(pyro.getByRole('button', {name: 'Abrir el chat de Pyro'})).toBeFocused();
});

test('RF-45 · Datos PSI descarga la tabla de PSI-69 en CSV y en JSON con su procedencia', async ({page}) => {
  await page.goto('/#datos/FLEX');
  const row = page.locator('tr', {has: page.getByRole('link', {name: 'PSI-69', exact: true})});
  const [csv] = await Promise.all([page.waitForEvent('download'), row.getByRole('button', {name: /en CSV$/}).click()]);
  expect(csv.suggestedFilename()).toBe('PSI-69_Experimental-table_FLEX.csv');
  const text = await (await import('node:fs/promises')).readFile(await csv.path(), 'utf8');
  expect(text.trimEnd().split('\r\n')).toHaveLength(275);
  const [json] = await Promise.all([page.waitForEvent('download'), row.getByRole('button', {name: /en JSON/}).click()]);
  const data = JSON.parse(await (await import('node:fs/promises')).readFile(await json.path(), 'utf8'));
  expect(data.fuente.psiId).toBe('PSI-69');
  expect(data.fuente.sha256).toMatch(/^[a-f0-9]{64}$/);
  expect(data.filas).toHaveLength(274);
});

test('RF-47 y RF-49 · Pyro responde sobre hábitats y controles de seguridad con fuentes e interpretación etiquetada', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('pyros-pyro', JSON.stringify({v: 2, hidden: false, still: true, seen: ['tip-comparador']})));
  await page.goto('/#comparador');
  const pyro = page.getByRole('complementary', {name: 'Pyro, ayudante'});
  await pyro.getByRole('button', {name: 'Abrir el chat de Pyro'}).click();
  const chat = pyro.getByRole('dialog', {name: 'Pyro'});
  const log = chat.getByRole('log', {name: 'Conversación con Pyro'});
  await chat.getByLabel('Pregunta a Pyro').fill('¿Qué investigaciones sirven para la base lunar?');
  await chat.getByLabel('Pregunta a Pyro').press('Enter');
  await expect(log).toContainText('RANKING, no es un riesgo');
  await expect(log.locator('[data-evidence="INTERPRETACIÓN DE IA"]').first()).toBeVisible();
  await expect(log).toContainText('Ninguna tabla ingerida de materiales sólidos llega a 30 %');
  await chat.getByLabel('Pregunta a Pyro').fill('¿Qué investigación sirve para detectar humo?');
  await chat.getByLabel('Pregunta a Pyro').press('Enter');
  await expect(log).toContainText('PSI-102 (SAME), PSI-101 (SAME-R)');
  await expect(log.getByRole('link', {name: /^Fuente: Flame in Freefall/}).first()).toHaveAttribute('href', /spaceappschallenge\.org/);
});


test('RF-50 · esfera contextual, controles laterales y gestos sin clic accidental', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('.orbita-hero .orbita-visual')).toHaveCount(0);
  const lab = page.locator('.laboratory-feature');
  await expect(lab.locator('.orbita-visual')).toBeVisible();
  expect((await lab.boundingBox())!.y).toBeGreaterThan((await region(page).boundingBox())!.y);
  await expect(page.locator('.programas-head button[aria-label^="Programa"]')).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Pausar el carrusel'})).toHaveCount(0);
  await page.locator('.programas-viewport').hover();
  const before = await offset(page);
  await page.mouse.wheel(180, 0);
  await expect.poll(() => offset(page)).toBeGreaterThan(before + 100);
  const box = (await page.locator('.programas-viewport').boundingBox())!;
  await page.mouse.move(box.x + 180, box.y + 70);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 70, {steps: 8});
  await page.mouse.up();
  await expect(page.locator('#programa-detalle')).toHaveCount(0);
  await page.emulateMedia({reducedMotion: 'reduce'});
  expect(await lab.locator('.orbita-particles i').first().evaluate(e => getComputedStyle(e).animationName)).toBe('none');
});

test('RF-51 · Pyro explica FLEX-2 en español, muestra sus ensayos y no lo mezcla con FLEX', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('pyros-pyro', JSON.stringify({v: 2, hidden: false, still: true, seen: ['tip-comparador']})));
  await page.goto('/#comparador');
  const pyro = page.getByRole('complementary', {name: 'Pyro, ayudante'});
  await pyro.getByRole('button', {name: 'Abrir el chat de Pyro'}).click();
  const chat = pyro.getByRole('dialog', {name: 'Pyro'});
  const log = chat.getByRole('log', {name: 'Conversación con Pyro'});
  await chat.getByLabel('Pregunta a Pyro').fill('dame los datos sobre flex 2 y que es eso');
  await chat.getByLabel('Pregunta a Pyro').press('Enter');
  await expect(log).toContainText('Experimento de extinción de llamas 2');
  await expect(log).toContainText('traducción de PYROS');
  await expect(log).toContainText('Ensayo 8 de PSI-68');
  await expect(log).not.toContainText('PSI-69');
});
