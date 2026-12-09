// Exporta docs/presentacion/presentacion.pdf (una diapositiva por página, 1600 × 900 px) y comprueba antes el
// contraste AA de todo el texto visible de cada diapositiva. Uso: node docs/presentacion/exportar-pdf.mjs
// Abre el HTML desde el disco (file://) y corta cualquier petición de red: la presentación debe bastarse sola.
/* global getComputedStyle, NodeFilter -- se evalúan dentro de la página */
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const dir = fileURLToPath(new URL('./', import.meta.url));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport: {width: 1600, height: 900}});
  const external = [];
  await page.route(/^https?:\/\//, route => { external.push(route.request().url()); return route.abort(); });
  await page.goto(pathToFileURL(join(dir, 'index.html')).href);
  await page.evaluate(() => document.fonts.ready);
  const broken = await page.locator('img').evaluateAll(imgs => imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src')));
  if (broken.length) throw new Error('Imágenes que no cargan: ' + broken.join(', '));
  if (external.length) throw new Error('Peticiones de red: ' + external.join(', '));

  const total = await page.locator('.slide').count();
  const failures = [];
  for (let n = 1; n <= total; n++) {
    await page.evaluate(k => { window.location.hash = '#' + k; }, n);
    await page.waitForTimeout(300);
    // Contraste de cada nodo de texto visible frente al primer fondo opaco de sus antecesores (WCAG 2.x).
    const bad = await page.evaluate(() => {
      const rgb = s => (s.match(/[\d.]+/g) ?? []).map(Number);
      const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
        .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (f, b) => { const [x, y] = [lum(f), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c[3] ?? 1) >= 0.99) return c; } return [16, 18, 21]; };
      const slide = document.querySelector('.slide:not([hidden])');
      const out = [];
      const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const el = t.parentElement;
        if (!t.textContent.trim() || !el.getClientRects().length || el.closest('.notas')) continue;
        const cs = getComputedStyle(el);
        const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700;
        const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
        const r = ratio(rgb(cs.color), bgOf(el));
        if (r < need) out.push(`${t.textContent.trim().slice(0, 40)} · ${r.toFixed(2)} < ${need}`);
        if (size < 18) out.push(`${t.textContent.trim().slice(0, 40)} · ${size}px por debajo de 18 px`);
      }
      return out;
    });
    failures.push(...bad.map(b => `Diapositiva ${n}: ${b}`));
  }
  if (failures.length) throw new Error('Contraste o tamaño insuficiente:\n' + failures.join('\n'));
  console.log(`Contraste AA y tamaño mínimo correctos en ${total} diapositivas; sin peticiones de red ni imágenes rotas.`);

  await page.emulateMedia({media: 'print'});
  await page.pdf({path: join(dir, 'presentacion.pdf'), width: '1600px', height: '900px', printBackground: true, preferCSSPageSize: true});
  console.log('docs/presentacion/presentacion.pdf');
} finally {
  await browser.close();
}
