import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCatalog } from '../../src/data/schema.ts';
import { runsAsExperiments } from '../../src/data/adapter.ts';

const json = async (url: URL) => JSON.parse(await readFile(url, 'utf8'));
const catalog = parseCatalog(await json(new URL('../../src/data/catalog.v2.json', import.meta.url)));

test('RF-08 · el comparador lee el catálogo v2 y obtiene exactamente los registros v1', async () => {
  const v1 = (await json(new URL('../fixtures/catalog-v1.json', import.meta.url))).records;
  assert.deepEqual(runsAsExperiments(catalog), v1);
});

test('RF-08 · cada corrida conserva su campaña y la plataforma de su investigación', () => {
  const byId = new Map(runsAsExperiments(catalog).map(r => [r.id, r]));
  assert.equal(byId.get('SAFFIRE-III-1')!.program, 'Saffire III');
  assert.equal(byId.get('FLEX-005')!.platform, 'ISS · laboratorio Destiny');
});
