import test from 'node:test';
import assert from 'node:assert/strict';
import { assignSlot, upsertHistory } from '../../src/frontend/viewmodels/comparison.logic.ts';
import { filterRecords, EMPTY_FILTERS } from '../../src/frontend/viewmodels/catalog.logic.ts';
import { orderCitations } from '../../src/frontend/viewmodels/scientist.logic.ts';
import { parseSnapshot } from '../../src/frontend/viewmodels/simulation.logic.ts';
import { DEFAULT_CONDITIONS } from '../../src/sim-engine/model.ts';
import type { Experiment } from '../../src/frontend/research.ts';

const rec = (id: string, fuel: string, type: string, oxygen: string | null, platform = 'ISS'): Experiment => ({
  id, title: 'Ensayo ' + id, program: id.split('-')[0], platform, fuel, type, summary: '', limitation: '',
  conditions: [{key: 'oxygen', label: 'Oxígeno', value: oxygen, unit: '%', sourceId: 's1'}],
  observations: [], sources: [{id: 's1', title: 't', locator: 'l', excerpt: 'e', url: 'https://nasa.gov'}],
});
const records = [rec('FLEX-1', 'Metanol', 'Gota', '21'), rec('SAFFIRE-2', 'Algodón-fibra de vidrio', 'Tejido', '21', 'Cygnus'), rec('FLEX-3', 'Heptano', 'Gota', null)];

test('ViewModel de comparación: asignar un ID a A conserva B o intercambia si coincide', () => {
  assert.deepEqual(assignSlot(['A1', 'B1'], 'C1', 'A'), ['C1', 'B1']);
  assert.deepEqual(assignSlot(['A1', 'B1'], 'B1', 'A'), ['B1', 'A1']);
  assert.deepEqual(assignSlot(['A1', 'B1'], 'A1', 'B'), ['B1', 'A1']);
  assert.deepEqual(assignSlot(['A1', 'B1'], 'C1', 'B'), ['A1', 'C1']);
});
test('ViewModel de comparación: guardar un par existente lo mueve al inicio sin duplicarlo', () => {
  const h = [{key: 'x', a: 'A', b: 'B', savedAt: 1}, {key: 'y', a: 'C', b: 'D', savedAt: 2}];
  const result = upsertHistory(h, {key: 'y', a: 'C', b: 'D', savedAt: 3});
  assert.deepEqual(result.map(v => [v.key, v.savedAt]), [['y', 3], ['x', 1]]);
});
test('ViewModel del catálogo: filtra por combustible, tipo, oxígeno y texto sin tildes', () => {
  assert.deepEqual(filterRecords(records, EMPTY_FILTERS).map(r => r.id), ['FLEX-1', 'SAFFIRE-2', 'FLEX-3']);
  assert.deepEqual(filterRecords(records, {...EMPTY_FILTERS, type: 'Gota'}).map(r => r.id), ['FLEX-1', 'FLEX-3']);
  assert.deepEqual(filterRecords(records, {...EMPTY_FILTERS, q: 'algodon'}).map(r => r.id), ['SAFFIRE-2']);
  assert.deepEqual(filterRecords(records, {...EMPTY_FILTERS, q: '  cygnus '}).map(r => r.id), ['SAFFIRE-2']);
  assert.deepEqual(filterRecords(records, {...EMPTY_FILTERS, fuel: 'Heptano', oxygen: 'no reportado'}).map(r => r.id), ['FLEX-3']);
});
test('ViewModel del científico: ordena citas según el ranking y conserva las no mencionadas al final', () => {
  const cites = [{recordId: 'A', sourceId: '1'}, {recordId: 'B', sourceId: '2'}, {recordId: 'C', sourceId: '3'}];
  assert.deepEqual(orderCitations(cites, ['C/3', 'A/1']).map(c => c.recordId), ['C', 'A', 'B']);
  assert.deepEqual(orderCitations(cites, ['Z/9']).map(c => c.recordId), ['A', 'B', 'C']);
});
test('ViewModel de simulación: la sesión guardada se valida antes de restaurarla', () => {
  const ok = JSON.stringify({left: 'moon', right: 'mars', conditions: DEFAULT_CONDITIONS, tick: 12});
  assert.deepEqual(parseSnapshot(ok), {left: 'moon', right: 'mars', conditions: DEFAULT_CONDITIONS, tick: 12});
  assert.throws(() => parseSnapshot(null), /Aún no hay/);
  assert.throws(() => parseSnapshot('{no-json'), /no se pudo leer/);
  assert.throws(() => parseSnapshot(JSON.stringify({left: 'pluto', right: 'mars', conditions: DEFAULT_CONDITIONS, tick: 1})), /no se pudo leer/);
  assert.throws(() => parseSnapshot(JSON.stringify({left: 'moon', right: 'mars', conditions: {...DEFAULT_CONDITIONS, oxygen: 99}, tick: 1})), /no se pudo leer/);
  assert.throws(() => parseSnapshot(JSON.stringify({left: 'moon', right: 'mars', conditions: DEFAULT_CONDITIONS, tick: -3})), /no se pudo leer/);
});

import { editScenarioParam, scenarioParamKind } from '../../src/frontend/viewmodels/ranking.logic.ts';
test('ViewModel de escenarios: editar un valor con fuente lo convierte en SUPUESTO DE ESCENARIO', () => {
  const base = {id: 'X', name: 'X', version: 1, description: 'd',
    gravity: {value: 1.6, unit: 'm/s²', sourceId: 'FS', assumption: false},
    pressure: {value: 101.3, unit: 'kPa', sourceId: null, assumption: true},
    oxygen: {value: 21, unit: '%', sourceId: null, assumption: true},
    flow: {value: 0.1, unit: 'm/s', sourceId: null, assumption: true}};
  const same = editScenarioParam(base, 'gravity', 1.6);
  assert.equal(same, base, 'sin cambio real no se pierde la fuente');
  const edited = editScenarioParam(base, 'gravity', 2);
  assert.deepEqual(edited.gravity, {value: 2, unit: 'm/s²', sourceId: null, assumption: true});
  assert.equal(base.gravity.sourceId, 'FS', 'no muta el original');
  assert.equal(scenarioParamKind(base.gravity), 'DATO PUBLICADO');
  assert.equal(scenarioParamKind(edited.gravity), 'SUPUESTO');
  assert.throws(() => editScenarioParam(base, 'oxygen', Number.NaN), RangeError);
  assert.throws(() => editScenarioParam(base, 'oxygen', -1), RangeError);
});
