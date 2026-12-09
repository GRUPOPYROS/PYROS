/** RNF-18 · Demo pública en GitHub Pages: flujo con acciones oficiales y permisos mínimos, y enlaces locales con la base del build. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withBase } from '../../src/frontend/base.ts';

const root = new URL('../../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('RNF-18 · el flujo de Pages compila con la base /PYROS/ y publica con las acciones oficiales', async () => {
  const yml = await read('.github/workflows/pages.yml');
  assert.match(yml, /push:\s*\n\s*branches: \[main\]/);
  assert.match(yml, /workflow_dispatch:/);
  assert.match(yml, /npm ci/);
  assert.match(yml, /--base=\/PYROS\//);
  for (const action of ['actions/checkout@v4', 'actions/setup-node@v4', 'actions/configure-pages@v5', 'actions/upload-pages-artifact@v3', 'actions/deploy-pages@v4']) assert.ok(yml.includes(action), action);
  const uses = [...yml.matchAll(/uses: ([^\s@]+)@/g)].map(m => m[1]);
  assert.ok(uses.every(u => u.startsWith('actions/')), `solo acciones oficiales: ${uses.join(', ')}`);
  const perms = /^permissions:\n((?: {2}.+\n)+)/m.exec(yml)?.[1].trim().split('\n').map(l => l.trim()).sort();
  assert.deepEqual(perms, ['contents: read', 'id-token: write', 'pages: write']);
  assert.match(yml, /path: dist/);
});

test('RNF-18 · las fichas locales de public/evidence llevan la base del build', async () => {
  assert.equal(withBase('/evidence/flex.html', '/PYROS/'), '/PYROS/evidence/flex.html');
  assert.equal(withBase('/evidence/flex.html', '/'), '/evidence/flex.html');
  assert.equal(withBase('evidence/flex.html', '/PYROS'), '/PYROS/evidence/flex.html');
  assert.equal(withBase('https://ntrs.nasa.gov/x', '/PYROS/'), 'https://ntrs.nasa.gov/x');
  const app = await read('src/frontend/App.tsx');
  assert.match(app, /withBase\(source\.localUrl, import\.meta\.env\.BASE_URL\)/);
  assert.doesNotMatch(app, /href=\{source\.localUrl\}/);
});
