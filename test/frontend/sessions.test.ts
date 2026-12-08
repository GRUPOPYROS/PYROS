import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCatalog, parseScenarioSet } from '../../src/data/schema.ts';
import { EMPTY_EXPLORER_FILTERS } from '../../src/data/explore.ts';
import { createSession, exportSessions, MAX_NOTE, readStoredSession } from '../../src/data/sessions.ts';
import { scenarioFromSession } from '../../src/frontend/viewmodels/ranking.logic.ts';

const catalog = parseCatalog(JSON.parse(await readFile(new URL('../../src/data/catalog.v2.json', import.meta.url), 'utf8')));
const scenarios = parseScenarioSet(JSON.parse(await readFile(new URL('../../src/data/scenarios.json', import.meta.url), 'utf8')));
const base = {kind: 'explorer' as const, title: 'Saffire I frente a III', runIds: ['SAFFIRE-I-1', 'SAFFIRE-III-1'],
  filters: {...EMPTY_EXPLORER_FILTERS, investigation: 'SAFFIRE'}, scenario: null, weights: null,
  note: 'El flujo cambia de 20 a 25 cm/s.', citations: ['SAFFIRE-I-1-T2']};

test('RF-13 · una sesión guarda corridas, filtros, nota y citas con fecha y clave estables', () => {
  const s = createSession(catalog, base, 1_700_000_000_000);
  assert.equal(s.savedAt, 1_700_000_000_000);
  assert.match(s.key, /^explorer-1700000000000-/);
  assert.deepEqual(s.runIds, base.runIds);
  assert.equal(s.filters!.investigation, 'SAFFIRE');
  assert.equal(s.note, base.note);
  assert.deepEqual(createSession(catalog, base, 1_700_000_000_000), s, 'determinista');
});

test('RF-13 · se rechazan corridas o citas inexistentes y notas demasiado largas', () => {
  assert.throws(() => createSession(catalog, {...base, runIds: ['NO-EXISTE']}), RangeError);
  assert.throws(() => createSession(catalog, {...base, citations: ['FUENTE-FALSA']}), RangeError);
  assert.throws(() => createSession(catalog, {...base, note: 'x'.repeat(MAX_NOTE + 1)}), RangeError);
  assert.throws(() => createSession(catalog, {...base, title: '   '}), RangeError);
});

test('RF-13 · al leer del navegador se valida la sesión y se descartan datos dañados', () => {
  const s = createSession(catalog, base, 1);
  assert.deepEqual(readStoredSession(catalog, structuredClone(s)), s);
  assert.equal(readStoredSession(catalog, {...s, runIds: ['BORRADA']}), null);
  assert.equal(readStoredSession(catalog, {...s, savedAt: 'ayer'}), null);
  assert.equal(readStoredSession(catalog, null), null);
});

test('RF-13 · la exportación JSON incluye cada cita con su fuente completa', () => {
  const s = createSession(catalog, base, 1);
  const out = JSON.parse(exportSessions(catalog, [s], 2));
  assert.equal(out.format, 'pyros-cuaderno');
  assert.equal(out.schemaVersion, '2.0.0');
  assert.equal(out.exportedAt, new Date(2).toISOString());
  const cite = out.sessions[0].citations[0];
  assert.equal(cite.id, 'SAFFIRE-I-1-T2');
  assert.ok(cite.url.startsWith('https://ntrs.nasa.gov/'));
  assert.ok(cite.locator.length > 0 && cite.organization === 'NASA' && cite.year === 2021);
  assert.match(out.notice, /DATO PUBLICADO/);
});

test('RF-59 · recuperar una sesión conserva valores, pesos y nota y valida la procedencia', () => {
  const template = scenarios.scenarios.find(s => s.id === 'LUNA-EXPLORACION')!;
  const session = createSession(catalog, {
    ...base, kind: 'scenario', note: 'Prueba del escenario lunar', filters: null,
    scenario: {...template, pressure: {...template.pressure, value: 88, sourceId: 'NASA-FM2'}},
    weights: {oxygen: 5, pressure: 1, flow: 0, gravity: 3},
  }, 1);
  const restored = scenarioFromSession(session, scenarios);
  assert.ok(restored);
  assert.equal(restored.scenario.id, template.id);
  assert.deepEqual(restored.scenario.gravity, template.gravity);
  assert.deepEqual(restored.scenario.pressure, {value: 88, unit: 'kPa', sourceId: null, assumption: true});
  assert.deepEqual(restored.weights, session.weights);
  assert.equal(restored.note, session.note);
});

test('RF-59 · recuperar un escenario dañado devuelve null', () => {
  const template = scenarios.scenarios[0];
  const weights = {oxygen: 3, pressure: 2, flow: 2, gravity: 3};
  const saved = createSession(catalog, {...base, kind: 'scenario', scenario: template, weights}, 1);
  assert.equal(scenarioFromSession({...saved, scenario: null}, scenarios), null);
  assert.equal(scenarioFromSession({...saved, scenario: {...template, id: 'RETIRADO'}}, scenarios), null);
  assert.equal(scenarioFromSession({...saved, scenario: {...template, flow: {...template.flow, unit: 'm'} }}, scenarios), null);
  assert.equal(scenarioFromSession({...saved, scenario: {...template, pressure: {...template.pressure, value: -5} }}, scenarios), null);
  assert.equal(scenarioFromSession({...saved, weights: {...weights, pressure: 10}}, scenarios), null);
});
