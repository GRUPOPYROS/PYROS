// Hook PostToolUse de Claude Code: ejecuta ESLint sobre el archivo que el agente acaba de escribir o editar.
// Si hay problemas, responde {"decision":"block","reason":…}: Claude Code devuelve el motivo al agente para que lo corrija.
// Ignora archivos fuera del proyecto, extensiones que ESLint no analiza y rutas ignoradas por eslint.config.js.
import { existsSync } from 'node:fs';
import { relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const project = resolve(process.env.CLAUDE_PROJECT_DIR || fileURLToPath(new URL('../../', import.meta.url)));
let raw = '';
for await (const chunk of process.stdin) raw += chunk;
const file = (() => { try { return JSON.parse(raw)?.tool_input?.file_path; } catch { return undefined; } })();

const inside = typeof file === 'string' && (() => {
  const rel = relative(project, resolve(project, file));
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
})();
if (!inside || !/\.(?:[cm]?js|tsx?)$/.test(file)) process.exit(0);

const eslint = new ESLint({cwd: project});
const target = resolve(project, file);
if (!existsSync(target)) process.exit(0);
if (await eslint.isPathIgnored(target)) process.exit(0);
const [result] = await eslint.lintFiles([target]);
const problems = result?.messages ?? [];
if (problems.length) {
  const lines = problems.slice(0, 20).map(m => `${relative(project, target)}:${m.line}:${m.column} ${m.message} (${m.ruleId ?? 'parse'})`);
  console.log(JSON.stringify({decision: 'block', reason: `ESLint encontró ${problems.length} problema(s):\n${lines.join('\n')}`}));
}
process.exit(0);
