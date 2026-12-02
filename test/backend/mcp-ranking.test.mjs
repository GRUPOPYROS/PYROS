import test from 'node:test';
import assert from 'node:assert/strict';
import { conectarCatalogo } from '../../scripts/consultar-mcp.mjs';

const parse = r => JSON.parse(r.content[0].text);

test('RF-15 · MCP lista escenarios con la procedencia de cada parámetro', async () => {
  const client = await conectarCatalogo();
  try {
    const {tools} = await client.listTools();
    assert.deepEqual(tools.map(t => t.name).sort(), ['calcular_ranking', 'consultar_experimento', 'listar_escenarios', 'listar_experimentos']);
    assert.ok(tools.every(t => t.annotations?.readOnlyHint === true && t.annotations?.destructiveHint === false));
    const escenarios = parse(await client.callTool({name: 'listar_escenarios', arguments: {}}));
    const luna = escenarios.find(e => e.id === 'LUNA-AIRE');
    assert.equal(luna.gravity.kind, 'DATO PUBLICADO');
    assert.equal(luna.oxygen.kind, 'SUPUESTO');
  } finally { await client.close(); }
});

test('RF-15 · MCP calcula el ranking determinista con límite de resultados y lo rotula como similitud', async () => {
  const client = await conectarCatalogo();
  try {
    const call = args => client.callTool({name: 'calcular_ranking', arguments: args});
    const a = parse(await call({escenario: 'ISS-CABINA', limite: 3}));
    const b = parse(await call({escenario: 'ISS-CABINA', limite: 3}));
    assert.deepEqual(a, b);
    assert.equal(a.kind, 'RANKING');
    assert.match(a.disclaimer, /no es una evaluación de riesgo/i);
    assert.equal(a.resultados.length, 3);
    const propio = parse(await call({condiciones: {gravity: 1.6, pressure: 70, oxygen: 26, flow: 0.2}, pesos: {oxygen: 1, pressure: 1, flow: 1, gravity: 0}}));
    assert.equal(propio.escenario.id, 'PERSONALIZADO');
    assert.ok(Object.values(propio.escenario.parametros).every(p => p.kind === 'SUPUESTO'));
    assert.equal(propio.resultados[0].runId, 'SAFFIRE-V-2');
  } finally { await client.close(); }
});

test('RF-15 · MCP rechaza entradas inválidas con errores tipados y no inventa resultados', async () => {
  const client = await conectarCatalogo();
  try {
    const call = args => client.callTool({name: 'calcular_ranking', arguments: args});
    const unknown = await call({escenario: 'PLUTON'});
    assert.equal(unknown.isError, true);
    const both = await call({escenario: 'ISS-CABINA', condiciones: {gravity: 0, pressure: 100, oxygen: 21, flow: 0.2}});
    assert.equal(both.isError, true);
    assert.equal(parse(both).error, 'ENTRADA_INVALIDA');
    const zero = await call({escenario: 'ISS-CABINA', pesos: {oxygen: 0, pressure: 0, flow: 0, gravity: 0}});
    assert.equal(parse(zero).error, 'PESOS_INVALIDOS');
    const big = await call({condiciones: {gravity: 0, pressure: 9999, oxygen: 21, flow: 0.2}});
    assert.equal(big.isError, true);
  } finally { await client.close(); }
});
