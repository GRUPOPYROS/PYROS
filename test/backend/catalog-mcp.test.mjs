import test from 'node:test';
import assert from 'node:assert/strict';
import { consultarCatalogo } from '../../scripts/consultar-mcp.mjs';

test('MCP por stdio descubre herramientas, devuelve evidencia de FLEX y rechaza otros identificadores', async () => {
  const trace = await consultarCatalogo();
  assert.deepEqual(trace.tools.sort(), ['consultar_experimento','listar_experimentos']);
  assert.ok(trace.records.includes('FLEX-006'));
  assert.equal(trace.record.id, 'FLEX-005');
  assert.equal(trace.record.observations.find(field => field.key === 'burnTime').value, '6.34');
  assert.ok(trace.record.sources[0].url.startsWith('https://ntrs.nasa.gov/'));
  assert.equal(trace.unknownRejected, true);
});
