import {readFile} from 'node:fs/promises';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {DEFAULT_WEIGHTS, rankRuns} from '../data/ranking.ts';

// Catálogo científico v2 (fichero fijo, solo lectura). La validación completa del esquema la hacen las pruebas.
const catalog = JSON.parse(await readFile(new URL('../data/catalog.v2.json', import.meta.url), 'utf8'));
const investigations = new Map(catalog.investigations.map(i => [i.id, i]));
const sources = new Map(catalog.sources.map(s => [s.id, s]));
const runs = new Map(catalog.runs.map(r => [r.id, r]));
const server = new McpServer({name:'pyros-catalogo', version:'2.0.0'});
const annotations = {readOnlyHint:true, destructiveHint:false, openWorldHint:false};
const data = value => ({content:[{type:'text',text:JSON.stringify(value)}]});
server.registerTool('listar_experimentos', {
  description:'Enumera las corridas del catálogo de PYROS con su investigación y campaña.',
  inputSchema:{}, annotations
}, async () => data(catalog.runs.map(({id,title,campaign,investigationId})=>({id,title,program:campaign,investigation:investigationId}))));
server.registerTool('consultar_experimento', {
  description:'Recupera una corrida: mediciones con valor y unidad originales, normalización, investigación y fuentes con localizador.',
  inputSchema:{id:z.string().min(1).max(48).regex(/^[A-Z0-9-]+$/)}, annotations
}, async ({id}) => {
  const run = runs.get(id);
  if (!run) return {isError:true,content:[{type:'text',text:'El identificador no figura en el catálogo.'}]};
  const {id:invId,name,program,objective,platform,fireSafetyAxes} = investigations.get(run.investigationId);
  const used = [...new Set(run.measurements.map(m => m.sourceId))].map(s => sources.get(s));
  return data({...run, investigation:{id:invId,name,program,objective,platform,fireSafetyAxes}, sources:used});
});

// Escenarios y ranking determinista (RF-15). Solo lectura: nada se guarda ni se modifica.
const scenarioSet = JSON.parse(await readFile(new URL('../data/scenarios.json', import.meta.url), 'utf8'));
const scenarios = new Map(scenarioSet.scenarios.map(s => [s.id, s]));
const PARAMS = ['gravity', 'pressure', 'oxygen', 'flow'];
const kindOf = p => p.sourceId !== null && !p.assumption ? 'DATO PUBLICADO' : 'SUPUESTO';
const describe = s => ({id:s.id, name:s.name, version:s.version, description:s.description,
  ...Object.fromEntries(PARAMS.map(k => [k, {value:s[k].value, unit:s[k].unit, sourceId:s[k].sourceId, kind:kindOf(s[k])}]))});
const failure = (error, mensaje) => ({isError:true, content:[{type:'text', text:JSON.stringify({error, mensaje})}]});
server.registerTool('listar_escenarios', {
  description:'Enumera las plantillas de escenario de misión con el valor, la unidad y la procedencia (DATO PUBLICADO o SUPUESTO) de cada parámetro.',
  inputSchema:{}, annotations
}, async () => data(scenarioSet.scenarios.map(describe)));
const weight = z.number().int().min(0).max(5);
server.registerTool('calcular_ranking', {
  description:'Ordena las corridas del catálogo por SIMILITUD DE CONDICIONES con un escenario (plantilla o condiciones propias). No es una evaluación de riesgo ni de aplicabilidad.',
  inputSchema:{
    escenario:z.string().max(48).regex(/^[A-Z0-9-]+$/).optional(),
    condiciones:z.object({gravity:z.number().min(0).max(30), pressure:z.number().min(0).max(200), oxygen:z.number().min(0).max(100), flow:z.number().min(0).max(5)}).strict().optional(),
    pesos:z.object({oxygen:weight, pressure:weight, flow:weight, gravity:weight}).strict().optional(),
    limite:z.number().int().min(1).max(6).optional(),
  }, annotations
}, async ({escenario, condiciones, pesos, limite}) => {
  if ((escenario === undefined) === (condiciones === undefined)) return failure('ENTRADA_INVALIDA', 'Indica exactamente uno: escenario (ID de plantilla) o condiciones propias.');
  let scenario;
  if (escenario !== undefined) {
    scenario = scenarios.get(escenario);
    if (!scenario) return failure('ESCENARIO_DESCONOCIDO', 'El escenario no figura en las plantillas.');
  } else {
    const units = {gravity:'m/s²', pressure:'kPa', oxygen:'%', flow:'m/s'};
    scenario = {id:'PERSONALIZADO', name:'Condiciones propias', version:1, description:'Condiciones aportadas por el cliente: todas son SUPUESTO DE ESCENARIO.',
      ...Object.fromEntries(PARAMS.map(k => [k, {value:condiciones[k], unit:units[k], sourceId:null, assumption:true}]))};
  }
  let ranked;
  try { ranked = rankRuns(catalog, scenario, pesos ?? DEFAULT_WEIGHTS); }
  catch (e) { return failure('PESOS_INVALIDOS', e instanceof Error ? e.message : 'Pesos inválidos'); }
  const d = describe(scenario);
  return data({kind:'RANKING', disclaimer:ranked[0].disclaimer,
    escenario:{id:d.id, name:d.name, version:d.version, parametros:Object.fromEntries(PARAMS.map(k => [k, d[k]]))},
    pesos:pesos ?? DEFAULT_WEIGHTS, resultados:ranked.slice(0, limite ?? 6)});
});

await server.connect(new StdioServerTransport());
