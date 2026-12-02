import test from 'node:test';
import assert from 'node:assert/strict';
import { consultarCatalogo } from '../../scripts/consultar-mcp.mjs';

test('MCP por stdio descubre herramientas, devuelve evidencia de FLEX y rechaza otros identificadores', async () => {
  const trace = await consultarCatalogo();
  assert.deepEqual(trace.tools.sort(), ['calcular_ranking','consultar_experimento','listar_escenarios','listar_experimentos']);
  assert.ok(trace.records.includes('FLEX-006'));
  assert.equal(trace.record.id, 'FLEX-005');
  const burn = trace.record.measurements.find(m => m.key === 'burnTime');
  assert.deepEqual([burn.value, burn.unit, burn.kind], ['6.34', 's', 'DATO PUBLICADO']);
  assert.equal(trace.record.investigation.id, 'FLEX');
  assert.ok(trace.record.sources.every(s => s.url.startsWith('https://')));
  assert.ok(trace.record.sources.some(s => s.id === burn.sourceId && s.locator.includes('tabla IX')));
  assert.equal(trace.unknownRejected, true);
});
