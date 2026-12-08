/** RF-47 y RF-48 · Investigación por control y equipo de seguridad, y aplicaciones en la Tierra, según la página oficial del reto. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parseInventory } from '../../src/data/psi/inventory.ts';
import { parseScenarioSet } from '../../src/data/schema.ts';
import type { TableRecord } from '../../src/data/psi/ingest.ts';
import { CHALLENGE_SOURCE_ID, EARTH_APPLICATIONS, EARTH_LIMIT, FUEL_CLASS, SAFETY_CONTROLS, safetyMap } from '../../src/data/safety.ts';

const root = new URL('../../', import.meta.url);
const read = async (path: string) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const inventory = parseInventory(await read('data/psi/inventario.json'));
const scenarios = parseScenarioSet(await read('src/data/scenarios.json'));
const files = (await readdir(new URL('data/psi/tablas/', root))).filter(f => f.endsWith('.json'));
const tables: TableRecord[] = (await Promise.all(files.map(f => read('data/psi/tablas/' + f)))).flatMap((f: {tablas: TableRecord[]}) => f.tablas);
const linked = (id: string) => SAFETY_CONTROLS.find(c => c.id === id)!.investigations;

test('RF-47 · cada control cita la página del reto y solo vincula investigaciones del inventario', () => {
  assert.ok(scenarios.sources.some(s => s.id === CHALLENGE_SOURCE_ID), 'la página del reto está registrada como fuente');
  const ids = new Set(inventory.investigaciones.map(i => i.psiId));
  for (const c of SAFETY_CONTROLS) {
    assert.match(c.locator, /^(BACKGROUND|OBJECTIVES|POTENTIAL CONSIDERATIONS)/, c.id);
    for (const id of c.investigations) assert.ok(ids.has(id), `${c.id}: ${id}`);
  }
  assert.deepEqual(new Set(SAFETY_CONTROLS.map(c => c.axis)), new Set(['prevencion', 'deteccion', 'supresion']));
});

test('RF-47 · los vínculos del reto: BASS, BASS-II y Saffire en materiales; SAME y SAME-R en humo; FLEX en dilución; CFI-G en oxígeno', () => {
  assert.deepEqual(linked('materiales'), ['PSI-26', 'PSI-25', 'PSI-98', 'PSI-99', 'PSI-100']);
  assert.deepEqual(linked('materiales-calma'), ['PSI-20']);
  assert.deepEqual(linked('oxigeno'), ['PSI-159']);
  assert.deepEqual(linked('humo'), ['PSI-102', 'PSI-101']);
  assert.deepEqual(linked('polvo'), ['PSI-47']);
  assert.deepEqual(linked('dilucion'), ['PSI-69']);
  assert.deepEqual(linked('ignicion'), [], 'el reto nombra el control de fuentes de ignición sin investigación');
});

test('RF-47 · separa los vínculos del reto de la clasificación PYROS por eje e indica la tabla ingerida', () => {
  const map = safetyMap(inventory, tables);
  assert.deepEqual(map.map(a => a.axis), ['prevencion', 'deteccion', 'supresion']);
  for (const a of map) {
    const fromChallenge = new Set(a.controls.flatMap(c => c.rows.map(r => r.psiId)));
    for (const r of a.pyros) {
      assert.ok(!fromChallenge.has(r.psiId), `${a.axis}: ${r.psiId} no se repite`);
      assert.ok(inventory.investigaciones.find(i => i.psiId === r.psiId)!.ejesSeguridadPyros.includes(a.axis), `${r.psiId} tiene el eje ${a.axis}`);
    }
  }
  const sup = map.find(a => a.axis === 'supresion')!;
  assert.deepEqual(sup.pyros.map(r => r.psiId), ['PSI-26', 'PSI-25', 'PSI-68']);
  const flex = sup.controls[0].rows[0];
  assert.equal(flex.psiId, 'PSI-69');
  assert.equal(flex.hasTable, true);
  assert.match(flex.url, /psi\.nasa\.gov/);
  const ign = map.find(a => a.axis === 'prevencion')!.controls.find(c => c.id === 'ignicion')!;
  assert.equal(ign.rows.length, 0);
});

test('RF-47 · el tipo de combustible por programa sale de la página del reto', () => {
  assert.equal(FUEL_CLASS.ACME.clase, 'gases');
  assert.equal(FUEL_CLASS.FLEX.clase, 'gotas');
  assert.equal(FUEL_CLASS.SAFFIRE.clase, 'sólidos');
  assert.match(FUEL_CLASS['BASS-II'].clase, /sólidos/);
  for (const f of Object.values(FUEL_CLASS)) assert.match(f.locator, /^(BACKGROUND|POTENTIAL CONSIDERATIONS)/);
});

test('RF-48 · tres aplicaciones en la Tierra citadas, sin vínculo inventado con investigaciones PSI', () => {
  assert.deepEqual(EARTH_APPLICATIONS.map(a => a.id), ['niebla', 'humo', 'bomberos']);
  const text = EARTH_APPLICATIONS.map(a => `${a.label} ${a.text}`).join(' ');
  for (const t of [/niebla de agua/i, /ISS/, /detección de humo/i, /ropa protectora/i, /tanques de aire/i]) assert.match(text, t);
  for (const a of EARTH_APPLICATIONS) assert.ok(!('investigations' in a), `${a.id} no enlaza investigaciones`);
  assert.match(EARTH_LIMIT, /no (las )?vincula/);
});
