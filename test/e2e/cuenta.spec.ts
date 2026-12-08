import { expect, test } from '@playwright/test';
import type { Item, PublicUser } from '../../src/frontend/api';

// El servidor estático de Playwright no permite GIS. Este caso usa un script sintético interceptado.
test.use({bypassCSP: true});

test('RF-55 · de Google al cuaderno de la cuenta con consentimiento', async ({page}) => {
  const name = 'Ana Prueba';
  let user: PublicUser | null = null;
  const items: Item[] = [];
  let saves = 0;
  await page.route('https://accounts.google.com/gsi/client', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.google = {accounts: {id: {
      initialize: o => window.pyrosTestCredential = o.callback,
      renderButton: el => {
        const button = document.createElement('button');
        button.textContent = 'Acceder con Google (prueba)';
        button.onclick = () => window.pyrosTestCredential({credential: 'credencial-de-prueba'});
        el.replaceChildren(button);
      }
    }}};`,
  }));
  await page.route('**/api/**', route => {
    const request = route.request();
    switch (new URL(request.url()).pathname) {
      case '/api/health': return route.fulfill({json: {estado: 'ok', version: 'prueba'}});
      case '/api/config': return route.fulfill({json: {
        googleClientId: 'pyros-pruebas.apps.googleusercontent.com',
        ia: {proveedor: null, verificador: null},
        cuota: {limit: 20, used: 0, remaining: 20, resetAt: '2026-12-09T00:00:00Z'},
        usuario: user,
      }});
      case '/api/auth/google':
        expect(request.postDataJSON()).toEqual({credential: 'credencial-de-prueba'});
        user = {id: 'ana', email: 'ana@example.org', name, role: 'user', consentAt: null};
        return route.fulfill({json: {usuario: user}});
      case '/api/auth/salir':
        user = null;
        return route.fulfill({json: {ok: true}});
      case '/api/yo/consentimiento':
        user = {...user!, consentAt: '2026-12-08T18:00:00Z'};
        return route.fulfill({json: {usuario: user}});
      case '/api/yo/elementos': {
        if (request.method() === 'GET') return route.fulfill({json: {elementos: items}});
        expect(user?.consentAt).toBeTruthy();
        expect(request.headers()['x-pyros-csrf']).toBe('1');
        expect(request.postDataJSON()).toEqual({
          kind: 'comparacion', title: 'FLEX-005 / FLEX-006', data: {a: 'FLEX-005', b: 'FLEX-006'},
        });
        if (++saves === 1) return route.fulfill({status: 503, json: {error: 'Servidor no disponible temporalmente.'}});
        const elemento: Item = {
          ...request.postDataJSON(), id: '00000000-0000-4000-8000-000000000001',
          createdAt: user!.consentAt, updatedAt: user!.consentAt,
        };
        items.push(elemento);
        return route.fulfill({status: 201, json: {elemento}});
      }
      default: return route.fulfill({status: 404, json: {error: 'Ruta de prueba inexistente.'}});
    }
  });

  const header = page.getByRole('banner');
  const notebook = page.getByRole('dialog', {name: 'Cuaderno de comparaciones'});
  await page.goto('/#comparador');
  await page.getByRole('button', {name: 'Guardar comparación'}).click();
  await expect(page.getByRole('status').filter({hasText: 'Comparación guardada en tu cuaderno.'})).toBeVisible();
  await header.getByRole('link', {name: 'Cuenta', exact: true}).click();
  await page.getByRole('button', {name: 'Acceder con Google (prueba)'}).click();
  const profile = header.getByRole('link', {name: name});
  await expect(profile).toBeVisible();
  await header.getByRole('button', {name: /Cuaderno/}).click();
  await expect(notebook.getByRole('button', {name: 'Guardar en mi cuenta'})).toHaveCount(0);
  await notebook.getByRole('link', {name: 'Aceptar el aviso en Cuenta'}).click();
  await page.getByRole('button', {name: 'Acepto el aviso de datos'}).click();
  await expect(page.getByText(/Aviso aceptado el/)).toBeVisible();

  await header.getByRole('button', {name: /Cuaderno/}).click();
  const save = notebook.getByRole('button', {name: 'Guardar en mi cuenta'});
  await save.click();
  await expect(notebook.getByRole('status')).toHaveText('Servidor no disponible temporalmente.');
  await save.click();
  await expect(notebook.getByRole('status')).toHaveText('Comparación guardada en tu cuenta.');
  await expect(save).toBeDisabled();

  await notebook.getByRole('button', {name: 'Cerrar'}).click();
  await page.goto('/#comparador');
  await page.getByRole('combobox', {name: 'Registro A'}).selectOption('FLEX-006');
  await profile.click();
  await page.getByRole('button', {name: 'Recuperar FLEX-005 / FLEX-006'}).click();
  await expect(page.getByRole('combobox', {name: 'Registro A'})).toHaveValue('FLEX-005');
  await expect(page.getByRole('combobox', {name: 'Registro B'})).toHaveValue('FLEX-006');
  await profile.click();
  await page.getByRole('button', {name: 'Cerrar sesión'}).click();
  await expect(header.getByRole('link', {name: 'Cuenta', exact: true})).toBeVisible();
  await header.getByRole('button', {name: /Cuaderno/}).click();
  await expect(notebook.getByText('FLEX-005 / FLEX-006')).toBeVisible();
  await expect(notebook.getByRole('button', {name: 'Guardar en mi cuenta'})).toHaveCount(0);
});
