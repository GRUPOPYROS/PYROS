/** RF-32 a RF-35 · Lógica del Centro de inteligencia SI: facetas con datos, selección coordinada, gráficas sin series
 * inventadas, ensayos comparables, clasificaciones separadas y resumen con fuente o cálculo por cifra. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCatalog, parseScenarioSet } from '../../src/data/schema.ts';
import { parseInventory, manifestSchema } from '../../src/data/psi/inventory.ts';
import { ingestFile } from '../../src/data/psi/ingest.ts';
import {
  CENTRO_FILTERS, centroFacets, selectRuns, chartVariables, scatter, d2Curves, psiSeries, psiStatus, psiChartColumns,
  comparableGroups, evidenceCoverage, classifications, selectionSummary, suggestedQuestion,
} from '../../src/data/centro.ts';

const read = async (path: string) => JSON.parse(await readFile(new URL('../../' + path, import.meta.url), 'utf8'));
const catalog = parseCatalog(await read('src/data/catalog.v2.json'));
const scenarios = parseScenarioSet(await read('src/data/scenarios.json'));
const inventory = parseInventory(await read('data/psi/inventario.json'));
const manifest = manifestSchema.parse(await read('data/psi/manifest.json'));
const runs = (...ids: string[]) => ids.map(id => catalog.runs.find(r => r.id === id)!);

test('RF-32 · solo aparecen facetas con al menos dos valores y el entorno se informa sin filtro', () => {
  const {facets, fixed} = centroFacets(catalog, inventory);
  const keys = facets.map(f => f.key);
  assert.deepEqual(keys, ['program', 'psiId', 'fuel', 'type', 'oxygen', 'pressure', 'flow']);
  assert.deepEqual(facets.find(f => f.key === 'flow')!.range, [0.2, 0.25]);
  assert.equal(facets.find(f => f.key === 'flow')!.missing, 2, 'las gotas FLEX no reportan flujo');
  const program = facets.find(f => f.key === 'program')!;
  assert.equal(program.options.length, 12, 'los 12 programas del reto');
  assert.equal(program.options.find(o => o.value === 'ACME')!.runs, 0);
  assert.equal(program.options.find(o => o.value === 'FLEX')!.runs, 2);
  assert.equal(program.options.find(o => o.value === 'SAFFIRE')!.runs, 4);
  assert.deepEqual(facets.find(f => f.key === 'fuel')!.options.map(o => o.value), ['Metanol', 'SIBAL', 'Tejido de algodón']);
  const oxygen = facets.find(f => f.key === 'oxygen')!;
  assert.deepEqual(oxygen.range, [21, 26.2]);
  const env = fixed.find(f => f.label === 'Entorno')!;
  assert.match(env.value, /microgravedad/i);
  assert.match(env.note, /no se puede filtrar/);
});

test('RF-32 · filtrar por programa, combustible o rango de O₂ cambia la selección; un programa sin corridas queda vacío', () => {
  assert.deepEqual(selectRuns(catalog, CENTRO_FILTERS).map(r => r.id), catalog.runs.map(r => r.id));
  assert.deepEqual(selectRuns(catalog, {...CENTRO_FILTERS, program: 'FLEX'}).map(r => r.id), ['FLEX-005', 'FLEX-006']);
  assert.deepEqual(selectRuns(catalog, {...CENTRO_FILTERS, fuel: 'SIBAL'}).map(r => r.id), ['SAFFIRE-I-1', 'SAFFIRE-III-1', 'SAFFIRE-IV-1']);
  assert.deepEqual(selectRuns(catalog, {...CENTRO_FILTERS, oxygen: [22, 30]}).map(r => r.id), ['SAFFIRE-IV-1', 'SAFFIRE-V-2']);
  assert.deepEqual(selectRuns(catalog, {...CENTRO_FILTERS, program: 'ACME'}), []);
  assert.throws(() => selectRuns(catalog, {...CENTRO_FILTERS, oxygen: [30, 20]}), RangeError);
});

test('RF-32 · la cobertura PSI sale del manifiesto real: las tablas experimentales están integradas y cada programa queda parcial', () => {
  const all = psiStatus(inventory, manifest, '');
  assert.equal(all.length, 12);
  assert.deepEqual(all.map(p => p.estado), Array(12).fill('parcial'), 'los volúmenes completos de varios TB siguen pendientes (RF-17)');
  const tablas = all.flatMap(p => p.investigaciones).flatMap(i => i.activos.filter(a => a.tipo === 'tabla-experimental').map(a => [i.psiId, a.estado]));
  assert.equal(tablas.length, 18, '18 investigaciones publican tabla experimental (PSI-23 no)');
  assert.ok(tablas.every(([, estado]) => estado === 'integrado'), JSON.stringify(tablas));
  const flex = psiStatus(inventory, manifest, 'FLEX');
  assert.deepEqual(flex.map(p => p.programa), ['FLEX']);
  assert.equal(flex[0].investigaciones[0].psiId, 'PSI-69');
  assert.match(flex[0].investigaciones[0].url, /psi\.nasa\.gov\/physci\/repo\/data\/investigations\/PSI-69$/);
});

test('RF-33 · la dispersión usa valores publicados con unidad, fuente por punto, n y corridas sin dato', () => {
  const vars = chartVariables(runs('SAFFIRE-I-1', 'SAFFIRE-III-1', 'SAFFIRE-IV-1', 'SAFFIRE-V-2', 'FLEX-005'));
  assert.ok(vars.some(v => v.key === 'flow') && vars.some(v => v.key === 'steadyLength'));
  assert.ok(!vars.some(v => v.key === 'burnTime'), 'una variable con un solo valor no se ofrece');
  const s = scatter(runs('SAFFIRE-I-1', 'SAFFIRE-III-1', 'SAFFIRE-IV-1', 'SAFFIRE-V-2', 'FLEX-005'), 'flow', 'steadyLength');
  assert.equal(s.n, 4);
  assert.equal(s.x.unit, 'cm/s');
  assert.equal(s.y.unit, 'cm');
  assert.deepEqual(s.points.map(p => [p.runId, p.x, p.y]), [['SAFFIRE-I-1', 20, 4], ['SAFFIRE-III-1', 25, 5], ['SAFFIRE-IV-1', 20, 8.5], ['SAFFIRE-V-2', 20, 10]]);
  assert.ok(s.points.every(p => p.sources.length >= 1 && p.sources.every(id => catalog.sources.some(x => x.id === id))));
  assert.deepEqual(s.missing.map(m => m.runId), ['FLEX-005']);
  assert.equal(s.kind, 'DATO PUBLICADO');
});

test('RF-33 · la presión se compara en kPa normalizados cuando las unidades originales difieren', () => {
  const s = scatter(runs('FLEX-005', 'SAFFIRE-V-2', 'SAFFIRE-I-1'), 'pressure', 'oxygen');
  assert.equal(s.x.unit, 'kPa');
  assert.match(s.x.note, /normaliz/);
  assert.deepEqual(s.points.map(p => p.x), [101.325, 70.7, 100]);
});

test('RF-33 · la ley d² se calcula con D₀ y K publicados y se contrasta con el tiempo publicado', () => {
  const [a, b] = d2Curves(runs('FLEX-005', 'FLEX-006', 'SAFFIRE-V-2'));
  assert.equal(a.runId, 'FLEX-005');
  assert.equal(a.kind, 'RESULTADO DEL MODELO');
  assert.equal(a.points[0].d2, 1.92 ** 2);
  assert.ok(Math.abs(a.points.at(-1)!.d2 - 0.81 ** 2) < 1e-9, 'termina en el diámetro de extinción publicado');
  assert.ok(Math.abs(a.duration - (1.92 ** 2 - 0.81 ** 2) / 0.48) < 1e-9);
  assert.equal(a.published.burnTime, 6.34);
  assert.ok(Math.abs(a.difference.seconds - (a.duration - 6.34)) < 1e-9);
  assert.ok(Math.abs(b.difference.relative) > 0.15, 'FLEX-006 no reproduce su tiempo publicado y se dice');
  assert.match(a.formula, /d² = d₀² − K·t/);
  assert.equal(d2Curves(runs('SAFFIRE-V-2')).length, 0, 'un sólido no tiene ley d²');
});

test('RF-33 · una tabla PSI ingerida se grafica con archivo y sha256; sin tabla no hay puntos', () => {
  // Fixture SOLO de prueba: tres filas sintéticas, nunca se versiona en data/psi.
  const csv = 'Ambient pressure; kPa,Burn time (s),Note\n101.3,6.1,a\n,5.2,b\n70.7,4.4,\n';
  const {table} = ingestFile({psiId: 'PSI-69', path: 'raw/PSI-69/experimental_table.csv', bytes: new TextEncoder().encode(csv), license: 'CC0-1.0', expectedRows: 3, now: '2026-12-07'});
  const s = psiSeries(table!, 'Ambient pressure', 'Burn time');
  assert.equal(s.n, 2);
  assert.equal(s.x.unit, 'kPa');
  assert.equal(s.y.unit, 's');
  assert.deepEqual(s.missingRows, [2]);
  assert.equal(s.source.sha256, table!.procedencia.sha256);
  assert.throws(() => psiSeries(table!, 'Note', 'Burn time'), TypeError);
});

test('RF-33 · la tabla PSI-69 ingerida conserva fila, unidad y fuente, y coincide con FLEX-005 del catálogo', async () => {
  const [table] = (await read('data/psi/tablas/PSI-69.json')).tablas;
  const entry = manifest.files.find(f => f.psiId === 'PSI-69' && f.asset === 'tabla-experimental')!;
  assert.equal(table.procedencia.sha256, entry.sha256, 'la tabla versionada es la del manifiesto');
  assert.equal(table.filas.length, inventory.investigaciones.find(i => i.psiId === 'PSI-69')!.filasTablaExperimental! - 1, 'PSI cuenta la cabecera');
  assert.equal(entry.bytes, 24_776, 'archivo original de PSI, en Windows-1252');
  const col = (name: string) => table.columnas.findIndex((c: {name: string}) => c.name === name);
  const row = table.filas.find((r: unknown[]) => r[col('FLEX Identifier')] === '30CAL03');
  const flex005 = runs('FLEX-005')[0];
  const value = (key: string) => Number(flex005.measurements.find(m => m.key === key)!.value);
  assert.equal(row[col('Burning rate')], value('burnRate'), 'K publicado');
  assert.equal(Number(row[col('Burn time')]), value('burnTime'));
  assert.equal(Number(row[col('Droplet initial diameter')]), value('initialDiameter'));
  const {numeric, x, y, unplottable} = psiChartColumns(table);
  assert.ok(numeric.every(c => !c.name.includes('#')), 'el contador de ensayos no se grafica');
  assert.equal(x, 'O initial ambient composition');
  assert.equal(y, 'Burning rate');
  assert.deepEqual(unplottable.map(c => c.name), ['Burn time'], 'la fuente mezcla números con «~»: no se convierten; «–» ya es dato ausente');
  const s = psiSeries(table, x, y);
  assert.equal(s.n + s.missingRows.length, 274);
  assert.ok(s.n > 240 && s.points.every(p => p.x > 0 && p.x < 1), 'fracción molar de O₂ tal como se publica');
});

test('RF-33 · los ensayos comparables declaran criterios y separan lo que no cumple', () => {
  const r = comparableGroups(catalog, runs('FLEX-005', 'FLEX-006', 'SAFFIRE-I-1', 'SAFFIRE-III-1', 'SAFFIRE-IV-1', 'SAFFIRE-V-2'));
  assert.ok(r.criteria.length >= 5 && r.criteria.some(c => /O₂/.test(c)) && r.criteria.some(c => /SUPUESTO/.test(c)));
  const flex = r.groups.find(g => g.runIds.includes('FLEX-005'))!;
  assert.deepEqual(flex.runIds, ['FLEX-005', 'FLEX-006']);
  assert.ok(flex.notes.some(n => /flujo/i.test(n) && /no reportado/i.test(n)));
  assert.ok(flex.differs.some(d => /diámetro inicial/i.test(d)));
  const saffire = r.groups.find(g => g.runIds.includes('SAFFIRE-I-1'))!;
  assert.deepEqual(saffire.runIds, ['SAFFIRE-I-1', 'SAFFIRE-III-1']);
  assert.ok(r.singles.some(s => s.runId === 'SAFFIRE-V-2' && /material/i.test(s.reason)));
  assert.ok(r.singles.some(s => s.runId === 'SAFFIRE-IV-1'));
});

test('RF-34 · cobertura de evidencia, similitud y riesgo quedan separados y ninguno se llama riesgo salvo el riesgo', () => {
  const cov = evidenceCoverage(catalog, runs('FLEX-005', 'SAFFIRE-V-2'));
  const flex = cov.find(c => c.runId === 'FLEX-005')!;
  assert.equal(flex.reported, 6);
  assert.equal(flex.known, 7);
  assert.ok(flex.breakdown.some(b => b.key === 'flow' && b.status === 'no reportado'));
  assert.equal(flex.uncertainty, 0);
  assert.deepEqual(flex.sources, ['FLEX-005-IX']);
  const scenario = scenarios.scenarios[0];
  const c = classifications(catalog, runs('FLEX-005', 'SAFFIRE-V-2'), scenario);
  assert.deepEqual(c.map(x => x.id), ['similitud', 'cobertura', 'riesgo']);
  assert.ok(!/riesgo/i.test(c[0].title) && !/riesgo/i.test(c[1].title));
  assert.match(c[0].criterion, /no es una evaluación de riesgo/i);
  assert.equal(c[2].available, false);
  assert.ok(c[2].missing.length >= 4);
  assert.deepEqual(c[0].rows.map(r => r.runId).sort(), ['FLEX-005', 'SAFFIRE-V-2']);
});

test('RF-35 · el resumen enlaza cada cifra a una fuente o a un cálculo y la pregunta sugerida nombra la selección', () => {
  const sel = runs('FLEX-005', 'FLEX-006');
  const summary = selectionSummary(catalog, sel);
  assert.ok(summary.length >= 3);
  for (const st of summary) {
    assert.ok(st.refs.length > 0, `sin referencia: ${st.text}`);
    for (const ref of st.refs) assert.ok(ref.type === 'calculo' ? ref.detail.length > 0 : catalog.sources.some(s => s.id === ref.id), ref.id);
  }
  assert.ok(summary.some(s => s.kind === 'RESULTADO DEL MODELO' && /d²/.test(s.text)));
  assert.ok(summary.some(s => /no permite atribuir/.test(s.text)), 'incluye el límite de la comparación');
  assert.deepEqual(selectionSummary(catalog, []), []);
  assert.match(suggestedQuestion(sel), /FLEX-005.*FLEX-006/);
  assert.equal(suggestedQuestion([]), null);
});
