import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCatalog, parseScenarioSet } from '../../src/data/schema.ts';
import { DEFAULT_WEIGHTS, RANKING_VARIABLES, rankRuns, type Weights } from '../../src/data/ranking.ts';

const read = async (name: string) => JSON.parse(await readFile(new URL('../../src/data/' + name, import.meta.url), 'utf8'));
const catalog = parseCatalog(await read('catalog.v2.json'));
const set = parseScenarioSet(await read('scenarios.json'));
const scenario = (id: string) => set.scenarios.find(s => s.id === id)!;

test('RF-10 · los escenarios versionados resuelven sus fuentes y declaran cada supuesto', () => {
  assert.ok(set.scenarios.length >= 4);
  const ids = new Set(set.sources.map(s => s.id));
  for (const s of set.scenarios) for (const key of ['gravity', 'pressure', 'oxygen', 'flow'] as const) {
    const p = s[key];
    assert.ok(p.sourceId === null ? p.assumption : ids.has(p.sourceId), `${s.id}.${key}`);
  }
  assert.equal(scenario('LUNA-AIRE').gravity.value, 1.6);
  assert.equal(scenario('LUNA-AIRE').gravity.assumption, false);
  assert.equal(scenario('MARTE-HABITAT').oxygen.assumption, true);
});

test('RF-12 · misma entrada, mismo orden y mismo desglose', () => {
  const a = rankRuns(catalog, scenario('ISS-CABINA'), DEFAULT_WEIGHTS);
  const b = rankRuns(structuredClone(catalog), structuredClone(scenario('ISS-CABINA')), {...DEFAULT_WEIGHTS});
  assert.deepEqual(a, b);
  assert.equal(a.length, catalog.runs.length);
  for (let i = 1; i < a.length; i++) {
    assert.ok(a[i - 1].score > a[i].score || (a[i - 1].score === a[i].score && a[i - 1].runId < a[i].runId), 'orden descendente con desempate por ID');
  }
});

test('RF-12 · una variable ausente no se imputa: reduce la cobertura y queda marcada', () => {
  const flex = rankRuns(catalog, scenario('ISS-CABINA'), DEFAULT_WEIGHTS).find(r => r.runId === 'FLEX-005')!;
  const flow = flex.breakdown.find(b => b.variable === 'flow')!;
  assert.equal(flow.status, 'ausente');
  assert.equal(flow.runValue, null);
  assert.equal(flow.contribution, 0);
  assert.ok(flex.coverage < 1);
  const present = flex.breakdown.filter(b => b.status !== 'ausente');
  const total = present.reduce((s, b) => s + b.weight, 0);
  assert.ok(Math.abs(flex.score - present.reduce((s, b) => s + b.weight * b.similarity, 0) / total) < 1e-12);
});

test('RF-12 · el desglose usa los valores normalizados publicados y sus unidades', () => {
  const r = rankRuns(catalog, scenario('ISS-CABINA'), DEFAULT_WEIGHTS).find(x => x.runId === 'SAFFIRE-V-2')!;
  const get = (v: string) => r.breakdown.find(b => b.variable === v)!;
  assert.deepEqual([get('pressure').runValue, get('pressure').unit], [70.7, 'kPa']);
  assert.deepEqual([get('oxygen').runValue, get('oxygen').unit], [26.2, '%']);
  assert.deepEqual([get('flow').runValue, get('flow').unit], [0.2, 'm/s']);
  assert.equal(get('pressure').kind, 'DATO PUBLICADO');
});

test('RF-12 · un peso cero elimina la variable del cálculo; pesos inválidos se rechazan', () => {
  const onlyOxygen: Weights = {oxygen: 1, pressure: 0, flow: 0, gravity: 0};
  for (const r of rankRuns(catalog, scenario('ISS-CABINA'), onlyOxygen)) {
    assert.equal(r.score, r.breakdown.find(b => b.variable === 'oxygen')!.similarity);
  }
  assert.throws(() => rankRuns(catalog, scenario('ISS-CABINA'), {...DEFAULT_WEIGHTS, flow: -1}), RangeError);
  assert.throws(() => rankRuns(catalog, scenario('ISS-CABINA'), {oxygen: 0, pressure: 0, flow: 0, gravity: 0}), RangeError);
  assert.throws(() => rankRuns(catalog, scenario('ISS-CABINA'), {...DEFAULT_WEIGHTS, oxygen: Number.NaN}), RangeError);
});

test('RF-12 · sin datos de gravedad parcial, Luna y Marte no se extrapolan desde microgravedad', () => {
  for (const id of ['LUNA-AIRE', 'MARTE-HABITAT']) {
    for (const r of rankRuns(catalog, scenario(id), DEFAULT_WEIGHTS)) {
      const g = r.breakdown.find(b => b.variable === 'gravity')!;
      assert.equal(g.similarity, 0);
      assert.equal(g.kind, 'SUPUESTO');
      assert.match(g.note, /gravedad parcial/);
    }
  }
});

test('RF-12 · la similitud está acotada en [0, 1], nunca es NaN y el resultado se rotula como RANKING', () => {
  for (const s of set.scenarios) for (const r of rankRuns(catalog, s, DEFAULT_WEIGHTS)) {
    assert.equal(r.kind, 'RANKING');
    assert.ok(r.score >= 0 && r.score <= 1 && Number.isFinite(r.score));
    assert.ok(r.coverage > 0 && r.coverage <= 1);
    assert.match(r.disclaimer, /no es una evaluación de riesgo/i);
    for (const b of r.breakdown) assert.ok(b.similarity >= 0 && b.similarity <= 1);
  }
  assert.deepEqual([...RANKING_VARIABLES], ['oxygen', 'pressure', 'flow', 'gravity']);
});

test('RF-44 · la atmósfera de exploración lunar usa las cotas publicadas en el reto oficial (O₂ ≥ 30 %, ≤ 10,2 psi)', async () => {
  const {ENGINE_LIMITS} = await import('../../src/sim-engine/model.ts');
  const luna = scenario('LUNA-EXPLORACION');
  const reto = set.sources.find(s => s.id === 'SPACEAPPS-2026-FLAME')!;
  assert.deepEqual([luna.oxygen.value, luna.oxygen.unit, luna.oxygen.sourceId, luna.oxygen.assumption], [30, '%', 'SPACEAPPS-2026-FLAME', false]);
  // 10,2 psi × 6,894757 kPa/psi = 70,33 kPa: se conserva la conversión y la cifra original en el extracto.
  assert.deepEqual([luna.pressure.value, luna.pressure.unit, luna.pressure.sourceId, luna.pressure.assumption], [70.3, 'kPa', 'SPACEAPPS-2026-FLAME', false]);
  assert.match(reto.excerpt, /30 %/);
  assert.match(reto.excerpt, /10,2 psi/);
  assert.match(reto.locator, /POTENTIAL CONSIDERATIONS/);
  assert.doesNotMatch(luna.description, /Ferkul|PENDIENTE/);
  // Marte no tiene cifra publicada: sigue siendo SUPUESTO, aunque reutilice los valores lunares.
  assert.equal(scenario('MARTE-HABITAT').oxygen.assumption, true);
  assert.equal(scenario('MARTE-HABITAT').oxygen.sourceId, null);
  for (const s of set.scenarios) {
    assert.ok(s.pressure.value >= ENGINE_LIMITS.pressure.min && s.pressure.value <= ENGINE_LIMITS.pressure.max, `${s.id}: presión dentro del contrato del motor`);
    assert.ok(s.oxygen.value >= ENGINE_LIMITS.oxygen.min && s.oxygen.value <= ENGINE_LIMITS.oxygen.max, `${s.id}: O₂ dentro del contrato del motor`);
  }
});
