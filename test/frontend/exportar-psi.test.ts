/** RF-45 · Descarga de las tablas PSI ingeridas para modelado: CSV y JSON con su procedencia, sin perder ni inventar datos. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseInventory } from '../../src/data/psi/inventory.ts';
import type { TableRecord } from '../../src/data/psi/ingest.ts';
import { exportFileName, tableToCsv, tableToJson } from '../../src/data/psi/export.ts';

const root = new URL('../../', import.meta.url);
const read = async (path: string) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const inventory = parseInventory(await read('data/psi/inventario.json'));
const flex: TableRecord = (await read('data/psi/tablas/PSI-69.json')).tablas[0];

const mini: TableRecord = {
  psiId: 'PSI-0', archivo: 'PSI-0/PSI-0_Experimental table_demo.csv',
  columnas: [
    {name: 'Fuel', unit: null, original: 'Fuel', type: 'text', missing: 0},
    {name: 'Ambient pressure', unit: 'mmHg', original: 'Ambient pressure (mmHg)', type: 'number', missing: 1},
    {name: 'Note', unit: null, original: 'Note', type: 'text', missing: 0},
  ],
  filas: [['methanol', 760, 'a, "b"'], ['=cmd()', null, '-dato'], ['heptane', -1.5, 'línea\nnueva']],
  procedencia: {sha256: 'a'.repeat(64), bytes: 10, licencia: 'CC0-1.0', ingerido: '2026-12-07', processor: {name: 'pyros-psi-ingest', version: '1.0.0'}, transformaciones: ['ninguna'], incidencias: []},
};

test('RF-45 · el CSV conserva la cabecera original con unidades, deja vacío lo ausente y escapa comas, comillas y saltos', () => {
  const lines = tableToCsv(mini).split('\r\n');
  assert.equal(lines[0], 'Fuel,Ambient pressure (mmHg),Note');
  assert.equal(lines[1], 'methanol,760,"a, ""b"""');
  assert.equal(lines.at(-1), '');
  assert.match(tableToCsv(mini), /heptane,-1\.5,"línea\nnueva"/);
});

test('RF-45 · el CSV neutraliza fórmulas en celdas de texto, pero no altera los números negativos', () => {
  const csv = tableToCsv(mini);
  assert.match(csv, /\r\n'=cmd\(\),,'-dato\r\n/);
  assert.match(csv, /heptane,-1\.5,/);
});

test('RF-45 · la tabla real de PSI-69 se exporta con todas sus filas y columnas', () => {
  const lines = tableToCsv(flex).trimEnd().split('\r\n');
  assert.equal(lines.length, flex.filas.length + 1);
  assert.equal(lines[0].split(',').length >= flex.columnas.length, true);
  assert.ok(lines[0].includes('Ambient pressure'));
});

test('RF-45 · el JSON lleva la procedencia verificable (DOI, licencia, PSI, SHA-256) y los datos sin cambios', () => {
  const inv = inventory.investigaciones.find(i => i.psiId === 'PSI-69')!;
  const j = JSON.parse(tableToJson(flex, inv));
  assert.equal(j.fuente.psiId, 'PSI-69');
  assert.equal(j.fuente.doi, inv.doi);
  assert.equal(j.fuente.licencia, flex.procedencia.licencia);
  assert.equal(j.fuente.sha256, flex.procedencia.sha256);
  assert.equal(j.fuente.url, 'https://psi.nasa.gov/physci/repo/data/investigations/PSI-69');
  assert.equal(j.origen, 'DATO PUBLICADO');
  assert.deepEqual(j.filas, flex.filas);
  assert.deepEqual(j.columnas.map((c: {original: string}) => c.original), flex.columnas.map(c => c.original));
});

test('RF-45 · el nombre del archivo es seguro y dice de qué tabla sale', () => {
  assert.equal(exportFileName(flex, 'csv'), 'PSI-69_Experimental-table_FLEX.csv');
  assert.equal(exportFileName({...mini, archivo: 'x/../PSI-0 tabla «rara»?.csv'}, 'json'), 'PSI-0-tabla-rara.json');
});
