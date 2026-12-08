// RF-37 a RF-41 · Capturas del inicio «Órbita» para evidencias/. Uso: npm run build, node scripts/servir.mjs y, en otra terminal, node scripts/capturas-inicio.mjs (PYROS_URL cambia la dirección)
/* global localStorage, scrollY -- se evalúan dentro de la página */
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const repo = fileURLToPath(new URL('../', import.meta.url));
const out = name => join(repo, 'evidencias', name);
const seen = ['tip-inicio', 'tip-comparador', 'tip-centro', 'tip-explorador', 'tip-escenarios', 'tip-camaras', 'tip-3d', 'tip-jurado', 'tip-ia', 'tip-datos', 'tip-cuenta'];
const browser = await chromium.launch();
async function shot(name, opts, act) {
  const ctx = await browser.newContext({baseURL: process.env.PYROS_URL ?? 'http://127.0.0.1:4173', ...opts});
  await ctx.addInitScript(s => localStorage.setItem('pyros-pyro', JSON.stringify({hidden: false, voice: false, still: true, seen: s})), seen);
  const page = await ctx.newPage();
  await page.goto('/');
  await page.getByRole('button', {name: 'Pausar el carrusel'}).click().catch(() => {});
  await page.mouse.move(2, 2);
  if (act) await act(page);
  await page.waitForTimeout(400);
  await page.screenshot({path: out(name), animations: 'disabled', fullPage: opts.fullPage ?? false});
  console.log(name);
  await ctx.close();
}
await shot('orbita-escritorio.png', {viewport: {width: 1440, height: 900}});
await shot('orbita-tablet.png', {viewport: {width: 1180, height: 820}, hasTouch: true});
await shot('orbita-movil.png', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
await shot('orbita-movil-completo.png', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, fullPage: true});
await shot('orbita-detalle.png', {viewport: {width: 1440, height: 900}}, async page => {
  await page.getByRole('button', {name: 'Programa siguiente'}).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.locator('#programa-detalle').waitFor();
  await page.evaluate(() => window.scrollTo({top: document.querySelector('.programas').getBoundingClientRect().top + scrollY - 80}));
});
await shot('orbita-previsualizacion.png', {viewport: {width: 1440, height: 900}}, async page => {
  await page.getByRole('button', {name: 'Programa siguiente'}).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await page.locator('#programa-preview').waitFor();
  await page.evaluate(() => window.scrollTo({top: document.querySelector('.programas').getBoundingClientRect().top + scrollY - 80}));
});
await shot('orbita-oscuro.png', {viewport: {width: 1440, height: 900}, colorScheme: 'dark'});
await shot('orbita-modulos.png', {viewport: {width: 1440, height: 900}}, async page => {
  await page.locator('.orbita-modulos').scrollIntoViewIfNeeded();
});
await browser.close();
