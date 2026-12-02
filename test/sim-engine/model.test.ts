import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CONDITIONS, NX, NY, OXYGEN_LIMIT, gravity, samplePair, sampleField, STEPS_PER_SECOND, type Field } from '../../src/sim-engine/model.ts';

const tick = 5 * STEPS_PER_SECOND;
const LIT = 110;
/** Medición independiente: caja envolvente recalculada desde la emisión, sin usar width/height del motor. */
function box(field: Field) {
  let minX = NX, maxX = -1, minY = NY, maxY = -1;
  field.emission.forEach((v, i) => {
    if (v < LIT) return;
    const x = i % NX, y = Math.floor(i / NX);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  });
  return maxX < 0 ? {width: 0, height: 0} : {width: maxX - minX + 1, height: maxY - minY + 1};
}
function centroidX(field: Field) {
  let sum = 0, weight = 0;
  field.emission.forEach((v, i) => { sum += (i % NX) * v; weight += v; });
  return sum / weight;
}
test('Dos cámaras idénticas reproducen exactamente el campo y el reloj', () => {
  const pair = samplePair(DEFAULT_CONDITIONS, gravity.earth, gravity.earth, tick);
  assert.deepEqual(pair.left, pair.right);
  assert.equal(pair.tick, tick);
});
test('La sección difusiva resulta aproximadamente circular y la terrestre más alargada (medido desde la emisión)', () => {
  const {left, right} = samplePair(DEFAULT_CONDITIONS, gravity.earth, gravity.space, tick);
  const earth = box(left), space = box(right);
  assert.ok(Math.abs(space.height / space.width - 1) < 0.12);
  assert.ok(earth.height / earth.width > (space.height / space.width) * 1.4);
});
test('La altura de llama crece con la gravedad: Luna < Marte < Tierra', () => {
  const [moon, mars, earth] = [gravity.moon, gravity.mars, gravity.earth].map(g => box(sampleField(DEFAULT_CONDITIONS, g, tick)).height);
  assert.ok(moon < mars, `Luna ${moon} debe ser menor que Marte ${mars}`);
  assert.ok(mars < earth, `Marte ${mars} debe ser menor que Tierra ${earth}`);
});
test('Sin flujo lateral ni flotación el campo es simétrico; con flujo se desplaza aguas abajo', () => {
  const still = sampleField(DEFAULT_CONDITIONS, gravity.space, tick);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX / 2; x++) {
    assert.equal(still.emission[y * NX + x], still.emission[y * NX + (NX - 1 - x)]);
  }
  const windy = sampleField({...DEFAULT_CONDITIONS, wind: 0.3}, gravity.space, tick);
  assert.ok(centroidX(windy) > centroidX(still) + 1);
});
test('Con 0 % de O₂ no hay llama en ningún entorno', () => {
  for (const g of Object.values(gravity)) {
    const field = sampleField({...DEFAULT_CONDITIONS, oxygen: 0}, g, tick);
    assert.equal(field.extinguished, true);
    assert.equal(Math.max(...field.emission), 0);
    assert.deepEqual([field.width, field.height, field.aspect], [0, 0, 0]);
  }
});
test('El umbral educativo de O₂ separa extinción y combustión', () => {
  const below = sampleField({...DEFAULT_CONDITIONS, oxygen: OXYGEN_LIMIT - 0.5}, gravity.earth, tick);
  const above = sampleField({...DEFAULT_CONDITIONS, oxygen: OXYGEN_LIMIT + 2}, gravity.earth, tick);
  assert.equal(below.extinguished, true);
  assert.equal(above.extinguished, false);
  assert.ok(box(above).height > 0);
});
test('El rango de O₂ admite 0–40 % y rechaza valores fuera', () => {
  assert.doesNotThrow(() => sampleField({...DEFAULT_CONDITIONS, oxygen: 40}, gravity.earth, tick));
  assert.throws(() => sampleField({...DEFAULT_CONDITIONS, oxygen: 40.5}, gravity.earth, tick), RangeError);
  assert.throws(() => sampleField({...DEFAULT_CONDITIONS, oxygen: -1}, gravity.earth, tick), RangeError);
});
test('Las condiciones comunes cambian el campo de emisión calculado', () => {
  const baseline = sampleField(DEFAULT_CONDITIONS, gravity.earth, tick);
  for (const patch of [{oxygen: 16}, {pressure: 85}, {temperature: 275}, {wind: 0.3}, {fuel: 'gas' as const}]) {
    const result = sampleField({...DEFAULT_CONDITIONS, ...patch}, gravity.earth, tick);
    assert.notDeepEqual(result.emission, baseline.emission);
  }
});
test('Modelo acotado: datos corruptos y reloj inválido se rechazan', () => {
  assert.throws(() => sampleField({...DEFAULT_CONDITIONS, pressure: NaN}, gravity.earth, 0), RangeError);
  assert.throws(() => sampleField(DEFAULT_CONDITIONS, Infinity, 0), RangeError);
  assert.throws(() => sampleField(DEFAULT_CONDITIONS, gravity.earth, -1), RangeError);
});
test('Reiniciar reproduce el instante inicial; el impulso se desarrolla con el tiempo', () => {
  const start = sampleField(DEFAULT_CONDITIONS, gravity.earth, 0);
  assert.deepEqual(start, sampleField(DEFAULT_CONDITIONS, gravity.earth, 0));
  assert.notDeepEqual(start.emission, sampleField(DEFAULT_CONDITIONS, gravity.earth, tick).emission);
});
test('La máscara medida cabe en el sensor en los cuatro escenarios nominales', () => {
  for (const acceleration of Object.values(gravity)) {
    const field = sampleField(DEFAULT_CONDITIONS, acceleration, tick);
    const cells = [...field.emission.keys()].filter(i => field.emission[i] >= 110);
    const xs = cells.map(i => i % NX), ys = cells.map(i => Math.floor(i / NX));
    assert.ok(Math.min(...xs)>0 && Math.max(...xs)<NX-1);
    assert.ok(Math.min(...ys)>0 && Math.max(...ys)<NY-1);
    assert.equal(field.width, Math.max(...xs) - Math.min(...xs) + 1);
    assert.equal(field.height, Math.max(...ys) - Math.min(...ys) + 1);
  }
});
