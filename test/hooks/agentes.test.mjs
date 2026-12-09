// RNF-17 · Los dos agentes especializados existen, tienen el formato de subagente de Claude Code y no comparten alcance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

function parse(md) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(md);
  assert.ok(m, 'frontmatter entre ---');
  const meta = Object.fromEntries(m[1].split(/\r?\n/).map(l => l.split(/:\s(.*)/s).slice(0, 2)));
  return {meta, body: m[2]};
}
/** Rutas de la lista «Puedes editar» (código entre comillas invertidas). */
function editable(body) {
  const block = /Puedes editar:([\s\S]*?)No edites/.exec(body)?.[1] ?? '';
  return [...block.matchAll(/`([^`]+)`/g)].map(x => x[1]).filter(p => /[/.]/.test(p) && !/\s/.test(p));
}

const agents = {
  'simulacion-3d': parse(await read('.claude/agents/simulacion-3d.md')),
  diseno: parse(await read('.claude/agents/diseno.md')),
};

test('RNF-17 · cada agente tiene nombre, descripción y herramientas sin acceso a la web ni a otros agentes', () => {
  for (const [name, {meta, body}] of Object.entries(agents)) {
    assert.equal(meta.name, name);
    assert.ok(meta.description.length > 60, `${name}: descripción útil para que el orquestador lo elija`);
    const tools = meta.tools.split(',').map(t => t.trim());
    assert.ok(tools.includes('Read') && tools.includes('Edit'), name);
    assert.ok(!tools.some(t => /Web|Agent|Task/.test(t)), `${name}: sin red ni subagentes propios`);
    assert.match(body, /No fusiones, no publiques/, `${name}: no integra en main`);
    assert.match(body, /sin trailers de coautoría/, `${name}: conserva la autoría`);
  }
});

test('RNF-17 · los alcances de edición no se solapan y ninguno toca datos, IA, MCP ni servidor', () => {
  const sim = editable(agents['simulacion-3d'].body);
  const dis = editable(agents.diseno.body);
  assert.ok(sim.some(p => p.startsWith('src/sim-engine/')), 'el 3D edita el motor');
  assert.ok(dis.includes('src/frontend/console.css'), 'diseño edita los estilos');
  const forbidden = /^src\/(data|server|mcp-server)\//;
  for (const p of [...sim, ...dis]) assert.doesNotMatch(p, forbidden, p);
  assert.ok(!sim.some(p => /console\.css|tokens\.css/.test(p)), 'el 3D no toca estilos globales');
  assert.ok(!dis.some(p => /^src\/sim-engine\/.*\.ts$/.test(p) || /model\.ts|lab3d|scene3d|engine\.worker/.test(p)), 'diseño no toca el motor');
});

test('RNF-17 · AGENTS.md describe el orquestador y los dos agentes, y solo el orquestador integra', async () => {
  const doc = await read('AGENTS.md');
  assert.match(doc, /## Agentes del proyecto/);
  for (const name of Object.keys(agents)) assert.ok(doc.includes(`.claude/agents/${name}.md`), name);
  assert.match(doc, /Orquestador/);
  assert.match(doc, /Los agentes especializados no fusionan ni publican/);
  assert.match(doc, /docs\/multiagente\.md/);
});
