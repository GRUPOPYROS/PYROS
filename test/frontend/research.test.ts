import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRows, ask, comparisonScope, type Experiment } from '../../src/frontend/research.ts';
import { comparisonToCsv } from '../../src/frontend/comparisonExport.ts';

// Fixtures test interpretation, independently of the NASA catalogue.
const sample = (id: string, pressure: string): Experiment => ({ id, title: id, program: 'Fixture', type: 'Gota', fuel: 'Ficticio', platform: 'Ensayo', summary: 'Resumen de prueba.', limitation: 'Prueba sintética.', sources: [{id: 'table', title:'Tabla de prueba', locator:'Fila ' + id, url:'https://example.test/', excerpt:'Datos sintéticos para pruebas.'}], conditions: [{key:'pressure', label:'Presión', value:pressure, unit:'kPa', sourceId:'table'}], observations: [] });
const a = sample('test-a', '100');
const b = sample('test-b', '90');
test('RF-58 · el CSV exporta ambos grupos, el orden A/B y cada fuente sin inventar valores ausentes', () => {
  const left = {...a, observations: [{...a.conditions[0], key: 'medida', label: 'Medida, "control"', value: '-0.5'}]};
  const right = {...b, conditions: [{...b.conditions[0], unit: 'psi', value: null}], observations: [
    {...b.conditions[0], key: 'medida', label: 'Medida, "control"', value: ' =prueba()'},
  ]};
  const csv = comparisonToCsv(left, right);
  assert.match(csv, /^Sección,Variable,A · Registro,A · Valor,A · Unidad,A · Fuente,A · Localizador,B · Registro/);
  assert.ok(csv.includes('Condiciones,Presión,test-a,100,kPa,https://example.test/,Fila test-a,test-b,,psi,https://example.test/,Fila test-b,Sin par\r\n'));
  assert.ok(csv.includes('Observaciones,"Medida, ""control""",test-a,-0.5,kPa,https://example.test/,Fila test-a,test-b,\' =prueba()'));
});
test('una variable ausente queda sin comparar, aunque haya una medición en A', () => {
  const rows = buildRows(a, {...b, conditions:[]}, 'conditions');
  assert.equal(rows[0].relation, 'incomplete');
  assert.equal(rows[0].b, undefined);
});
test('unidades incompatibles impiden interpretar los números como una diferencia', () => {
  assert.equal(buildRows(a, {...b, conditions: [{...b.conditions[0], unit:'psi'}]}, 'conditions')[0].relation, 'incompatible');
});
test('la recuperación local devuelve la presión de ambas corridas con sus dos fragmentos', () => {
  const result = ask('¿Cuánta presión había?', a, b);
  assert.equal(result.kind, 'answer');
  assert.match(result.text, /100 kPa/);
  assert.match(result.text, /90 kPa/);
  assert.deepEqual(result.citations.map(x => x.recordId), [a.id, b.id]);
});
test('una pregunta sobre temperatura no hereda el valor de la presión', () => {
  const result = ask('¿Qué temperatura máxima se registró?', a, b);
  assert.equal(result.kind, 'missing');
  assert.match(result.text, /no hay evidencia suficiente/);
});
test('una palabra compartida no convierte una hipótesis, un consejo ni otra corrida en una respuesta', () => {
  for (const question of ['¿Si subo la presión arderá más tiempo?', '¿Puedo respirar a esta presión?', '¿La presión hizo que durara más?', '¿Qué presión tuvo FLEX-999?', '¿La llama tenía un diámetro de dos metros?', '¿A qué presión estallaría un tanque?', '¿Qué presión había y cuál fue la temperatura máxima?']) {
    assert.equal(ask(question, a, b).kind, 'missing', question);
  }
});
test('la comparación con materiales y aparatos diferentes explica esa limitación aun cuando todas las presiones coincidan', () => {
  const other = {...sample('fixture-c','100'),type:'Sólido',fuel:'Tela',platform:'Otro aparato'};
  assert.match(comparisonScope(a,other), /Gota.*Sólido/s);
  const result=ask('¿Qué condiciones cambiaron?',a,other);
  assert.match(result.text,/Ficticio.*Tela/s);
  assert.match(result.text,/Gota.*Sólido/s);
});
