// v2.1 · Vídeo del plan B (evidencias/demo-recorrido.webm) y cinco fotos fijas contra el build real.
// Recorrido: inicio → Investigaciones (elegir un par, guardarlo y abrir su fuente) → Análisis SI (Resumen, Datos y
// gráficas, Comparar y clasificar) → Simulador (pausa simultánea de las dos cámaras) → laboratorio 3D (o su respaldo
// sin WebGL, que se anuncia en consola) → chat de Pyro con «¿Cuál ardió más tiempo?».
// Uso: npm run build y node scripts/grabar-demo.mjs. PYROS_URL graba contra otro servidor local; si no responde,
// el script arranca scripts/servir.mjs en 127.0.0.1:4173.
/* global localStorage -- se evalúa dentro de la página */
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir, rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const url = process.env.PYROS_URL ?? 'http://127.0.0.1:4173';
const recording = resolve('evidencias/demo-recorrido.webm');
const staging = resolve('test-results/recording');
// Ayudas de pantalla ya vistas: Pyro queda disponible para el chat, pero sus burbujas no tapan el recorrido.
const SEEN = ['tip-inicio', 'tip-comparador', 'tip-centro', 'tip-explorador', 'tip-escenarios', 'tip-camaras', 'tip-3d', 'tip-ia', 'tip-datos', 'tip-cuenta'];

/** Contexto que solo habla con el servidor local; `pyro` decide si Pyro se muestra (vídeo) u oculta (fotos fijas). */
async function context(browser, options, {pyro}) {
  const ctx = await browser.newContext(options);
  await ctx.route(/^https?:\/\//, route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await ctx.addInitScript(([seen, hidden]) => {
    if (localStorage.getItem('pyros-pyro')) return;
    localStorage.setItem('pyros-pyro', JSON.stringify({v: 2, hidden, still: true, seen}));
  }, [SEEN, !pyro]);
  return ctx;
}

await mkdir(staging, {recursive: true}); await mkdir('evidencias', {recursive: true});
let server, browser;
try {
  if (!(await fetch(url).catch(() => null))?.ok) {
    server = spawn(process.execPath, [fileURLToPath(new URL('./servir.mjs', import.meta.url))], {stdio: 'inherit'});
    for (let attempt = 0; attempt < 60; attempt++) {
      if ((await fetch(url).catch(() => null))?.ok) break;
      await wait(200);
    }
  }
  browser = await chromium.launch();
  const ctx = await context(browser, {viewport: {width: 1440, height: 900}, deviceScaleFactor: 1,
    recordVideo: {dir: staging, size: {width: 1440, height: 900}}}, {pyro: true});
  const page = await ctx.newPage();
  const video = page.video();
  const modules = page.getByRole('navigation', {name: 'Módulos'});
  const glide = async (y, ms = 1800) => { await page.mouse.wheel(0, y); await wait(ms); };
  // Pyro se oculta solo durante cada foto fija para no tapar contenido. Se usa el atributo style porque la CSP de la
  // demo bloquea las hojas de estilo inyectadas (la opción `style` de page.screenshot no tendría efecto).
  const pyroDisplay = value => page.locator('.pyro').evaluate((e, v) => { e.style.display = v; }, value);
  const still = async (path, fullPage = false) => { await pyroDisplay('none'); await page.screenshot({path, fullPage}); await pyroDisplay(''); };

  // 1 · Inicio Glaciar: marca, acciones, cifras y carrusel de programas.
  await page.goto(url + '/');
  await page.getByRole('heading', {level: 1, name: 'PYROS'}).waitFor();
  await page.evaluate(() => document.fonts.ready); await wait(3500);
  await glide(620, 4500); await glide(-620, 1500);

  // 2 · Investigaciones: tabla de corridas y, en «Comparar ensayos», un par FLEX-005 / SAFFIRE-V-2 que se guarda.
  await modules.getByRole('button', {name: 'Investigaciones', exact: true}).click();
  await page.getByRole('heading', {name: 'Explora y compara corridas'}).waitFor(); await wait(3000);
  await page.getByRole('navigation', {name: 'Herramientas de investigación'}).getByRole('button', {name: 'Comparar ensayos'}).click();
  await page.getByRole('button', {name: 'Guardar comparación'}).waitFor(); await wait(1500);
  await page.getByLabel('Registro A', {exact: true}).selectOption('FLEX-005'); await wait(1200);
  await page.getByLabel('Registro B', {exact: true}).selectOption('SAFFIRE-V-2'); await wait(2200);
  await page.getByRole('button', {name: 'Observaciones', exact: true}).click(); await wait(2500);
  await page.getByRole('button', {name: 'Guardar comparación'}).click();
  await page.getByRole('status').filter({hasText: 'guardada'}).waitFor(); await wait(2000);
  await still('evidencias/escritorio.png', true);
  await page.getByRole('button', {name: 'Abrir fuente de FLEX-005'}).click();
  await page.getByRole('dialog').waitFor(); await wait(3500);
  await page.keyboard.press('Escape'); await wait(800);

  // 3 · Análisis SI: las tres pestañas principales.
  await modules.getByRole('button', {name: 'Análisis SI', exact: true}).click();
  await page.getByRole('heading', {name: 'Comprende los hallazgos'}).waitFor(); await wait(3500);
  await still('evidencias/analisis.png');
  await glide(500, 2500); await glide(-500, 1000);
  for (const name of ['Datos y gráficas', 'Comparar y clasificar']) {
    await page.getByRole('tab', {name: new RegExp('^' + name)}).click(); await wait(2500);
    await glide(450, 2500); await glide(-450, 1000);
  }

  // 4 · Simulador: dos cámaras con el mismo reloj; «Pausar» detiene las dos a la vez.
  await modules.getByRole('button', {name: 'Simulador', exact: true}).click();
  const time = page.getByLabel('Tiempo de simulación');
  await time.waitFor(); await wait(6500);
  await page.getByRole('button', {name: 'Pausar', exact: true}).click(); await wait(2500);
  console.log('Simulador en pausa en', await time.innerText());
  await still('evidencias/simulador.png', true);
  await page.getByRole('button', {name: 'Reanudar', exact: true}).click(); await wait(2000);

  // 5 · Laboratorio 3D. Chromium sin pantalla puede no crear WebGL: entonces se graba la tabla de respaldo.
  await page.getByRole('button', {name: 'Laboratorio 3D'}).click();
  const fallback = page.getByRole('status').filter({hasText: 'no ofrece WebGL'});
  const scene = page.getByRole('img', {name: /laboratorio completo/});
  const shown = await Promise.race([
    scene.waitFor({timeout: 20_000}).then(() => 'escena WebGL'),
    fallback.waitFor({timeout: 20_000}).then(() => 'respaldo sin WebGL (tabla de parámetros)'),
  ]).catch(() => 'sin confirmar');
  console.log('Laboratorio 3D:', shown);
  await wait(6000);

  // 6 · Pyro responde con el dato publicado y su fuente.
  const pyro = page.getByRole('complementary', {name: 'Pyro, ayudante'});
  await pyro.getByRole('button', {name: 'Abrir el chat de Pyro'}).click();
  const chat = pyro.getByRole('dialog', {name: 'Pyro'});
  const ask = chat.getByLabel('Pregunta a Pyro');
  await ask.waitFor(); await wait(1200);
  await ask.pressSequentially('¿Cuál ardió más tiempo?', {delay: 70});
  await ask.press('Enter');
  // La respuesta llega después de la pregunta y nombra una corrida del catálogo.
  const log = chat.getByRole('log', {name: 'Conversación con Pyro'});
  const answered = await log.filter({hasText: /ardió más tiempo\?[\s\S]*(FLEX|SAFFIRE)-/}).waitFor({timeout: 15_000}).then(() => true, () => false);
  console.log('Pyro respondió nombrando una corrida:', answered ? 'sí' : 'sin confirmar');
  await wait(7000);

  await ctx.close();
  await video.saveAs(recording); await video.delete();

  // Fotos fijas en tableta horizontal (1180 × 820, táctil), con Pyro oculto y el carrusel en pausa permanente.
  const tablet = await context(browser, {viewport: {width: 1180, height: 820}, hasTouch: true}, {pyro: false});
  await tablet.addInitScript(() => localStorage.setItem('pyros-carousel-paused', 'true'));
  const ipad = await tablet.newPage(); await ipad.goto(url + '/');
  await ipad.getByRole('heading', {level: 1, name: 'PYROS'}).waitFor(); await ipad.evaluate(() => document.fonts.ready);
  await ipad.screenshot({path: 'evidencias/tablet-inicio.png', fullPage: true});
  await ipad.getByRole('navigation', {name: 'Módulos'}).getByRole('button', {name: 'Simulador', exact: true}).click(); await wait(4300);
  await ipad.getByRole('button', {name: 'Pausar', exact: true}).click(); await wait(500);
  await ipad.screenshot({path: 'evidencias/tablet-simulador.png', fullPage: true}); await tablet.close();
  console.log('Vídeo y cinco capturas en evidencias/');
} finally {
  await browser?.close(); server?.kill(); await rm(staging, {recursive: true, force: true});
}
