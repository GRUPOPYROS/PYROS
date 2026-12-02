import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CONDITIONS, ENGINE_LIMITS, NX, NY, OXYGEN_LIMIT, gravity, sampleField, validConditions, type Conditions } from '../../src/sim-engine/model.ts';

type NumericKey = 'pressure' | 'oxygen' | 'temperature' | 'wind';
const KEYS: NumericKey[] = ['pressure', 'oxygen', 'temperature', 'wind'];

test('Contrato del motor: cada entrada tiene rango, unidad y explicación en un único lugar', () => {
  for (const key of [...KEYS, 'gravity'] as const) {
    const l = ENGINE_LIMITS[key];
    assert.ok(l.min < l.max, key);
    assert.ok(l.unit.length > 0 && l.meaning.length > 0, key);
  }
  assert.deepEqual([ENGINE_LIMITS.oxygen.min, ENGINE_LIMITS.oxygen.max], [0, 40]);
  for (const key of KEYS) {
    const at = (v: number) => validConditions({...DEFAULT_CONDITIONS, [key]: v});
    assert.equal(at(ENGINE_LIMITS[key].min), true, key + ' mínimo');
    assert.equal(at(ENGINE_LIMITS[key].max), true, key + ' máximo');
    assert.equal(at(ENGINE_LIMITS[key].min - 1e-6), false, key + ' bajo el mínimo');
    assert.equal(at(ENGINE_LIMITS[key].max + 1e-6), false, key + ' sobre el máximo');
  }
  assert.throws(() => sampleField(DEFAULT_CONDITIONS, ENGINE_LIMITS.gravity.max + 0.01, 0), RangeError);
});

test('Barrido de esquinas del dominio: sin NaN, sin desbordes y con medidas coherentes', () => {
  const corners = (k: NumericKey) => [ENGINE_LIMITS[k].min, ENGINE_LIMITS[k].max];
  let cases = 0;
  for (const pressure of corners('pressure')) for (const oxygen of [...corners('oxygen'), OXYGEN_LIMIT, 21])
    for (const temperature of corners('temperature')) for (const wind of corners('wind'))
      for (const fuel of ['wax', 'gas'] as const) for (const g of [...Object.values(gravity), ENGINE_LIMITS.gravity.max])
        for (const tick of [0, 60, 5000]) {
          const c: Conditions = {pressure, oxygen, temperature, wind, fuel};
          const f = sampleField(c, g, tick);
          cases++;
          assert.equal(f.emission.length, NX * NY);
          assert.ok(Number.isFinite(f.aspect) && f.aspect >= 0, JSON.stringify({c, g, tick}));
          assert.ok(f.width >= 0 && f.width <= NX && f.height >= 0 && f.height <= NY);
          assert.equal(f.extinguished, oxygen < OXYGEN_LIMIT);
          if (f.extinguished) assert.equal(f.width + f.height, 0);
        }
  assert.ok(cases >= 700, `casos: ${cases}`);
});

test('Reloj extremo: el instante máximo seguro no produce NaN ni cambia el tamaño del campo', () => {
  const f = sampleField(DEFAULT_CONDITIONS, gravity.earth, Number.MAX_SAFE_INTEGER);
  assert.equal(f.emission.length, NX * NY);
  assert.ok(Number.isFinite(f.aspect));
});

test('Determinismo en todo el dominio: la misma entrada reproduce el mismo campo byte a byte', () => {
  for (const g of Object.values(gravity)) for (const tick of [7, 61]) {
    const c: Conditions = {pressure: 80, oxygen: 30, temperature: 310, wind: 0.2, fuel: 'gas'};
    assert.deepEqual(sampleField(c, g, tick), sampleField({...c}, g, tick));
  }
});
