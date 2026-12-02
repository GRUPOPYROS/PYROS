import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const run = (script, payload, env = {}) => spawnSync(process.execPath, [join(root, 'scripts/hooks', script)], {
  input: JSON.stringify(payload), encoding: 'utf8', env: {...process.env, CLAUDE_PROJECT_DIR: root, ...env},
});

test('PreToolUse bloquea leer, editar o usar en Bash un archivo .env (código 2 y motivo en stderr)', () => {
  const casos = [
    {tool_name: 'Read', tool_input: {file_path: join(root, '.env')}},
    {tool_name: 'Edit', tool_input: {file_path: 'C:\\proyecto\\.env.local'}},
    {tool_name: 'Write', tool_input: {file_path: '/repo/config/.env.production'}},
    {tool_name: 'Grep', tool_input: {pattern: 'KEY', path: '.env'}},
    {tool_name: 'Bash', tool_input: {command: 'cat .env'}},
    {tool_name: 'Bash', tool_input: {command: 'type C:\\repo\\.env.local | more'}},
    {tool_name: 'PowerShell', tool_input: {command: 'Get-Content ./.env'}},
  ];
  for (const payload of casos) {
    const r = run('bloquear-env.mjs', payload);
    assert.equal(r.status, 2, JSON.stringify(payload));
    assert.match(r.stderr, /\.env/);
  }
});

test('PreToolUse permite .env.example y archivos normales (código 0)', () => {
  const casos = [
    {tool_name: 'Read', tool_input: {file_path: join(root, '.env.example')}},
    {tool_name: 'Edit', tool_input: {file_path: join(root, 'src/sim-engine/model.ts')}},
    {tool_name: 'Bash', tool_input: {command: 'cat .env.example && npm run lint'}},
    {tool_name: 'Bash', tool_input: {command: 'grep -n environment docs/api.md'}},
  ];
  for (const payload of casos) assert.equal(run('bloquear-env.mjs', payload).status, 0, JSON.stringify(payload));
});

test('PreToolUse falla cerrado ante una entrada que no es JSON', () => {
  const r = spawnSync(process.execPath, [join(root, 'scripts/hooks/bloquear-env.mjs')], {input: 'no-json', encoding: 'utf8'});
  assert.equal(r.status, 2);
});

test('PostToolUse devuelve decision=block con los errores de ESLint del archivo editado', () => {
  const dir = mkdtempSync(join(root, 'test/hooks/tmp-'));
  try {
    const bad = join(dir, 'malo.mjs');
    writeFileSync(bad, 'const nunca = 1;\n');
    const r = run('lint-editado.mjs', {tool_name: 'Edit', tool_input: {file_path: bad}});
    assert.equal(r.status, 0);
    const out = JSON.parse(r.stdout);
    assert.equal(out.decision, 'block');
    assert.match(out.reason, /nunca/);
    const ok = join(dir, 'bueno.mjs');
    writeFileSync(ok, 'export const siempre = 1;\n');
    const r2 = run('lint-editado.mjs', {tool_name: 'Write', tool_input: {file_path: ok}});
    assert.equal(r2.status, 0);
    assert.equal(r2.stdout.trim(), '');
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('PostToolUse ignora archivos que ESLint no analiza o que están fuera del proyecto', () => {
  assert.equal(run('lint-editado.mjs', {tool_name: 'Edit', tool_input: {file_path: join(root, 'docs/api.md')}}).stdout.trim(), '');
  const missing = run('lint-editado.mjs', {tool_name: 'Edit', tool_input: {file_path: join(root, 'src/no-existe.ts')}});
  assert.equal(missing.status, 0);
  assert.equal(missing.stdout.trim(), '');
  assert.equal(run('lint-editado.mjs', {tool_name: 'Edit', tool_input: {file_path: join(tmpdir(), 'fuera-del-proyecto.ts')}}).stdout.trim(), '');
});
