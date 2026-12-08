// RF-50 · Capturas del inicio Glaciar para evidencias/. Uso: npm run build, node scripts/servir.mjs y, en otra terminal, node scripts/capturas-inicio.mjs (PYROS_URL cambia la dirección)
// Pyro queda oculto y el carrusel en pausa permanente (Preferencias) para que ninguna captura tape ni mueva contenido.
/* global localStorage -- se evalúa dentro de la página */
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const repo = fileURLToPath(new URL('../', import.meta.url));
const out = name => join(repo, 'evidencias', name);
const base = process.env.PYROS_URL ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch();
async function shot(name, opts, act) {
  const {fullPage = false, ...context} = opts;
  const ctx = await browser.newContext({baseURL: base, ...context});
  // Solo se sirve la app local: cualquier otra petición (fuentes o imágenes externas) se corta.
  await ctx.route(/^https?:\/\//, route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem('pyros-pyro', JSON.stringify({v: 2, hidden: true, still: true, seen: []}));
    localStorage.setItem('pyros-carousel-paused', 'true');
  });
  const page = await ctx.newPage();
  await page.goto('/');
  await page.getByRole('heading', {level: 1, name: 'PYROS'}).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(2, 2);
  if (act) await act(page);
  await page.waitForTimeout(400);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) throw new Error(`${name}: desplazamiento horizontal de ${overflow} px`);
  await page.screenshot({path: out(name), animations: 'disabled', fullPage});
  console.log(name);
  await ctx.close();
}
try {
  await shot('inicio-escritorio.png', {viewport: {width: 1440, height: 900}});
  await shot('inicio-tablet.png', {viewport: {width: 1180, height: 820}, hasTouch: true});
  await shot('inicio-movil.png', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
  await shot('inicio-movil-completo.png', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, fullPage: true});
  // Detalle abierto solo con teclado: foco en «Programa siguiente», Tab hasta la cuarta tarjeta y Enter.
  await shot('inicio-detalle.png', {viewport: {width: 1440, height: 900}}, async page => {
    await page.getByRole('button', {name: 'Programa siguiente'}).focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.locator('#programa-detalle').waitFor();
    await page.evaluate(() => window.scrollTo({top: document.querySelector('.programas').getBoundingClientRect().top + window.scrollY - 80}));
  });
} finally {
  await browser.close();
}
