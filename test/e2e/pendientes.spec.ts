/** Pendientes de cierre de v2: voz de Pyro tras el primer gesto (RF-29) e inicio de sesión sin GOOGLE_CLIENT_ID (RF-26). */
import { test, expect } from '@playwright/test';

test('RF-29 · con la voz activada, Pyro no habla antes del primer gesto y sí después', async ({page}) => {
  await page.addInitScript(() => {
    const w = window as unknown as {__voz: string[]};
    w.__voz = [];
    Object.defineProperty(window, 'speechSynthesis', {value: {speak: (u: {text: string}) => w.__voz.push(u.text), cancel: () => {}}, configurable: true});
    localStorage.setItem('pyros-pyro', JSON.stringify({hidden: false, voice: true, still: true, seen: []}));
  });
  await page.goto('/#comparador');
  const pyro = page.getByRole('complementary', {name: 'Pyro, ayudante'});
  await expect(pyro.locator('.pyro-bubble')).toBeVisible();
  // La política de reproducción automática exige un gesto: la primera burbuja se muestra, pero no se lee.
  expect(await page.evaluate(() => (window as unknown as {__voz: string[]}).__voz)).toEqual([]);
  await page.getByRole('navigation', {name: 'Módulos'}).getByRole('button', {name: 'Escenarios'}).click();
  await expect(pyro.locator('.pyro-bubble')).toContainText('no riesgo');
  await expect.poll(() => page.evaluate(() => (window as unknown as {__voz: string[]}).__voz)).toEqual([expect.stringContaining('no riesgo')]);
});

test('RF-26 · sin GOOGLE_CLIENT_ID, Cuenta lo explica sin botón de Google y PYROS sigue funcionando sin cuenta', async ({page}) => {
  const google: string[] = [];
  page.on('request', r => { if (/accounts\.google\.com|gsi/.test(r.url())) google.push(r.url()); });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/health') return route.fulfill({json: {estado: 'ok', version: 'prueba'}});
    if (path === '/api/config') return route.fulfill({json: {googleClientId: null, ia: {proveedor: null, verificador: null}, cuota: {limit: 20, used: 0, remaining: 20, resetAt: '2026-12-08T00:00:00.000Z'}, usuario: null}});
    return route.fulfill({status: 404, json: {error: 'No existe en esta prueba.'}});
  });
  await page.addInitScript(() => localStorage.setItem('pyros-pyro', JSON.stringify({hidden: true, voice: false, still: true, seen: []})));
  await page.goto('/#comparador');
  await page.getByRole('navigation', {name: 'Módulos'}).getByRole('button', {name: 'Cuenta'}).click();
  await expect(page.getByRole('status').filter({hasText: 'falta configurar GOOGLE_CLIENT_ID'})).toBeVisible();
  await expect(page.getByRole('heading', {name: 'Iniciar sesión'})).toHaveCount(0);
  expect(google, 'no se carga Google Identity Services').toEqual([]);
  await page.getByRole('navigation', {name: 'Módulos'}).getByRole('button', {name: 'Comparador'}).click();
  await expect(page.getByRole('heading', {name: 'Comparador de corridas'})).toBeVisible();
});
