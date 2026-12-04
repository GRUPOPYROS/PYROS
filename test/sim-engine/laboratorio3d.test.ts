/** RF-30 · Laboratorio 3D completo con llama en volumen. Lógica pura: ley d² con datos publicados de FLEX, tamaño de
 * llama publicado o SUPUESTO, colocación del volumen respecto a la fuente del motor, color por combustible y equipo
 * rotulado como esquema. La escena Three.js solo dibuja lo que devuelve esta lógica. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCatalog, parseScenarioSet } from '../../src/data/schema.ts';
import { NX, NY, SOURCE_Y } from '../../src/sim-engine/model.ts';
import { sceneFromRun, sceneFromScenario } from '../../src/sim-engine/scene3d.logic.ts';
import { burnClock, dropletBurn, emissionColor, flameExtent, flamePalette, labEquipment, volumeBox } from '../../src/sim-engine/lab3d.logic.ts';

const read = async (p: string) => JSON.parse(await readFile(new URL(p, import.meta.url), 'utf8'));
const catalog = parseCatalog(await read('../../src/data/catalog.v2.json'));
const set = parseScenarioSet(await read('../../src/data/scenarios.json'));
const run = (id: string) => catalog.runs.find(r => r.id === id)!;
const close = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b} (±${tol})`);

test('RF-30 · la gota de FLEX se consume con la ley d² y los datos publicados hasta su diámetro de extinción', () => {
  const flex = run('FLEX-005');
  const start = dropletBurn(flex, 0)!;
  assert.equal(start.diameter, 1.92);
  assert.equal(start.burning, true);
  assert.equal(start.kind, 'DATO PUBLICADO');
  // d² = d0² − K·t con K = 0,48 mm²/s: a los 3 s, d = √(1,92² − 1,44).
  close(dropletBurn(flex, 3)!.diameter, Math.sqrt(1.92 ** 2 - 0.48 * 3), 1e-9);
  // Duración hasta la extinción publicada (0,81 mm): (1,92² − 0,81²)/0,48 ≈ 6,31 s, frente a 6,34 s publicados.
  close(start.duration, (1.92 ** 2 - 0.81 ** 2) / 0.48, 1e-9);
  assert.equal(start.publishedBurnTime, 6.34);
  const end = dropletBurn(flex, 20)!;
  assert.deepEqual([end.diameter, end.burning], [0.81, false]);
  // FLEX-006: la ley d² con la tasa publicada da ≈ 8,06 s y el catálogo publica 9,6 s; se muestran ambos, no se ajusta.
  const f6 = dropletBurn(run('FLEX-006'), 0)!;
  close(f6.duration, (2.54 ** 2 - 1.53 ** 2) / 0.51, 1e-9);
  assert.equal(f6.publishedBurnTime, 9.6);
  assert.equal(dropletBurn(run('SAFFIRE-V-2'), 0), null, 'el tejido no tiene ley d²');
  assert.equal(dropletBurn(undefined, 0), null);
});

test('RF-30 · el reloj de combustión recorre la quema, mantiene la extinción un momento y vuelve a encender', () => {
  assert.deepEqual(burnClock(2, 6), {t: 2, burning: true});
  assert.deepEqual(burnClock(7, 6), {t: 6, burning: false}, 'tras la duración queda extinguida');
  assert.deepEqual(burnClock(8.5, 6), {t: 0.5, burning: true}, 'ciclo de 6 s de quema + 2 s de pausa');
  assert.throws(() => burnClock(-1, 6), RangeError);
});

test('RF-30 · el tamaño de la llama es publicado en Saffire y SUPUESTO en la gota y la mecha', () => {
  const saffire = flameExtent(sceneFromRun(run('SAFFIRE-V-2')), run('SAFFIRE-V-2'), null);
  assert.deepEqual([saffire.extent, saffire.kind, saffire.mode], [1, 'DATO PUBLICADO', 'extrusion'], '10 cm de llama estable = 1 unidad');
  assert.match(saffire.note, /longitud de llama estable publicada/);
  const drop = flameExtent(sceneFromRun(run('FLEX-005')), run('FLEX-005'), 1.5);
  assert.deepEqual([drop.kind, drop.mode], ['SUPUESTO', 'revolucion']);
  close(drop.extent, 10 * 1.5 / 100, 1e-12);
  assert.match(drop.note, /no reporta el tamaño de la llama/);
  const wick = flameExtent(sceneFromScenario(set.scenarios[0], set.sources), undefined, null);
  assert.deepEqual([wick.extent, wick.kind, wick.mode], [0.2, 'SUPUESTO', 'revolucion']);
});

test('RF-30 · el volumen se escala para que la zona luminosa del motor mida lo indicado y la fuente quede sobre la muestra', () => {
  const box = volumeBox(1, {width: NX / 4, height: 40, extinguished: false});
  close(box.sx, 4, 1e-12);
  close(box.sy, 4 * NY / NX, 1e-12);
  close(box.sourceFromBottom, box.sy * (NY - 1 - SOURCE_Y) / (NY - 1), 1e-12);
  assert.equal(volumeBox(1, {width: 0, height: 0, extinguished: true}), null, 'sin llama no hay volumen');
});

test('RF-30 · el color de la llama depende del combustible y crece con la emisión del motor', () => {
  assert.equal(flamePalette(run('FLEX-005')).palette, 'azul', 'el metanol arde casi sin hollín');
  assert.equal(flamePalette(run('SAFFIRE-V-2')).palette, 'hollin');
  assert.equal(flamePalette(undefined).palette, 'hollin', 'la mecha de cera produce hollín');
  assert.equal(flamePalette(run('FLEX-005')).kind, 'SUPUESTO');
  for (const palette of ['azul', 'hollin'] as const) {
    assert.deepEqual(emissionColor(0, palette), [0, 0, 0]);
    const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const steps = [0.1, 0.3, 0.5, 0.7, 1].map(e => lum(emissionColor(e, palette)));
    assert.ok(steps.every((v, i) => i === 0 || v > steps[i - 1]), `${palette}: luminancia creciente`);
    assert.ok(emissionColor(1, palette).every(v => v >= 0 && v <= 1));
  }
  const [r, , b] = emissionColor(0.5, 'azul');
  assert.ok(b > r);
  const [r2, , b2] = emissionColor(0.5, 'hollin');
  assert.ok(r2 > b2);
});

test('RF-30 · el laboratorio incluye cámara, soporte, encendedor, cámaras y sensores, todo rotulado como esquema', () => {
  const ids = (s: ReturnType<typeof sceneFromRun>) => labEquipment(s).map(x => x.id);
  assert.deepEqual(ids(sceneFromRun(run('FLEX-005'))).slice(0, 4), ['modulo', 'rack', 'camara-combustion', 'soporte-gota']);
  assert.ok(ids(sceneFromRun(run('SAFFIRE-V-2'))).includes('tunel-flujo'));
  assert.ok(ids(sceneFromRun(run('SAFFIRE-V-2'))).includes('ventilador'));
  const all = labEquipment(sceneFromRun(run('FLEX-005')));
  assert.ok(all.some(x => x.id === 'encendedor') && all.some(x => /cámara de vídeo/i.test(x.label)) && all.some(x => /O₂/.test(x.label)));
  assert.ok(all.every(x => x.kind === 'SUPUESTO' && /esquem/i.test(x.note)));
});
