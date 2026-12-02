import {readFile} from 'node:fs/promises';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';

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
await server.connect(new StdioServerTransport());
