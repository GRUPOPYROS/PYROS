/** RF-55 · Tendencia lineal con incertidumbre sobre dos columnas de una tabla PSI.
 * Mínimos cuadrados ordinarios, intervalo del 95 % de la pendiente con t de Student (n − 2 grados de libertad) y banda de
 * confianza de la media en el rango observado. Es RESULTADO DEL MODELO: describe una covariación en estas filas, sin causas. */
import type { TableRecord } from './psi/ingest';

export const TREND_METHOD = 'Mínimos cuadrados ordinarios sobre las filas con ambos valores. Intervalo del 95 % con t de Student (n − 2 grados de libertad); la banda es la confianza de la recta media, no de cada fila. Supone relación lineal y errores independientes de varianza constante.';

export interface TrendPoint { x: number; y: number }
export interface LinearTrend {
  n: number; df: number; slope: number; intercept: number; seSlope: number; seIntercept: number;
  tCrit: number; ci95: [number, number]; includesZero: boolean; r: number; r2: number; residualSE: number;
  xMin: number; xMax: number; band: {x: number; fit: number; lo: number; hi: number}[];
  kind: 'RESULTADO DEL MODELO'; method: string;
}

/** ln Γ(x), aproximación de Lanczos (g = 7, 9 coeficientes): error relativo < 1e-13 para x > 0. */
function lnGamma(x: number): number {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Beta incompleta regularizada I_x(a, b) por fracción continua (método de Lentz). */
function betaInc(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - betaInc(1 - x, b, a);
  const front = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - (lnGamma(a) + lnGamma(b) - lnGamma(a + b))) / a;
  const tiny = 1e-300;
  let f = 1, c = 1, d = 0;
  for (let i = 0; i <= 300; i++) {
    const m = Math.floor(i / 2);
    const num = i === 0 ? 1 : i % 2 === 0 ? (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m)) : -((a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 + num * d; d = Math.abs(d) < tiny ? tiny : d; d = 1 / d;
    c = 1 + num / c; c = Math.abs(c) < tiny ? tiny : c;
    const cd = c * d;
    f *= cd;
    if (Math.abs(1 - cd) < 1e-14) break;
  }
  return front * (f - 1);
}

/** Función de distribución de la t de Student. */
function tCdf(t: number, df: number): number {
  const tail = 0.5 * betaInc(df / (df + t * t), df / 2, 0.5);
  return t >= 0 ? 1 - tail : tail;
}

/** Cuantil p de la t de Student con df grados de libertad (bisección sobre la distribución). */
export function tQuantile(p: number, df: number): number {
  if (!(df >= 1) || !Number.isFinite(df)) throw new RangeError('Los grados de libertad deben ser un número ≥ 1.');
  if (!(p > 0 && p < 1)) throw new RangeError('La probabilidad debe estar entre 0 y 1.');
  if (p < 0.5) return -tQuantile(1 - p, df);
  let lo = 0, hi = 1;
  while (tCdf(hi, df) < p) hi *= 2;
  for (let i = 0; i < 200 && hi - lo > 1e-12; i++) { const mid = (lo + hi) / 2; if (tCdf(mid, df) < p) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** Recta de mínimos cuadrados con su incertidumbre. null con menos de 3 puntos, valores no finitos o X sin variación. */
export function linearTrend(points: TrendPoint[], bandSteps = 24): LinearTrend | null {
  const n = points.length;
  if (n < 3 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  const mx = points.reduce((s, p) => s + p.x, 0) / n, my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (const p of points) { sxx += (p.x - mx) ** 2; sxy += (p.x - mx) * (p.y - my); syy += (p.y - my) ** 2; }
  if (sxx === 0) return null;
  const slope = sxy / sxx, intercept = my - slope * mx, df = n - 2;
  const sse = Math.max(0, points.reduce((s, p) => s + (p.y - intercept - slope * p.x) ** 2, 0));
  const residualSE = Math.sqrt(sse / df);
  const seSlope = residualSE / Math.sqrt(sxx), seIntercept = residualSE * Math.sqrt(1 / n + mx * mx / sxx);
  const tCrit = tQuantile(0.975, df);
  const ci95: [number, number] = [slope - tCrit * seSlope, slope + tCrit * seSlope];
  const r = syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
  const xs = points.map(p => p.x), xMin = Math.min(...xs), xMax = Math.max(...xs);
  const band = Array.from({length: bandSteps + 1}, (_, i) => {
    const x = i === bandSteps ? xMax : xMin + (xMax - xMin) * i / bandSteps;
    const fit = intercept + slope * x, half = tCrit * residualSE * Math.sqrt(1 / n + (x - mx) ** 2 / sxx);
    return {x, fit, lo: fit - half, hi: fit + half};
  });
  return {n, df, slope, intercept, seSlope, seIntercept, tCrit, ci95, includesZero: ci95[0] <= 0 && ci95[1] >= 0,
    r, r2: r * r, residualSE, xMin, xMax, band, kind: 'RESULTADO DEL MODELO', method: TREND_METHOD};
}

const IDENTIFIER = /#|identifier|identificador|date|fecha|gmt|hora|time stamp/i;
const num = (x: number) => x.toLocaleString('es-EC', {maximumSignificantDigits: 4});

/** Otras columnas que toman más de un valor en las filas usadas (filas: 1 = primera fila de datos). Se excluyen los ejes y
 * los identificadores (contadores, códigos, fechas y horas). Son condiciones que la recta no separa. */
export function varyingConditions(table: Pick<TableRecord, 'columnas' | 'filas'>, axes: [string, string], rows: number[]): string[] {
  const out: string[] = [];
  table.columnas.forEach((c, i) => {
    if (axes.includes(c.name) || IDENTIFIER.test(c.name)) return;
    const values = rows.map(r => table.filas[r - 1]?.[i]).filter(v => v !== null && v !== undefined);
    const distinct = [...new Set(values)];
    if (distinct.length < 2) return;
    if (c.type === 'text' && distinct.length > rows.length / 2) return;
    const nums = values.filter((v): v is number => typeof v === 'number');
    if (c.type === 'number' && nums.length) out.push(`${c.name} (${num(Math.min(...nums))}–${num(Math.max(...nums))}${c.unit ? ' ' + c.unit : ''})`);
    else out.push(`${c.name} (${distinct.length} valores${distinct.length <= 4 ? ': ' + distinct.join(', ') : ''})`);
  });
  return out;
}

export interface TrendStatement { text: string; kind: 'RESULTADO DEL MODELO' | 'LÍMITE' }
type Axis = {name: string; unit: string | null};

/** Frases que acompañan a la recta: cifras con unidades y sus límites. Nunca atribuyen causas. */
export function trendStatements(t: LinearTrend, x: Axis, y: Axis, varying: string[]): TrendStatement[] {
  const per = `${y.unit ?? 'unidades de ' + y.name} por ${x.unit ?? 'unidad de ' + x.name}`;
  const out: TrendStatement[] = [
    {kind: 'RESULTADO DEL MODELO', text: `Recta de mínimos cuadrados con n = ${t.n} filas: ${y.name} = ${num(t.intercept)} ${t.slope < 0 ? '−' : '+'} ${num(Math.abs(t.slope))} × ${x.name}. Pendiente ${num(t.slope)} ${per} (IC 95 %: ${num(t.ci95[0])} a ${num(t.ci95[1])}); r = ${num(t.r)}, R² = ${num(t.r2)}, error estándar residual ${num(t.residualSE)}${y.unit ? ' ' + y.unit : ''}.`},
    {kind: 'RESULTADO DEL MODELO', text: t.includesZero
      ? 'El intervalo de la pendiente incluye el cero: con estas filas no se distingue una tendencia lineal.'
      : `En estas filas, ${y.name} tiende a ${t.slope > 0 ? 'aumentar' : 'disminuir'} cuando ${x.name} aumenta; R² = ${num(t.r2)} indica qué fracción de la variación de ${y.name} sigue la recta.`},
    {kind: 'LÍMITE', text: `Describe una covariación entre ${t.xMin.toLocaleString('es-EC')} y ${t.xMax.toLocaleString('es-EC')}${x.unit ? ' ' + x.unit : ''}: no indica causa y no vale fuera del rango observado.${varying.length ? ` En estas filas también varían ${varying.join('; ')}: la recta no separa sus efectos.` : ''}`},
  ];
  return out;
}
