/** RF-55 · Tendencia lineal con incertidumbre sobre las tablas PSI: cálculo verificable, casos sin cálculo y texto sin causas. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { TableRecord } from '../../src/data/psi/ingest.ts';
import { psiChartColumns, psiSeries } from '../../src/data/centro.ts';
import { linearTrend, tQuantile, trendStatements, varyingConditions } from '../../src/data/trend.ts';

const root = new URL('../../', import.meta.url);
const flex: TableRecord = JSON.parse(await readFile(new URL('data/psi/tablas/PSI-69.json', root), 'utf8')).tablas[0];
const near = (actual: number, expected: number, tol: number, what: string) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${what}: ${actual} frente a ${expected} ± ${tol}`);

// Anscombe (1973), conjunto I: valores de referencia publicados para la regresión de y sobre x.
const anscombe = [[10, 8.04], [8, 6.95], [13, 7.58], [9, 8.81], [11, 8.33], [14, 9.96], [6, 7.24], [4, 4.26], [12, 10.84], [7, 4.82], [5, 5.68]]
  .map(([x, y]) => ({x, y}));

test('RF-55 · el cuantil t de Student coincide con las tablas para 1, 9, 10, 30 y 272 grados de libertad', () => {
  for (const [df, t] of [[1, 12.7062], [9, 2.2622], [10, 2.2281], [30, 2.0423], [272, 1.9688]]) near(tQuantile(0.975, df), t, 5e-4, `t(0,975; ${df})`);
  assert.throws(() => tQuantile(0.975, 0), /grados de libertad/);
});

test('RF-55 · Anscombe I: pendiente, intercepto, r², errores e intervalo del 95 % de la referencia', () => {
  const t = linearTrend(anscombe)!;
  assert.equal(t.n, 11);
  assert.equal(t.df, 9);
  near(t.slope, 0.5001, 1e-4, 'pendiente');
  near(t.intercept, 3.0001, 1e-4, 'intercepto');
  near(t.r, 0.8164, 1e-4, 'r');
  near(t.r2, 0.6665, 1e-4, 'R²');
  near(t.residualSE, 1.2366, 1e-4, 'error estándar residual');
  near(t.seSlope, 0.1179, 1e-4, 'error estándar de la pendiente');
  near(t.ci95[0], 0.2333, 5e-4, 'IC inferior');
  near(t.ci95[1], 0.7668, 5e-4, 'IC superior');
  assert.equal(t.includesZero, false);
  assert.deepEqual([t.xMin, t.xMax], [4, 14]);
  assert.equal(t.kind, 'RESULTADO DEL MODELO');
  // La banda cubre solo el rango observado y contiene la recta; es más estrecha en la media de x.
  assert.equal(t.band[0].x, 4);
  assert.equal(t.band[t.band.length - 1].x, 14);
  for (const b of t.band) assert.ok(b.lo < b.fit && b.fit < b.hi);
  const width = (x: number) => { const b = t.band.reduce((p, c) => Math.abs(c.x - x) < Math.abs(p.x - x) ? c : p); return b.hi - b.lo; };
  assert.ok(width(9) < width(4) && width(9) < width(14));
});

test('RF-55 · sin cálculo con menos de tres filas, sin variación en X o con valores no finitos', () => {
  assert.equal(linearTrend([{x: 1, y: 2}, {x: 2, y: 3}]), null);
  assert.equal(linearTrend([{x: 1, y: 2}, {x: 1, y: 3}, {x: 1, y: 4}]), null);
  assert.equal(linearTrend([{x: 1, y: 2}, {x: 2, y: Number.NaN}, {x: 3, y: 4}]), null);
  // Una recta exacta tiene error cero y r = 1; la pendiente no se distingue de cero si los datos no varían en Y.
  const exact = linearTrend([0, 1, 2, 3].map(x => ({x, y: 2 * x + 1})))!;
  assert.equal(exact.slope, 2);
  assert.equal(exact.residualSE, 0);
  assert.equal(exact.r, 1);
  const flat = linearTrend([{x: 0, y: 1}, {x: 1, y: 2}, {x: 2, y: 0}, {x: 3, y: 1}])!;
  assert.equal(flat.includesZero, true);
});

test('RF-55 · PSI-69 real: la tendencia usa las filas con ambos valores y nombra las condiciones que también varían', () => {
  const {x, y} = psiChartColumns(flex);
  const s = psiSeries(flex, x, y);
  const t = linearTrend(s.points)!;
  assert.equal(t.n, s.n);
  assert.ok(t.n >= 200, `n = ${t.n}`);
  assert.ok(t.ci95[0] <= t.slope && t.slope <= t.ci95[1]);
  const varying = varyingConditions(flex, [x, y], s.points.map(p => p.row));
  assert.ok(varying.some(v => v.startsWith('Fuel')), varying.join(', '));
  assert.ok(varying.some(v => v.startsWith('Ambient pressure')), varying.join(', '));
  assert.ok(!varying.some(v => v.startsWith(x) || v.startsWith(y) || v.startsWith('FLEX Test #')), 'sin los ejes ni el contador');
});

test('RF-55 · el texto da la cifra con unidades, el intervalo y sus límites, sin hablar de causas', () => {
  const {x, y} = psiChartColumns(flex);
  const s = psiSeries(flex, x, y);
  const t = linearTrend(s.points)!;
  const lines = trendStatements(t, s.x, s.y, varyingConditions(flex, [x, y], s.points.map(p => p.row)));
  const all = lines.map(l => l.text).join(' ');
  assert.ok(lines.some(l => l.kind === 'RESULTADO DEL MODELO') && lines.some(l => l.kind === 'LÍMITE'));
  assert.match(all, /n = \d+/);
  assert.match(all, /IC 95 %/);
  assert.match(all, /mm por mole fraction/);
  assert.match(all, /Fuel/);
  assert.match(all, /no indica causa/);
  assert.match(all, /fuera del rango observado/);
  assert.doesNotMatch(all, /porque|debido a|se debe|sugiere|implica|probablemente|significa que|demuestra|provoca|recomiend/i);
  const flatLines = trendStatements(linearTrend([{x: 0, y: 1}, {x: 1, y: 2}, {x: 2, y: 0}, {x: 3, y: 1}])!, {name: 'A', unit: null}, {name: 'B', unit: null}, []);
  assert.match(flatLines.map(l => l.text).join(' '), /incluye el cero/);
});
