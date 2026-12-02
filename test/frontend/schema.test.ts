import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CONVERSIONS, EVIDENCE_KINDS, SCHEMA_VERSION, parseCatalog, parseScenario } from '../../src/data/schema.ts';

const read = async (name: string) => JSON.parse(await readFile(new URL('../../src/data/' + name, import.meta.url), 'utf8'));

test('RF-08 · el catálogo v2 cumple el esquema versionado', async () => {
  const catalog = parseCatalog(await read('catalog.v2.json'));
  assert.equal(catalog.schemaVersion, SCHEMA_VERSION);
  assert.ok(catalog.investigations.length >= 2);
  assert.ok(catalog.runs.length >= 6);
});

test('RF-08 · la migración no pierde ni altera ninguna medición del catálogo v1', async () => {
  const v1 = (JSON.parse(await readFile(new URL('../fixtures/catalog-v1.json', import.meta.url), 'utf8'))).records as {id: string; conditions: {key: string; value: string | null; unit: string; sourceId: string}[]; observations: typeof v1[number]['conditions']}[];
  const v2 = parseCatalog(await read('catalog.v2.json'));
  for (const record of v1) {
    const run = v2.runs.find(r => r.id === record.id);
    assert.ok(run, record.id);
    for (const [role, list] of [['condition', record.conditions], ['observation', record.observations]] as const) {
      for (const m of list) {
        const found = run.measurements.find(x => x.key === m.key && x.role === role);
        assert.ok(found, record.id + '/' + m.key);
        assert.deepEqual([found.value, found.unit, found.sourceId], [m.value, m.unit, m.sourceId]);
      }
    }
  }
});

test('RF-08 · cada dato científico resuelve su fuente con organización, año y página', async () => {
  const v2 = parseCatalog(await read('catalog.v2.json'));
  const sources = new Map(v2.sources.map(s => [s.id, s]));
  for (const run of v2.runs) for (const m of run.measurements) {
    const s = sources.get(m.sourceId);
    assert.ok(s, run.id + '/' + m.key);
    assert.equal(m.kind, 'DATO PUBLICADO');
    assert.ok(s.organization.length > 0 && s.year >= 1960);
    assert.match(s.url, /^https:\/\/ntrs\.nasa\.gov\/.*#page=\d+$/);
  }
});

test('RF-08 · cada valor normalizado se reproduce desde el original con su fórmula', async () => {
  const v2 = parseCatalog(await read('catalog.v2.json'));
  let checked = 0;
  for (const run of v2.runs) for (const m of run.measurements) {
    if (!m.normalized) continue;
    const conversion = CONVERSIONS[m.normalized.conversion];
    assert.ok(conversion, m.normalized.conversion);
    assert.equal(conversion.from, m.unit);
    assert.equal(conversion.to, m.normalized.unit);
    assert.ok(Math.abs(conversion.apply(Number(m.value)) - m.normalized.value) < 1e-9, run.id + '/' + m.key);
    checked++;
  }
  assert.ok(checked >= 12, 'presión, oxígeno y flujo normalizados: ' + checked);
});

const minimal = () => ({
  schemaVersion: SCHEMA_VERSION,
  investigations: [{id: 'X', name: 'X', program: 'X', objective: null, platform: 'ISS', hardware: null, fireSafetyAxes: ['supresion'], sourceIds: ['S1']}],
  sources: [{id: 'S1', title: 't', organization: 'NASA', year: 2015, documentId: 'D', locator: 'p. 1', url: 'https://ntrs.nasa.gov/x.pdf#page=1', accessed: null, localUrl: null, excerpt: 'e'}],
  runs: [{id: 'X-1', investigationId: 'X', campaign: 'X', title: 't', fuel: 'f', geometry: null, type: 'Gota', summary: 's', limitation: 'l', sensors: null, method: null,
    measurements: [{key: 'pressure', label: 'Presión', role: 'condition', design: null, value: '760', unit: 'mmHg', uncertainty: null, sourceId: 'S1', kind: 'DATO PUBLICADO', normalized: null}]}],
});

test('RF-08 · el esquema rechaza referencias rotas, IDs duplicados y normalizaciones sin dato', () => {
  assert.doesNotThrow(() => parseCatalog(minimal()));
  const broken = minimal(); broken.runs[0].measurements[0].sourceId = 'NO-EXISTE';
  assert.throws(() => parseCatalog(broken), /NO-EXISTE/);
  const orphan = minimal(); orphan.runs[0].investigationId = 'Y';
  assert.throws(() => parseCatalog(orphan), /Y/);
  const dup = minimal(); dup.runs.push(structuredClone(dup.runs[0]));
  assert.throws(() => parseCatalog(dup), /duplicad/);
  const invented = minimal() as ReturnType<typeof minimal> & {runs: {measurements: {value: string | null; normalized: unknown}[]}[]};
  invented.runs[0].measurements[0].value = null;
  invented.runs[0].measurements[0].normalized = {value: 101.3, unit: 'kPa', conversion: 'mmHg->kPa'};
  assert.throws(() => parseCatalog(invented), /normaliz/);
  const kind = minimal() as unknown as {runs: {measurements: {kind: string}[]}[]};
  kind.runs[0].measurements[0].kind = 'DATO INVENTADO';
  assert.throws(() => parseCatalog(kind));
  const version = {...minimal(), schemaVersion: '1.0.0'};
  assert.throws(() => parseCatalog(version));
});

test('RF-10 · un parámetro de escenario sin fuente debe declararse SUPUESTO DE ESCENARIO', () => {
  const param = (sourceId: string | null, assumption: boolean) => ({value: 21, unit: '%', sourceId, assumption});
  const base = {id: 'ISS', name: 'ISS', version: 1, description: 'd', gravity: param('S1', false), pressure: param('S1', false), oxygen: param('S1', false), flow: param(null, true)};
  assert.doesNotThrow(() => parseScenario(base));
  assert.throws(() => parseScenario({...base, flow: param(null, false)}), /SUPUESTO/);
  assert.deepEqual([...EVIDENCE_KINDS], ['DATO PUBLICADO', 'RESULTADO DEL MODELO', 'RANKING', 'INTERPRETACIÓN DE IA', 'SUPUESTO']);
});
