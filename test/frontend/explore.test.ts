import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCatalog } from '../../src/data/schema.ts';
import { compareRuns, EMPTY_EXPLORER_FILTERS, filterRuns, MAX_COMPARE } from '../../src/data/explore.ts';

const catalog = parseCatalog(JSON.parse(await readFile(new URL('../../src/data/catalog.v2.json', import.meta.url), 'utf8')));
const ids = (runs: {id: string}[]) => runs.map(r => r.id);

test('RF-09 · sin filtros aparecen todas las corridas; los filtros categóricos combinan', () => {
  assert.equal(filterRuns(catalog, EMPTY_EXPLORER_FILTERS).length, 6);
  assert.deepEqual(ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, investigation: 'FLEX'})), ['FLEX-005', 'FLEX-006']);
  assert.deepEqual(ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, axis: 'prevencion', q: 'algodon'})), ['SAFFIRE-V-2']);
  assert.deepEqual(ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, q: '  saffire iii '})), ['SAFFIRE-III-1']);
});

test('RF-09 · los rangos usan valores normalizados (kPa, %, m/s) y respetan los faltantes', () => {
  assert.deepEqual(ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, pressure: [60, 80]})), ['SAFFIRE-V-2']);
  assert.deepEqual(ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, oxygen: [22, 40]})), ['SAFFIRE-IV-1', 'SAFFIRE-V-2']);
  const flowWithMissing = ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, flow: [0.22, 0.3]}));
  assert.deepEqual(flowWithMissing, ['FLEX-005', 'FLEX-006', 'SAFFIRE-III-1'], 'FLEX no reporta flujo y se conserva marcado');
  assert.deepEqual(ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, flow: [0.22, 0.3], includeMissing: false})), ['SAFFIRE-III-1']);
  assert.throws(() => filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, oxygen: [30, 20]}), RangeError);
});

test('RF-09 · comparar tres corridas marca igualdades, diferencias y faltantes con unidad original', () => {
  const c = compareRuns(catalog, ['SAFFIRE-I-1', 'SAFFIRE-III-1', 'FLEX-005']);
  const row = (key: string) => c.rows.find(r => r.key === key)!;
  assert.equal(row('oxygen').relation, 'igual');
  assert.equal(row('flow').relation, 'faltante');
  assert.deepEqual(row('flow').missing, ['FLEX-005']);
  assert.equal(row('flow').cells[2]!.value, null, 'campo conocido sin valor: se conserva con su fuente');
  assert.equal(row('burnTime').relation, 'faltante');
  assert.deepEqual(row('oxygen').cells.map(x => x && x.unit), ['% mol', '% mol', '% mol']);
});

test('RF-09 · presión en mmHg y kPa se compara por su valor normalizado sin perder la unidad original', () => {
  const c = compareRuns(catalog, ['FLEX-005', 'SAFFIRE-I-1']);
  const p = c.rows.find(r => r.key === 'pressure')!;
  assert.deepEqual(p.cells.map(x => x && x.unit), ['mmHg', 'kPa']);
  assert.equal(p.relation, 'difiere');
  assert.equal(p.note, 'Comparado en kPa normalizados: 101.325 kPa frente a 100 kPa.');
});

test('RF-09 · los avisos explican por qué el conjunto no es un experimento controlado', () => {
  const mixed = compareRuns(catalog, ['FLEX-005', 'SAFFIRE-I-1', 'SAFFIRE-V-2']);
  assert.ok(mixed.warnings.some(w => /investigaciones distintas/.test(w)));
  assert.ok(mixed.warnings.some(w => /fenómenos distintos/.test(w)));
  assert.ok(mixed.warnings.some(w => /no es un experimento controlado/.test(w)));
  const pair = compareRuns(catalog, ['SAFFIRE-I-1', 'SAFFIRE-III-1']);
  assert.ok(!pair.warnings.some(w => /investigaciones distintas/.test(w)));
});

test('RF-09 · la comparación exige de 2 a MAX_COMPARE corridas distintas y conocidas', () => {
  assert.throws(() => compareRuns(catalog, ['FLEX-005']), RangeError);
  assert.throws(() => compareRuns(catalog, ['FLEX-005', 'FLEX-005']), RangeError);
  assert.throws(() => compareRuns(catalog, ['FLEX-005', 'NO-EXISTE']), RangeError);
  assert.equal(MAX_COMPARE, 6);
  assert.doesNotThrow(() => compareRuns(catalog, catalog.runs.map(r => r.id)));
});

test('RF-09 · un rango abierto por un lado funciona y uno con texto no numérico se rechaza', () => {
  assert.deepEqual(ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, oxygen: [22, Infinity]})), ['SAFFIRE-IV-1', 'SAFFIRE-V-2']);
  assert.deepEqual(ids(filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, pressure: [-Infinity, 80]})), ['SAFFIRE-V-2']);
  assert.throws(() => filterRuns(catalog, {...EMPTY_EXPLORER_FILTERS, flow: [Number.NaN, 1]}), RangeError);
});
