// Hook PreToolUse de Claude Code: bloquea cualquier acceso del agente a archivos .env.
// Recibe por stdin el JSON del evento ({tool_name, tool_input}). Código 2 = bloquear; stderr llega al agente.
// Se permite .env.example, que por política del repo no contiene valores reales.
import { basename } from 'node:path';

const ALLOWED = new Set(['.env.example']);
const isEnvName = name => /^\.env(\.[\w-]+)?$/.test(name) && !ALLOWED.has(name);
// Busca nombres .env dentro de comandos de shell o patrones (cat .env, type C:\repo\.env.local, Get-Content ./.env).
const ENV_TOKEN = /(?:^|[\\/\s'"`=(|;&<>:])(\.env(?:\.[\w-]+)?)(?=$|[\s'"`|;&)<>,])/g;

function blocked(input) {
  const hits = [];
  for (const key of ['file_path', 'path', 'notebook_path']) {
    const value = input?.[key];
    if (typeof value === 'string' && isEnvName(basename(value.replaceAll('\\', '/')))) hits.push(value);
  }
  for (const key of ['command', 'pattern', 'glob']) {
    const value = input?.[key];
    if (typeof value !== 'string') continue;
    for (const [, name] of value.matchAll(ENV_TOKEN)) if (!ALLOWED.has(name)) hits.push(name);
  }
  return hits;
}

let raw = '';
for await (const chunk of process.stdin) raw += chunk;
let event;
try { event = JSON.parse(raw); } catch {
  console.error('Hook PYROS: entrada del hook ilegible; se bloquea por precaución.');
  process.exit(2);
}
const hits = blocked(event?.tool_input);
if (hits.length) {
  console.error(`Hook PYROS: acceso bloqueado a ${[...new Set(hits)].join(', ')}. ` +
    'AGENTS.md prohíbe leer o mostrar secretos (.env). Usa .env.example para conocer las variables.');
  process.exit(2);
}
process.exit(0);
