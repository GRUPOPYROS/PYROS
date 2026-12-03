import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { request } from 'node:http';

/** Envía la ruta tal cual, sin la normalización de fetch/URL, como haría un cliente malicioso. */
const rawStatus = (base, path) => new Promise((ok, fail) => {
  const {hostname, port} = new URL(base);
  request({hostname, port, path, method: 'GET'}, res => { res.resume(); ok(res.statusCode); }).on('error', fail).end();
});
import { createDemoServer, SECURITY_HEADERS } from '../../scripts/servir.mjs';

async function withServer(run) {
  const root = mkdtempSync(join(tmpdir(), 'pyros-dist-'));
  mkdirSync(join(root, 'assets'));
  writeFileSync(join(root, 'index.html'), '<!doctype html><title>x</title>');
  writeFileSync(join(root, 'assets', 'a.js'), 'export {}');
  writeFileSync(join(tmpdir(), 'pyros-secreto.txt'), 'no');
  const server = createDemoServer(root);
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(base); } finally { server.close(); rmSync(root, {recursive: true, force: true}); }
}

test('RNF-07 · el servidor de la demo envía CSP y cabeceras de seguridad en cada respuesta', async () => {
  await withServer(async base => {
    const res = await fetch(base + '/');
    assert.equal(res.status, 200);
    const csp = res.headers.get('content-security-policy');
    for (const d of ["default-src 'self'", "script-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", 'connect-src \'self\' http://127.0.0.1:11434']) assert.ok(csp.includes(d), d);
    assert.ok(!/script-src[^;]*unsafe-inline/.test(csp), 'sin scripts en línea');
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) assert.equal(res.headers.get(k), v, k);
    assert.equal((await fetch(base + '/assets/a.js')).headers.get('content-type'), 'text/javascript');
  });
});

test('RNF-07 · el servidor rechaza escapar de dist/, otros métodos y rutas inexistentes', async () => {
  await withServer(async base => {
    // /../ y %2e%2e los normaliza new URL() dentro de la raíz (404); lo esencial es que nunca se sirve el archivo de fuera.
    for (const path of ['/../pyros-secreto.txt', '/%2e%2e/pyros-secreto.txt']) assert.notEqual(await rawStatus(base, path), 200, path);
    // Una barra codificada sobrevive a URL y llega a la comprobación de carpeta: 403.
    assert.equal(await rawStatus(base, '/..%2fpyros-secreto.txt'), 403);
    assert.equal(await rawStatus(base, '/assets/..%2f..%2fpyros-secreto.txt'), 403);
    assert.equal((await fetch(base + '/', {method: 'POST'})).status, 405);
    const missing = await fetch(base + '/no-existe.js');
    assert.equal(missing.status, 404);
    assert.ok(missing.headers.get('content-security-policy'), 'también en errores');
  });
});
