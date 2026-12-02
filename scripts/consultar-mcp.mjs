import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

/** Abre un cliente MCP conectado por stdio al servidor de PYROS. El servidor importa el ranking en TypeScript,
 * por eso se lanza con --experimental-strip-types (Node ≥ 22.6; en Node ≥ 23.6 ya viene activado). */
export async function conectarCatalogo() {
  const transport = new StdioClientTransport({
    command:process.execPath, args:['--experimental-strip-types', fileURLToPath(new URL('../src/mcp-server/server.mjs', import.meta.url))]
  });
  const client = new Client({name:'pyros-defensa',version:'1.0.0'});
  await client.connect(transport);
  return client;
}

export async function consultarCatalogo() {
  const client = await conectarCatalogo();
  try {
    const {tools} = await client.listTools();
    const catalog = await client.callTool({name:'listar_experimentos',arguments:{}});
    const selected = await client.callTool({name:'consultar_experimento',arguments:{id:'FLEX-005'}});
    const unknown = await client.callTool({name:'consultar_experimento',arguments:{id:'INEXISTENTE'}});
    return {transport:'stdio',tools:tools.map(tool=>tool.name),
      records:JSON.parse(catalog.content[0].text).map(record=>record.id),
      record:JSON.parse(selected.content[0].text),unknownRejected:unknown.isError===true};
  } finally { await client.close(); }
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
  console.log(JSON.stringify(await consultarCatalogo(),null,2));
