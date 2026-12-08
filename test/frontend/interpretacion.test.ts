/** RF-49 · Interpretación sin servidor: reglas deterministas en el navegador, prudentes y con su base declarada. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parseCatalog, parseScenarioSet } from '../../src/data/schema.ts';
import { parseInventory } from '../../src/data/psi/inventory.ts';
import type { TableRecord } from '../../src/data/psi/ingest.ts';
import { HABITAT_PROFILES, rankHabitat } from '../../src/data/habitat.ts';
import { comparisonInsights, habitatInsights, INSIGHT_METHOD, selectionInsights, type Insight } from '../../src/data/insights.ts';

const root = new URL('../../', import.meta.url);
const read = async (path: string) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const catalog = parseCatalog(await read('src/data/catalog.v2.json'));
const inventory = parseInventory(await read('data/psi/inventario.json'));
const scenarios = parseScenarioSet(await read('src/data/scenarios.json'));
const files = (await readdir(new URL('data/psi/tablas/', root))).filter(f => f.endsWith('.json'));
const tables: TableRecord[] = (await Promise.all(files.map(f => read('data/psi/tablas/' + f)))).flatMap((f: {tablas: TableRecord[]}) => f.tablas);
const habitat = (id: string) => habitatInsights(rankHabitat(HABITAT_PROFILES.find(p => p.id === id)!, inventory, tables, scenarios), inventory, tables);
/** Mismo criterio que Pyro: la interpretación no atribuye causas, no predice ni valora la seguridad. */
const CAUSAL = /\bporque\b|debido a|se debe|sugiere|implica|probablemente|significa que|demuestra|recomiend|es seguro|peligros|provoca|causa/i;
const text = (xs: Insight[]) => xs.map(i => `${i.text} ${i.caveat}`).join('\n');
function prudent(xs: Insight[]) {
  assert.ok(xs.length > 0);
  for (const i of xs) {
    assert.equal(i.kind, 'INTERPRETACIÓN DE IA');
    assert.ok(i.basis.length > 0, `declara su base: ${i.text}`);
    assert.ok(i.caveat.length > 0, `lleva advertencia: ${i.text}`);
    assert.doesNotMatch(`${i.text} ${i.caveat}`, CAUSAL);
  }
}

test('RF-49 · el método se declara: reglas en el navegador, sin modelo', () => {
  assert.match(INSIGHT_METHOD, /reglas/);
  assert.match(INSIGHT_METHOD, /sin modelo/);
});

test('RF-49 · con una sola condición cambiada describe una covariación entre dos ensayos, no una causa', () => {
  const xs = comparisonInsights(catalog, ['FLEX-005', 'FLEX-006']);
  prudent(xs);
  const t = text(xs);
  assert.match(t, /solo cambió .*diámetro inicial/i);
  assert.match(t, /covariación/);
  assert.match(t, /tiempo de combustión/i, 'nombra las observaciones que difieren');
  assert.match(t, /velocidad de aire.*no se puede descartar/i, 'una condición sin dato no se da por igual');
  assert.deepEqual(xs[0].basis, ['FLEX-005', 'FLEX-006']);
});

test('RF-49 · con varias condiciones o campañas distintas no atribuye la diferencia a ninguna', () => {
  const xs = comparisonInsights(catalog, ['SAFFIRE-I-1', 'SAFFIRE-III-1']);
  prudent(xs);
  assert.match(text(xs), /cambiaron a la vez .*velocidad de aire.*campaña/i);
  assert.match(text(xs), /no se puede atribuir/);
  assert.doesNotMatch(text(xs), /covariación/);
});

test('RF-49 · la selección se interpreta por grupos comparables y, sin ellos, con todas sus corridas', () => {
  const all = selectionInsights(catalog, catalog.runs);
  prudent(all);
  assert.ok(all.some(i => i.basis.join() === 'FLEX-005,FLEX-006'));
  assert.deepEqual(selectionInsights(catalog, catalog.runs.slice(0, 1)), []);
  prudent(selectionInsights(catalog, catalog.runs.filter(r => ['FLEX-005', 'SAFFIRE-V-2'].includes(r.id))));
});

test('RF-49 · hábitat lunar: tablas que cubren 30 % de O₂ y vacío de sólidos, con gravedad parcial sin datos', () => {
  const xs = habitat('luna');
  prudent(xs);
  const t = text(xs);
  assert.match(t, /PSI-10.*PSI-159.*PSI-69|PSI-10.*PSI-69/s);
  assert.match(t, /ninguna tabla .*sólidos.*30 %/i);
  assert.match(t, /22,2 %.*PSI-25/);
  assert.match(t, /gravedad parcial/);
  assert.ok(xs.some(i => i.basis.includes('PSI-25')));
});

test('RF-49 · en microgravedad no habla de gravedad parcial y avisa si el O₂ del hábitat es un SUPUESTO', () => {
  const t = text(habitat('microgravedad'));
  assert.doesNotMatch(t, /gravedad parcial/);
  assert.match(t, /SUPUESTO/);
});
