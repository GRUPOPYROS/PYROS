import {readFile} from 'node:fs/promises';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';

const {records} = JSON.parse(await readFile(new URL('../data/catalog.json', import.meta.url), 'utf8'));
const byId = new Map(records.map(record => [record.id, record]));
const server = new McpServer({name:'pyros-catalogo', version:'1.0.0'});
const annotations = {readOnlyHint:true, destructiveHint:false, openWorldHint:false};
const data = value => ({content:[{type:'text',text:JSON.stringify(value)}]});
server.registerTool('listar_experimentos', {
  description:'Enumera los registros científicos locales de PYROS y sus identificadores.',
  inputSchema:{}, annotations
}, async () => data(records.map(({id,title,program})=>({id,title,program}))));
server.registerTool('consultar_experimento', {
  description:'Recupera condiciones, observaciones, unidades y fuentes de una corrida del catálogo.',
  inputSchema:{id:z.string().min(1).max(48).regex(/^[A-Z0-9-]+$/)}, annotations
}, async ({id}) => {
  const record = byId.get(id);
  return record ? data(record) : {isError:true,content:[{type:'text',text:'El identificador no figura en el catálogo.'}]};
});
await server.connect(new StdioServerTransport());
