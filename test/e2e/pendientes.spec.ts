/** Pendientes de cierre de v2: inicio de sesión sin GOOGLE_CLIENT_ID (RF-26). La voz de Pyro se retiró en RF-52. */
import { test, expect } from '@playwright/test';

test('RF-26 · sin GOOGLE_CLIENT_ID, Cuenta lo explica sin botón de Google y PYROS sigue funcionando sin cuenta', async ({page}) => {
  const google: string[] = [];
  page.on('request', r => { if (/accounts\.google\.com|gsi/.test(r.url())) google.push(r.url()); });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/health') return route.fulfill({json: {estado: 'ok', version: 'prueba'}});
    if (path === '/api/config') return route.fulfill({json: {googleClientId: null, ia: {proveedor: null, verificador: null}, cuota: {limit: 20, used: 0, remaining: 20, resetAt: '2026-12-08T00:00:00.000Z'}, usuario: null}});
    return route.fulfill({status: 404, json: {error: 'No existe en esta prueba.'}});
  });
  await page.addInitScript(() => localStorage.setItem('pyros-pyro', JSON.stringify({v: 2, hidden: true, still: true, seen: []})));
  await page.goto('/#comparador');
  await page.goto('/#cuenta');
  await expect(page.getByRole('status').filter({hasText: 'falta configurar GOOGLE_CLIENT_ID'})).toBeVisible();
  await expect(page.getByRole('heading', {name: 'Iniciar sesión'})).toHaveCount(0);
  expect(google, 'no se carga Google Identity Services').toEqual([]);
  await page.goto('/#comparador');
  await expect(page.getByRole('heading', {name: 'Comparador de corridas'})).toBeVisible();
});
