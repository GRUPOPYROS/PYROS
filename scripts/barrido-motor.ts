// Barrido de sensibilidad del motor educativo (auditoría Fase 3).
// Uso: node --experimental-strip-types scripts/barrido-motor.ts > evidencias/barrido-motor.txt
// Cambia una variable cada vez desde las condiciones por defecto (t = 5 s) y mide la máscara luminosa (emisión ≥ 110).
import { DEFAULT_CONDITIONS, ENGINE_LIMITS, NX, NY, STEPS_PER_SECOND, gravity, sampleField, type Conditions } from '../src/sim-engine/model.ts';

const tick = 5 * STEPS_PER_SECOND;
const LIT = 110;
function measure(c: Conditions, g: number) {
  const f = sampleField(c, g, tick);
  let border = false;
  f.emission.forEach((v, i) => {
    if (v < LIT) return;
    const x = i % NX, y = Math.floor(i / NX);
    if (x === 0 || y === 0 || x === NX - 1 || y === NY - 1) border = true;
  });
  return `${String(f.width).padStart(3)} × ${String(f.height).padStart(3)} celdas · alto/ancho ${f.aspect.toFixed(2).padStart(5)}${f.extinguished ? ' · SIN LLAMA' : ''}${border ? ' · TOCA EL BORDE' : ''}`;
}
console.log(`# Barrido del motor · t = ${tick / STEPS_PER_SECOND} s · base ${JSON.stringify(DEFAULT_CONDITIONS)}`);
console.log('\n## Gravedad (resto por defecto)');
for (const [name, g] of [...Object.entries(gravity), ['máximo', ENGINE_LIMITS.gravity.max]] as const) console.log(`g = ${String(g).padEnd(5)} (${name.padEnd(6)}) → ${measure(DEFAULT_CONDITIONS, g)}`);
for (const key of ['oxygen', 'pressure', 'temperature', 'wind'] as const) {
  const {min, max, unit} = ENGINE_LIMITS[key];
  console.log(`\n## ${key} [${min}–${max} ${unit}] · Tierra y microgravedad`);
  for (const v of [min, (min + max) / 2, DEFAULT_CONDITIONS[key], max]) {
    const c = {...DEFAULT_CONDITIONS, [key]: v};
    console.log(`${String(Number(v.toFixed(3))).padStart(6)} ${unit.padEnd(4)} → Tierra ${measure(c, gravity.earth)} | µg ${measure(c, gravity.space)}`);
  }
}
console.log('\n## Combinaciones extremas que maximizan el tamaño (posible recorte)');
const big: Conditions = {pressure: ENGINE_LIMITS.pressure.min, oxygen: 16, temperature: ENGINE_LIMITS.temperature.max, wind: ENGINE_LIMITS.wind.max, fuel: 'wax'};
for (const g of [0, gravity.earth, ENGINE_LIMITS.gravity.max]) console.log(`g = ${g} · ${JSON.stringify(big)} → ${measure(big, g)}`);
