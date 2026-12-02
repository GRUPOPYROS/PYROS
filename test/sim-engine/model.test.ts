import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CONDITIONS, NX, NY, gravity, samplePair, sampleField, STEPS_PER_SECOND } from '../../src/sim-engine/model.ts';

const tick = 5 * STEPS_PER_SECOND;
test('Dos cámaras idénticas reproducen exactamente el campo y el reloj', () => {
  const pair = samplePair(DEFAULT_CONDITIONS, gravity.earth, gravity.earth, tick);
  assert.deepEqual(pair.left, pair.right);
  assert.equal(pair.tick, tick);
});
test('La sección difusiva resulta aproximadamente circular y la terrestre más alargada', () => {
  const {left, right} = samplePair(DEFAULT_CONDITIONS, gravity.earth, gravity.space, tick);
  assert.ok(Math.abs(right.aspect - 1) < 0.12);
  assert.ok(left.aspect > right.aspect * 1.4);
  assert.equal(left.aspect, left.height / left.width);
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
