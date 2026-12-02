/** Mide por separado el coste del CÁLCULO del motor y del RENDER (WebGL y Canvas 2D) en Chromium.
 * Uso: node scripts/medir-render.mjs [salida.json]. Requiere `npx playwright install chromium` o PYROS_BROWSER.
 * El render se sincroniza leyendo un píxel (readPixels): gl.finish() no espera al proceso de GPU de Chromium
 * y daba tiempos irreales (~0,02 ms). Así se incluye el trabajo de la GPU; en Chromium sin interfaz suele ser
 * SwiftShader (GPU por software), así que el valor sirve para comparar vías, no para predecir un equipo real. */
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { cpus, arch, platform, release } from 'node:os';
import { writeFile } from 'node:fs/promises';

const server = await createServer({
  configFile: false,
  server: {host: '127.0.0.1', port: 0},
  plugins: [{name: 'bench-page', configureServer(s) {
    s.middlewares.use('/__render', (_q, res) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end('<!doctype html><title>PYROS | Medición de render</title>'); });
  }}],
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({executablePath: process.env.PYROS_BROWSER || undefined});
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + '__render');
  const results = await page.evaluate(async () => {
    const {DEFAULT_CONDITIONS, NX, NY, gravity, sampleField} = await import('/src/sim-engine/model.ts');
    const {createGpuPainter, createPlanarPainter} = await import('/src/sim-engine/painters.ts');
    const frames = 24, firstTick = 45, rounds = 5;
    const median = xs => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    const calc = [], fields = [];
    for (let r = 0; r < rounds; r++) {
      const t0 = performance.now();
      for (let t = firstTick; t < firstTick + frames; t++) { const f = sampleField(DEFAULT_CONDITIONS, gravity.earth, t); if (r === 0) fields.push(f); }
      calc.push((performance.now() - t0) / frames);
    }
    const big = Object.assign(document.createElement('canvas'), {width: NX * 4, height: NY * 4});
    const small = Object.assign(document.createElement('canvas'), {width: NX, height: NY});
    document.body.append(big, small);
    const gpu = createGpuPainter(big, false);
    const planar = createPlanarPainter(small, false);
    let renderer = 'sin WebGL';
    if (gpu) {
      const info = gpu.gl.getExtension('WEBGL_debug_renderer_info');
      renderer = info ? gpu.gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gpu.gl.getParameter(gpu.gl.RENDERER);
    }
    const time = draw => { const out = []; for (let r = 0; r < rounds; r++) { const t0 = performance.now(); for (const f of fields) draw(f); out.push((performance.now() - t0) / frames); } return out; };
    const px = new Uint8Array(4);
    const gpuMs = gpu ? time(f => { gpu.draw(f); gpu.gl.readPixels(0, 0, 1, 1, gpu.gl.RGBA, gpu.gl.UNSIGNED_BYTE, px); }) : null;
    const planarMs = time(planar);
    return {frames, firstTick, rounds, api: gpu?.api ?? null, renderer,
      medianMsPerFrame: {calculo: median(calc), renderGpu: gpuMs && median(gpuMs), renderCanvas2D: median(planarMs)},
      raw: {calculo: calc, renderGpu: gpuMs, renderCanvas2D: planarMs}};
  });
  const report = {browser: browser.version(), platform: platform() + ' ' + release() + ' ' + arch(), cpu: cpus()[0]?.model, node: process.version, ...results};
  const json = JSON.stringify(report, null, 2) + '\n';
  if (process.argv[2]) await writeFile(process.argv[2], json, 'utf8');
  process.stdout.write(json);
} finally {
  await browser?.close();
  await server.close();
}
