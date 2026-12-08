/** RF-43 · Chat de Pyro: responde en el navegador sobre todos los datos NASA integrados, solo con hechos citados. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parseCatalog, parseScenarioSet } from '../../src/data/schema.ts';
import { parseInventory } from '../../src/data/psi/inventory.ts';
import type { TableRecord } from '../../src/data/psi/ingest.ts';
import { answerPyro, pyroData, PYRO_SUGGESTIONS, type PyroAnswer } from '../../src/frontend/viewmodels/pyroChat.logic.ts';

const root = new URL('../../', import.meta.url);
const read = async (path: string) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const catalog = parseCatalog(await read('src/data/catalog.v2.json'));
const inventory = parseInventory(await read('data/psi/inventario.json'));
const tableFiles = (await readdir(new URL('data/psi/tablas/', root))).filter(f => f.endsWith('.json'));
const tables: TableRecord[] = (await Promise.all(tableFiles.map(f => read('data/psi/tablas/' + f)))).flatMap((f: {tablas: TableRecord[]}) => f.tablas);
const scenarios = parseScenarioSet(await read('src/data/scenarios.json'));
const data = pyroData(catalog, inventory, tables, scenarios);
const NONE = {pair: null, memory: []};
const ask = (q: string, ctx: {pair: [string, string] | null; memory: string[]} = NONE) => answerPyro(data, q, ctx);
const all = (a: PyroAnswer) => [a.text, ...a.items.map(i => i.text), ...a.missing].join('\n');
/** Pyro no reinterpreta: ninguna respuesta atribuye causas, predice ni valora. */
const REINTERPRETA = /\bporque\b|debido a|se debe|sugiere|implica|probablemente|significa que|demuestra|recomiend|es seguro|peligros/i;

test('RF-43 · panorama: cuenta corridas, programas, investigaciones y tablas, cada dato con su fuente', () => {
  const a = ask('¿Qué datos tienes?');
  assert.equal(a.status, 'respuesta');
  const t = all(a);
  assert.match(t, /6 corridas/);
  assert.match(t, /12 programas/);
  assert.match(t, /19 investigaciones/);
  assert.match(t, new RegExp(`${tables.length} tablas experimentales`));
  assert.ok(a.items.length >= 3 && a.items.every(i => i.source), 'cada afirmación cita una fuente');
});

test('RF-43 · lista los 12 programas y las 6 corridas cuando se pide', () => {
  const p = all(ask('¿Qué programas hay?'));
  for (const id of inventory.programas.map(x => x.id)) assert.match(p, new RegExp(`\\b${id}\\b`));
  const r = all(ask('¿Cuáles son las corridas?'));
  for (const run of catalog.runs) assert.ok(r.includes(run.id), run.id);
});

test('RF-43 · «¿qué pasó en la comparación?» describe la pareja del comparador: qué cambió y qué se observó, con unidades', () => {
  const a = ask('¿Qué pasó en la comparación?', {pair: ['FLEX-005', 'FLEX-006'], memory: []});
  assert.equal(a.status, 'respuesta');
  const t = all(a);
  assert.match(t, /1\.92 mm \(FLEX-005\).*2\.54 mm \(FLEX-006\)/s, 'condición que cambió');
  assert.match(t, /6\.34 s \(FLEX-005\).*9\.6 s \(FLEX-006\)/s, 'observación');
  assert.match(t, /[Ii]gual.*oxígeno|oxígeno.*igual/is, 'condiciones iguales');
  assert.deepEqual(a.entities.sort(), ['FLEX-005', 'FLEX-006']);
  assert.doesNotMatch(t, REINTERPRETA);
});

test('RF-43 · compara corridas nombradas en la pregunta y avisa cuando cambian varias condiciones', () => {
  const a = ask('Compara SAFFIRE-I-1 y SAFFIRE-V-2');
  const t = all(a);
  assert.match(t, /21 % mol \(SAFFIRE-I-1\).*26\.2 % mol \(SAFFIRE-V-2\)/s);
  assert.match(t, /no es un experimento controlado/);
  assert.doesNotMatch(t, REINTERPRETA);
});

test('RF-43 · sin pareja ni corridas nombradas, la comparación pide elegirlas', () => {
  const a = ask('¿Qué pasó en la comparación?');
  assert.equal(a.status, 'abstencion');
  assert.match(a.text, /^no hay evidencia suficiente/);
});

test('RF-43 · máximo y mínimo de una magnitud publicada entre las corridas que la reportan', () => {
  const a = ask('¿Qué corrida duró más?');
  assert.equal(a.status, 'respuesta');
  assert.match(a.items[0].text, /FLEX-006.*9\.6 s/);
  assert.match(all(a), /SAFFIRE-I-1.*no report|no reportan.*SAFFIRE/s);
  const b = ask('¿Cuál tuvo la menor longitud máxima de llama?');
  assert.match(b.items[0].text, /SAFFIRE-I-1.*6\.2 cm/);
});

test('RF-43 · responde sobre una investigación PSI y las estadísticas de su tabla ingerida', () => {
  const a = ask('¿Cuál es el burning rate en PSI-69?');
  assert.equal(a.status, 'respuesta');
  const calc = a.items.find(i => i.kind === 'RESULTADO DEL MODELO');
  assert.ok(calc, 'estadística calculada de la tabla');
  assert.match(calc.text, /PSI-69 · Burning rate: n = \d+/);
  const b = all(ask('¿Qué es BASS?'));
  assert.match(b, /PSI-26|PSI-25/);
});

test('RF-43 · seguimiento: recuerda las entidades de la respuesta anterior', () => {
  const first = ask('Háblame de FLEX-005');
  assert.deepEqual(first.entities, ['FLEX-005']);
  const next = ask('¿y su presión?', {pair: null, memory: first.entities});
  assert.match(all(next), /760 mmHg/);
});

test('RF-43 · se abstiene ante causas, hipótesis, riesgo o magnitudes sin fuente y dice qué falta', () => {
  for (const q of ['¿Por qué se apagó la llama de FLEX-005?', '¿Qué pasaría con FLEX-005 en Marte?', '¿Es seguro encender una vela en la ISS?', '¿Qué temperatura alcanzó la llama de FLEX-006?']) {
    const a = ask(q);
    assert.equal(a.status, 'abstencion', q);
    assert.match(a.text, /^no hay evidencia suficiente/, q);
    assert.ok(a.missing.length > 0, q);
  }
});

test('RF-43 · saludo y entradas inválidas', () => {
  const hi = ask('hola');
  assert.equal(hi.status, 'ayuda');
  assert.match(hi.text, /Pyro/);
  assert.equal(ask('   ').status, 'abstencion');
  assert.equal(ask('x'.repeat(501)).status, 'abstencion');
  assert.ok(PYRO_SUGGESTIONS.length >= 3);
});

test('RF-43 · las sugerencias responden con datos y ninguna respuesta reinterpreta', () => {
  for (const q of PYRO_SUGGESTIONS) {
    const a = ask(q, {pair: ['FLEX-005', 'FLEX-006'], memory: []});
    assert.equal(a.status, 'respuesta', q);
    assert.doesNotMatch(all(a), REINTERPRETA, q);
  }
});

test('RF-43 · una magnitud sin corrida nombrada lista su valor en cada corrida, aunque haya memoria', () => {
  const a = ask('dame la presión de todas las corridas', {pair: null, memory: ['PSI-25']});
  assert.equal(a.status, 'respuesta');
  assert.equal(a.items.filter(i => i.kind === 'DATO PUBLICADO').length, catalog.runs.length);
  assert.match(all(a), /FLEX-005 · Presión: 760 mmHg.*SAFFIRE-V-2 · Presión: 70\.7 kPa/s);
  const flex = ask('¿Cuál es el tiempo de combustión en FLEX?');
  assert.ok(['FLEX-005', 'FLEX-006'].every(id => flex.entities.includes(id)));
  assert.match(all(flex), /6\.34 s.*9\.6 s/s);
});

test('RF-43 · un tema busca literalmente en títulos, subáreas y objetivos publicados de PSI', () => {
  const a = ask('¿Qué programa estudia gotas?');
  assert.equal(a.status, 'respuesta');
  assert.match(a.text, /droplet/);
  assert.match(all(a), /PSI-39 \(CFI\)/);
});

test('RF-43 · «¿qué es…?» de un programa incluye el objetivo publicado de sus investigaciones', () => {
  const t = all(ask('¿Qué es SAFFIRE?'));
  assert.match(t, /PSI-98 \(SAFFIRE\) · objetivo publicado en PSI/);
  assert.match(t, /SAFFIRE-V-2/);
});

test('RF-43 · las filas declaradas por PSI cuentan la cabecera y se distinguen de las filas ingeridas', () => {
  const t = all(ask('¿Cuántos ensayos tiene PSI-69?'));
  assert.match(t, /figura en PSI con 275 filas, contando la cabecera \(274 ensayos\)/);
  assert.match(t, /PSI-69 · tabla ingerida «PSI-69_Experimental table_FLEX\.csv»: 274 filas de datos/);
});

test('RF-49 · la comparación añade una interpretación etiquetada, prudente y con advertencia', () => {
  const a = ask('¿Qué pasó en la comparación?', {pair: ['FLEX-005', 'FLEX-006'], memory: []});
  const ia = a.items.filter(i => i.kind === 'INTERPRETACIÓN DE IA');
  assert.ok(ia.length >= 1);
  assert.match(ia.map(i => i.text).join(' '), /covariación.*Advertencia:/s);
  assert.match(ia[0].text, /sin modelo/);
  assert.doesNotMatch(all(a), REINTERPRETA);
});

test('RF-49 · «¿qué investigaciones sirven para la base lunar?» ordena la evidencia y señala el vacío de sólidos', () => {
  const a = ask('¿Qué investigaciones sirven para la base lunar?');
  assert.equal(a.status, 'respuesta');
  assert.ok(a.items.filter(i => i.kind === 'RANKING').length >= 3);
  const t = all(a);
  assert.match(t, /Base lunar/i);
  assert.match(t, /no (es )?(un )?riesgo/);
  assert.match(t, /sólidos.*30 %/s);
  assert.doesNotMatch(t, REINTERPRETA);
  assert.equal(ask('¿Qué pasaría con FLEX-005 en Marte?').status, 'abstencion', 'una hipótesis sigue sin respuesta');
  assert.equal(ask('¿Es peligroso un incendio en la base lunar?').status, 'abstencion', 'un riesgo sigue sin respuesta');
});

test('RF-47 · «¿qué investigación sirve para detectar humo?» responde con los vínculos del reto y la clasificación PYROS aparte', () => {
  const a = ask('¿Qué investigación sirve para detectar humo?');
  assert.equal(a.status, 'respuesta');
  const t = all(a);
  assert.match(t, /PSI-102.*PSI-101/s);
  assert.match(t, /PSI-47/);
  assert.match(t, /Clasificación de PYROS/);
  assert.ok(a.items.some(i => i.kind === 'DATO PUBLICADO' && /spaceappschallenge/.test(i.source?.url ?? '')));
  const sup = all(ask('¿Qué investigaciones respaldan los extintores y la supresión?'));
  assert.match(sup, /PSI-69/);
});

test('RF-48 · «¿qué aplicaciones hay en la Tierra?» cita las tres del reto sin inventar vínculos', () => {
  const a = ask('¿Qué aplicaciones tiene esto en la Tierra?');
  assert.equal(a.status, 'respuesta');
  const t = all(a);
  for (const re of [/niebla de agua/i, /detección de humo/i, /bomberos/i]) assert.match(t, re);
  assert.match(t, /no vincula/);
});

test('RF-51 · «explícame el FLEX-2» abre con una explicación en español, sin mezclarlo con FLEX', () => {
  const a = ask('explícame el FLEX-2');
  assert.equal(a.status, 'respuesta');
  assert.ok(a.entities.includes('PSI-68'));
  for (const id of ['PSI-69', 'FLEX-005', 'FLEX-006']) assert.ok(!a.entities.includes(id), `no mezcla ${id}`);
  assert.match(a.text, /Experimento de extinción de llamas 2/);
  assert.match(a.text, /Estación Espacial Internacional/);
  assert.match(a.text, /2016.*2019/);
  assert.match(a.text, /gotas de combustible líquido/);
  assert.match(a.text, /combustor real/, 'objetivo traducido');
  assert.match(a.text, /traducción de PYROS/);
  assert.doesNotMatch(a.text, /The primary goal/);
  assert.ok(a.items.some(i => /The primary goal/.test(i.text) && i.source), 'el original en inglés queda como fuente');
  assert.doesNotMatch(all(a), REINTERPRETA);
});

test('RF-51 · «dame los datos sobre flex 2» muestra los 8 ensayos de su tabla', () => {
  const a = ask('dame los datos sobre flex 2 y que es eso');
  assert.equal(a.status, 'respuesta');
  assert.ok(!a.entities.includes('PSI-69') && !a.entities.includes('FLEX-005'));
  const rows = a.items.filter(i => /^Ensayo \d+ de PSI-68/.test(i.text));
  assert.equal(rows.length, 8);
  assert.match(rows[0].text, /IsoOctane/);
  assert.match(rows[0].text, /Initial Droplet Diameter: 1\.5 - 5 mm/);
  assert.ok(rows.every(r => r.source && r.kind === 'DATO PUBLICADO'));
});

test('RF-51 · una tabla grande muestra columnas y algunas filas; un programa con varias investigaciones las resume', () => {
  const big = ask('dame los datos de PSI-69');
  assert.match(all(big), /Columnas de .*PSI-69/);
  assert.ok(big.items.filter(i => /^Ensayo \d+ de PSI-69/.test(i.text)).length <= 3);
  const acme = ask('¿Qué es ACME?');
  assert.match(acme.text, /6 investigaciones/);
  assert.match(acme.text, /Combustión avanzada/);
  assert.match(acme.text, /llamas de combustibles gaseosos/);
});

test('RF-51 · un nombre corto se reconoce si aparece por separado del largo', () => {
  const a = ask('háblame de flex y de flex 2');
  assert.ok(a.entities.includes('PSI-69') && a.entities.includes('PSI-68'), a.entities.join());
});

test('RF-51 · cada investigación del inventario tiene su objetivo traducido', async () => {
  const { OBJECTIVE_ES } = await import('../../src/data/psi/resumen-es.ts');
  for (const inv of inventory.investigaciones) assert.ok(OBJECTIVE_ES[inv.psiId], inv.psiId);
});

// ——— RF-54 · Pyro responde también lo general, los superlativos y los programas por separado ———
const RF54 = ['qué es pyros', 'qué puedo hacer aquí', 'cómo funciona el simulador', 'de dónde salen los datos', 'qué es la microgravedad',
  'qué es una llama de difusión', 'qué es psi', 'qué es la ley d2', 'cuál ardió más tiempo', 'cuál fue la llama más larga en saffire',
  'qué experimento tiene más ensayos', 'qué material se quemó en saffire', 'cuál es la diferencia entre flex y flex 2',
  'qué investigaciones hay sobre humo', 'cómo se apaga un incendio en la estación espacial', 'qué pasó con la llama en microgravedad', 'gracias'];

test('RF-54 · qué es PYROS, qué se puede hacer y cómo funciona el simulador, sin abstenerse', () => {
  const a = ask('¿Qué es PYROS?');
  assert.equal(a.status, 'ayuda');
  assert.match(a.text, /Investigaciones.*Análisis SI.*Simulador/s);
  assert.match(all(ask('¿Qué puedo hacer aquí?')), /Comparar ensayos|Cuaderno/);
  const sim = ask('¿cómo funciona el simulador?', {pair: null, memory: ['SAFFIRE-V-2']});
  assert.notEqual(sim.status, 'abstencion');
  assert.match(all(sim), /educativ/);
  assert.ok(sim.items.some(i => i.kind === 'LÍMITE'), 'el límite del modelo queda a la vista');
  assert.doesNotMatch(all(sim), /SAFFIRE-V-2/, 'no hereda la respuesta anterior');
});

test('RF-54 · de dónde salen los datos: cada origen con su fuente', () => {
  const a = ask('¿De dónde salen los datos?');
  assert.equal(a.status, 'respuesta');
  assert.ok(a.items.length >= 3 && a.items.every(i => i.source), 'cada origen cita una fuente');
  assert.match(all(a), /PSI/);
  assert.ok(a.items.some(i => /spaceappschallenge/.test(i.source?.url ?? '')), 'página del reto');
});

test('RF-54 · glosario: la definición se marca como explicación de PYROS y se apoya en datos citados', () => {
  for (const [q, re] of [['¿Qué es la microgravedad?', /9[.,]8 m\/s²/], ['¿Qué es una llama de difusión?', /PSI-106|PSI-21/], ['¿Qué es PSI?', /Physical Sciences Informatics/], ['¿Qué es la ley d2?', /d² = d₀² − K·t/]] as const) {
    const a = ask(q);
    assert.equal(a.status, 'respuesta', q);
    assert.match(all(a), re, q);
    assert.ok(a.items.some(i => i.kind === 'LÍMITE' && /explicación (general )?de PYROS/.test(i.text)), `${q}: definición marcada`);
    assert.ok(a.items.some(i => i.source), `${q}: algún dato citado`);
    assert.doesNotMatch(all(a), REINTERPRETA, q);
  }
  const d2 = all(ask('¿Qué es la ley d²?'));
  assert.match(d2, /FLEX-005.*FLEX-006/s, 'calcula la ley con las gotas publicadas');
});

test('RF-54 · superlativos: nombra la corrida y su valor', () => {
  const a = ask('¿Cuál ardió más tiempo?', {pair: ['FLEX-005', 'FLEX-006'], memory: []});
  assert.match(a.text, /FLEX-006 \(9\.6 s\)/);
  const b = ask('¿Cuál fue la llama más larga en Saffire?');
  assert.match(b.text, /SAFFIRE-V-2 \(14\.0 cm\)/);
  assert.ok(b.entities.every(id => id.startsWith('SAFFIRE-')));
  const c = ask('¿Qué experimento tiene más ensayos?');
  assert.equal(c.status, 'respuesta');
  const rows = new Map<string, number>();
  for (const t of tables) rows.set(t.psiId, (rows.get(t.psiId) ?? 0) + t.filas.length);
  const [topId, topRows] = [...rows].sort((x, y) => y[1] - x[1])[0];
  assert.match(c.text, new RegExp(`${topId}.*${topRows}`));
});

test('RF-54 · material de cada corrida y programas por separado', () => {
  const a = ask('¿Qué material se quemó en Saffire?');
  const t = all(a);
  assert.match(t, /SAFFIRE-I-1.*SIBAL.*algodón y fibra de vidrio/s);
  assert.match(t, /SAFFIRE-V-2.*Tejido de algodón/s);
  assert.doesNotMatch(t, /FLEX-00/);
  const b = ask('¿Cuál es la diferencia entre FLEX y FLEX 2?', {pair: ['FLEX-005', 'FLEX-006'], memory: []});
  assert.equal(b.status, 'respuesta');
  assert.doesNotMatch(b.text, /Comparación de FLEX-005/);
  assert.match(all(b), /PSI-69/);
  assert.match(all(b), /PSI-68/);
  assert.ok(b.items.some(i => i.kind === 'LÍMITE' && /programas distintos/.test(i.text)));
});

test('RF-54 · humo y apagar un incendio usan el mapa de seguridad del reto', () => {
  const smoke = all(ask('¿Qué investigaciones hay sobre humo?'));
  assert.match(smoke, /PSI-102/);
  assert.match(smoke, /PSI-101/);
  const off = ask('¿Cómo se apaga un incendio en la estación espacial?');
  assert.equal(off.status, 'respuesta');
  assert.match(off.text, /supresión/i);
});

test('RF-54 · qué pasó en microgravedad resume lo observado; gracias responde corto y sin datos', () => {
  const a = ask('¿Qué pasó con la llama en microgravedad?', {pair: ['FLEX-005', 'FLEX-006'], memory: []});
  assert.doesNotMatch(a.text, /^Comparación de/);
  for (const run of catalog.runs) assert.ok(all(a).includes(run.id), run.id);
  const thanks = ask('gracias', {pair: null, memory: ['PSI-69', 'FLEX-005']});
  assert.equal(thanks.status, 'ayuda');
  assert.equal(thanks.items.length, 0);
  assert.doesNotMatch(thanks.text, /PSI-69/);
  assert.ok(thanks.text.length < 160);
});

test('RF-54 · la batería completa responde sin reinterpretar y la pregunta de seguimiento sigue usando la memoria', () => {
  for (const q of RF54) {
    const a = ask(q, {pair: ['FLEX-005', 'FLEX-006'], memory: ['SAFFIRE-V-2']});
    assert.notEqual(a.status, 'abstencion', q);
    assert.doesNotMatch(all(a), REINTERPRETA, q);
  }
  assert.match(all(ask('¿y su presión?', {pair: null, memory: ['FLEX-005']})), /760 mmHg/);
});
