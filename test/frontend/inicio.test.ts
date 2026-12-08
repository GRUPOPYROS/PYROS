/** RF-38 a RF-41 · Lógica pura de la página de inicio «Órbita»: rutas por hash, tarjetas de programas desde el inventario
 * y el catálogo, previsualización con «no reportado» y estado del carrusel (avance continuo, bucle y motivos de pausa). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCatalog } from '../../src/data/schema.ts';
import { parseInventory, manifestSchema } from '../../src/data/psi/inventory.ts';
import {
  parseHash, toHash, programCards, previewOf, carouselAdvance, carouselStep, carouselRunning, pauseReasons, NOT_REPORTED,
} from '../../src/frontend/viewmodels/inicio.logic.ts';

const read = async (path: string) => JSON.parse(await readFile(new URL('../../' + path, import.meta.url), 'utf8'));
const catalog = parseCatalog(await read('src/data/catalog.v2.json'));
const inventory = parseInventory(await read('data/psi/inventario.json'));
const manifest = manifestSchema.parse(await read('data/psi/manifest.json'));

test('RF-38 · cada módulo tiene un hash que se lee y se escribe igual; un hash desconocido abre el inicio', () => {
  assert.deepEqual(parseHash(''), {page: 'inicio', program: '', view3d: false});
  assert.deepEqual(parseHash('#explorar'), {page: 'explorer', program: '', view3d: false});
  assert.deepEqual(parseHash('#explorar/FLEX'), {page: 'explorer', program: 'FLEX', view3d: false});
  assert.deepEqual(parseHash('#datos/BASS-II'), {page: 'datos', program: 'BASS-II', view3d: false});
  assert.deepEqual(parseHash('#jurado'), {page: 'simulation', program: '', view3d: false});
  assert.deepEqual(parseHash('#laboratorio-3d'), {page: 'simulation', program: '', view3d: true});
  assert.equal(toHash(parseHash('#jurado')), '#simulacion');
  assert.equal(parseHash('#cuenta').page, 'cuenta');
  assert.equal(parseHash('#explorar/NOEXISTE').program, '', 'un programa desconocido se ignora');
  assert.equal(parseHash('#<script>').page, 'inicio');
  assert.equal(parseHash('#%E0%A4%A').page, 'inicio', 'un hash mal codificado no rompe la app');
  for (const h of ['#inicio', '#comparador', '#centro', '#explorar', '#escenarios', '#simulacion', '#laboratorio-3d', '#ia', '#datos', '#centro/SAFFIRE']) {
    assert.equal(toHash(parseHash(h)), h, h);
  }
});

test('RF-62 · la ruta conserva el orden del par y distingue una ruta de comparación inválida', () => {
  const known = new Set(['FLEX-005', 'FLEX-006']);
  const route = parseHash('#comparador/FLEX-006/FLEX-005', known);
  assert.deepEqual(route.comparison, ['FLEX-006', 'FLEX-005']);
  assert.equal(toHash(route), '#comparador/FLEX-006/FLEX-005');
  assert.equal(parseHash('#comparador/FLEX-005/FLEX-005', known).comparison, null);
  assert.equal(parseHash('#comparador/FLEX-005/DESCONOCIDO', known).comparison, null);
  assert.equal(parseHash('#comparador/FLEX-005/FLEX-006/extra', known).comparison, null);
  assert.equal(parseHash('#comparador/FLEX-005/%zz', known).comparison, null);
  assert.equal(parseHash('#comparador', known).comparison, undefined);
});

test('RF-39 · una tarjeta por programa del inventario, con su estado real en PYROS', () => {
  // Manifiesto con solo la tabla de FLEX: el estado de cada tarjeta no depende de qué más se haya ingerido.
  const cards = programCards(inventory, catalog, {...manifest, files: manifest.files.filter(f => f.psiId === 'PSI-69')});
  assert.equal(cards.length, inventory.programas.length);
  assert.deepEqual(cards.map(c => c.id), inventory.programas.map(p => p.id));
  const flex = cards.find(c => c.id === 'FLEX')!, saffire = cards.find(c => c.id === 'SAFFIRE')!, acme = cards.find(c => c.id === 'ACME')!;
  assert.equal(flex.runs, 2);
  assert.equal(flex.status, '2 corridas en PYROS');
  assert.equal(saffire.status, '4 corridas en PYROS');
  assert.equal(acme.runs, 0);
  assert.equal(acme.status, 'Inventariado · datos aún no ingeridos');
  assert.equal(flex.psiTable, true, 'la tabla de PSI-69 está ingerida');
  assert.equal(acme.psiTable, false);
  assert.equal(acme.investigations.length, 6);
  assert.equal(flex.subarea, 'Spacecraft Fire Safety');
});

test('RF-40 · la previsualización usa solo campos del inventario y marca «no reportado» lo que falta', () => {
  const cards = programCards(inventory, catalog, manifest);
  const flex = previewOf(cards.find(c => c.id === 'FLEX')!);
  assert.equal(flex.name, 'Flame Extinguishment Experiment');
  assert.equal(flex.investigations, '1 investigación PSI');
  assert.match(flex.platform, /International Space Station|ISS/);
  assert.match(flex.dates, /2007.*2016/);
  assert.ok(flex.objective.length > 40);
  assert.match(flex.links[0].href, /psi\.nasa\.gov\/physci\/repo\/data\/investigations\/PSI-69$/);
  assert.match(flex.links[1].href, /^https:\/\/doi\.org\/10\.60555\//);
  assert.match(flex.data, /2 corridas en PYROS · tabla experimental PSI ingerida/);
  const acme = previewOf(cards.find(c => c.id === 'ACME')!);
  assert.equal(acme.investigations, '6 investigaciones PSI');
  const blank = previewOf({...cards[0], platforms: [], start: null, end: null, objective: null, subarea: null});
  assert.equal(blank.platform, NOT_REPORTED);
  assert.equal(blank.dates, NOT_REPORTED);
  assert.equal(blank.objective, NOT_REPORTED);
});

test('RF-39 · el carrusel avanza de forma continua, da la vuelta sin saltos y los pasos encajan en una tarjeta', () => {
  assert.equal(carouselAdvance(0, 1000, 40, 3000), 40, '40 px/s durante 1 s');
  assert.equal(carouselAdvance(2990, 500, 40, 3000), 10, 'al pasar el ancho de un juego vuelve al principio');
  assert.equal(carouselAdvance(100, 1000, 40, 0), 100, 'sin ancho medido no se mueve');
  assert.equal(carouselStep(130, 1, 276, 3312), 276, 'Siguiente lleva al inicio de la tarjeta siguiente');
  assert.equal(carouselStep(276, 1, 276, 3312), 552);
  assert.equal(carouselStep(130, -1, 276, 3312), 0, 'Anterior lleva al inicio de la tarjeta actual');
  assert.equal(carouselStep(0, -1, 276, 3312), 3036, 'Anterior desde la primera va a la última');
  assert.equal(carouselStep(3036, 1, 276, 3312), 0, 'Siguiente desde la última vuelve a la primera');
});

test('RF-39 · el carrusel solo se mueve sin motivos de pausa y sin movimiento reducido', () => {
  assert.equal(carouselRunning(new Set(), false), true);
  assert.equal(carouselRunning(new Set(), true), false, 'movimiento reducido: sin avance automático');
  for (const r of pauseReasons) assert.equal(carouselRunning(new Set([r]), false), false, r);
  assert.deepEqual([...pauseReasons].sort(), ['detalle', 'foco', 'interaccion', 'oculta', 'puntero', 'usuario']);
});

test('RF-39 · un programa sin corridas pero con su tabla PSI ingerida figura como integrado, con sus filas de datos', () => {
  const entry = (psiId: string, rows: number) => ({psiId, asset: 'tabla-experimental' as const, path: `${psiId}/t.csv`, bytes: 10, sha256: 'c'.repeat(64),
    format: 'csv' as const, license: null, ingestedAt: '2026-12-07', parse: {ok: true, rows, columns: 4, issues: []}});
  const cards = programCards(inventory, catalog, {...manifest, files: [entry('PSI-20', 18), entry('PSI-159', 154), entry('PSI-159', 179)]});
  const acme = cards.find(c => c.id === 'ACME')!, daft = cards.find(c => c.id === 'DAFT')!;
  assert.equal(acme.psiTable, true);
  assert.equal(acme.status, 'Integrado · tabla PSI · 351 filas');
  assert.equal(daft.status, 'Inventariado · datos aún no ingeridos');
  assert.equal(previewOf(acme).data, 'Integrado · tabla PSI · 351 filas');
});
