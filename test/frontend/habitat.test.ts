/** RF-46 · Relevancia de las 19 investigaciones PSI para cada hábitat tripulado del reto. Es un RANKING de evidencia, no de riesgo. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parseInventory } from '../../src/data/psi/inventory.ts';
import { parseScenarioSet } from '../../src/data/schema.ts';
import type { TableRecord } from '../../src/data/psi/ingest.ts';
import { atmosphereRanges, HABITAT_CRITERIA, HABITAT_PROFILES, rankHabitat } from '../../src/data/habitat.ts';

const root = new URL('../../', import.meta.url);
const read = async (path: string) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const inventory = parseInventory(await read('data/psi/inventario.json'));
const scenarios = parseScenarioSet(await read('src/data/scenarios.json'));
const files = (await readdir(new URL('data/psi/tablas/', root))).filter(f => f.endsWith('.json'));
const tables: TableRecord[] = (await Promise.all(files.map(f => read('data/psi/tablas/' + f)))).flatMap((f: {tablas: TableRecord[]}) => f.tablas);
const rank = (id: string) => rankHabitat(HABITAT_PROFILES.find(p => p.id === id)!, inventory, tables, scenarios);

test('RF-46 · los perfiles cubren los cinco hábitats del reto y toman su atmósfera de los escenarios con fuente o SUPUESTO', () => {
  const labels = HABITAT_PROFILES.map(p => p.label).join(' ');
  for (const h of ['Nave', 'estación', 'Base lunar', 'rover presurizado', 'Base marciana']) assert.match(labels, new RegExp(h));
  const luna = rank('luna');
  assert.deepEqual([luna.habitat.oxygen.value, luna.habitat.oxygen.assumption], [30, false]);
  assert.deepEqual([luna.habitat.pressure.value, luna.habitat.pressure.assumption], [70.3, false]);
  assert.equal(rank('microgravedad').habitat.oxygen.assumption, true);
});

test('RF-46 · ordena las 19 investigaciones de forma determinista, con desglose que suma la puntuación', () => {
  const a = rank('luna');
  assert.deepEqual(a, rank('luna'));
  assert.equal(a.rows.length, inventory.investigaciones.length);
  for (const r of a.rows) {
    assert.equal(r.score, r.breakdown.reduce((s, b) => s + b.points, 0), r.psiId);
    assert.ok(r.score <= r.max);
  }
  for (let i = 1; i < a.rows.length; i++) {
    const [p, q] = [a.rows[i - 1], a.rows[i]];
    assert.ok(p.score > q.score || (p.score === q.score && Number(p.psiId.slice(4)) < Number(q.psiId.slice(4))), 'orden descendente y desempate por número PSI');
  }
  assert.equal(a.kind, 'RANKING');
  assert.match(a.note, /no (es|mide) (un )?riesgo/i);
});

test('RF-46 · los rangos de O₂ y presión salen de columnas numéricas de las tablas, convertidos a % y kPa', () => {
  const r = atmosphereRanges(tables);
  const flex = r.get('PSI-69')!;
  assert.deepEqual([flex.oxygen!.min, flex.oxygen!.max], [12, 34]);
  assert.ok(Math.abs(flex.pressure!.max - 2319.9 * 0.133322) < 0.01);
  assert.deepEqual([r.get('PSI-159')!.oxygen!.max], [85]);
  assert.equal(r.get('PSI-26')?.oxygen ?? null, null, 'BASS no publica O₂ numérico en su tabla');
});

test('RF-46 · en la base lunar puntúan las investigaciones que ensayaron 30 % de O₂ o más y 70,3 kPa', () => {
  const luna = rank('luna');
  const cover = (id: string) => luna.rows.find(r => r.psiId === id)!.breakdown.find(b => b.id === 'oxigeno')!;
  assert.ok(cover('PSI-69').points > 0, 'FLEX llega a 34 %');
  assert.ok(cover('PSI-159').points > 0, 'CFI-G llega a 85 %');
  assert.equal(cover('PSI-25').points, 0, 'BASS-II llega a 22,2 %');
  assert.match(cover('PSI-26').detail, /no reportado/);
});

test('RF-46 · la gravedad parcial no se puntúa: PSI no tiene datos y el desglose lo dice', () => {
  for (const id of ['luna', 'marte']) {
    const g = rank(id).rows[0].breakdown.find(b => b.id === 'gravedad')!;
    assert.equal(g.points, 0);
    assert.match(g.detail, /gravedad parcial/);
  }
  const micro = rank('microgravedad').rows[0].breakdown.find(b => b.id === 'gravedad')!;
  assert.equal(micro.points, micro.max);
});

test('RF-46 · cada criterio declara su origen y peso, y la subárea de PSI distingue la seguridad contra incendios', () => {
  assert.ok(HABITAT_CRITERIA.every(c => c.max > 0 && c.origin.length > 0));
  const micro = rank('microgravedad');
  const sub = (id: string) => micro.rows.find(r => r.psiId === id)!.breakdown.find(b => b.id === 'subarea')!.points;
  assert.ok(sub('PSI-25') > 0, 'BASS-II · Spacecraft Fire Safety');
  assert.equal(sub('PSI-39'), 0, 'CFI · Droplets');
  assert.ok(micro.rows.findIndex(r => r.psiId === 'PSI-25') < micro.rows.findIndex(r => r.psiId === 'PSI-22'));
});
