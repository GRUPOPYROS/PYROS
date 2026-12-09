/** Gráfica científica en SVG (RF-33): ejes con nombre y unidad, marcas propias por serie (no solo color), título por punto
 * y la tabla de datos como alternativa accesible. No calcula nada: dibuja los puntos que recibe. */
import { useId } from 'react';

export interface ChartPoint { x: number; y: number; label: string; note?: string }
export interface ChartSeries { id: string; label: string; tone: 'a' | 'b' | 'model' | 'data'; points: ChartPoint[]; line?: boolean; band?: boolean }
export interface ChartAxis { label: string; unit: string | null }

const W = 560, H = 300, PAD = {l: 58, r: 18, t: 14, b: 46};

/** Marcas «redondas» (1, 2, 2,5 o 5 × 10ⁿ) que cubren [min, max]. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) { const d = Math.abs(min) * 0.1 || 1; min -= d; max += d; }
  const raw = (max - min) / count, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Number(v.toPrecision(12)));
  if (out[out.length - 1] < max) out.push(Number((out[out.length - 1] + step).toPrecision(12)));
  return out;
}
const fmt = (x: number) => x.toLocaleString('es-EC', {maximumFractionDigits: 3});
const unitText = (a: ChartAxis) => a.unit ? `${a.label} (${a.unit})` : a.label;

export function Chart({title, x, y, series, summary, zeroY = false}: {title: string; x: ChartAxis; y: ChartAxis; series: ChartSeries[]; summary: string; zeroY?: boolean}) {
  const id = useId();
  const all = series.flatMap(s => s.points);
  if (!all.length) return <p className="body-note">Sin puntos que dibujar.</p>;
  // Un margen del 6 % evita que un punto quede sobre el borde y recorte su rótulo.
  const pad = (lo: number, hi: number) => { const d = (hi - lo) * 0.06 || Math.abs(hi) * 0.1 || 1; return [lo - d, hi + d] as const; };
  const [xl, xh] = pad(Math.min(...all.map(p => p.x)), Math.max(...all.map(p => p.x)));
  const [yl, yh] = pad(zeroY ? Math.min(0, ...all.map(p => p.y)) : Math.min(...all.map(p => p.y)), Math.max(...all.map(p => p.y)));
  const xt = niceTicks(zeroY && xl < 0 && Math.min(...all.map(p => p.x)) >= 0 ? 0 : xl, xh);
  const yt = niceTicks(zeroY && yl < 0 && Math.min(...all.map(p => p.y)) >= 0 ? 0 : yl, yh);
  const [x0, x1, y0, y1] = [xt[0], xt[xt.length - 1], yt[0], yt[yt.length - 1]];
  const sx = (v: number) => PAD.l + (v - x0) / (x1 - x0 || 1) * (W - PAD.l - PAD.r);
  const sy = (v: number) => H - PAD.b - (v - y0) / (y1 - y0 || 1) * (H - PAD.t - PAD.b);
  return <figure className="chart" aria-labelledby={id}>
    <figcaption id={id}>{title}</figcaption>
    <div className="chart-scroll" tabIndex={0} aria-label={`${title}: desplazable en pantallas estrechas`}><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${summary}`} preserveAspectRatio="xMidYMid meet">
      <g className="chart-grid" aria-hidden="true">
        {yt.map(v => <g key={'y' + v}><line x1={PAD.l} x2={W - PAD.r} y1={sy(v)} y2={sy(v)}/><text x={PAD.l - 8} y={sy(v)} textAnchor="end" dominantBaseline="middle">{fmt(v)}</text></g>)}
        {xt.map(v => <g key={'x' + v}><line x1={sx(v)} x2={sx(v)} y1={PAD.t} y2={H - PAD.b}/><text x={sx(v)} y={H - PAD.b + 16} textAnchor="middle">{fmt(v)}</text></g>)}
        <text className="chart-axis" x={(PAD.l + W - PAD.r) / 2} y={H - 8} textAnchor="middle">{unitText(x)}</text>
        <text className="chart-axis" transform={`translate(14 ${(PAD.t + H - PAD.b) / 2}) rotate(-90)`} textAnchor="middle">{unitText(y)}</text>
      </g>
      {series.map((s, si) => <g key={s.id} className={'chart-series tone-' + s.tone + (s.band ? ' is-band' : '')}>
        {s.line && <polyline fill="none" points={s.points.map(p => `${sx(p.x)},${sy(p.y)}`).join(' ')}/>}
        {!s.line && s.points.map(p => si % 2
          ? <rect key={p.label} x={sx(p.x) - 5} y={sy(p.y) - 5} width="10" height="10"><title>{`${p.label}: ${fmt(p.x)}, ${fmt(p.y)}${p.note ? ' · ' + p.note : ''}`}</title></rect>
          : <circle key={p.label} cx={sx(p.x)} cy={sy(p.y)} r="5.5"><title>{`${p.label}: ${fmt(p.x)}, ${fmt(p.y)}${p.note ? ' · ' + p.note : ''}`}</title></circle>)}
        {!s.line && s.points.length <= 8 && s.points.map(p => { const right = sx(p.x) > W - 130;
          return <text key={'l' + p.label} className="chart-label" x={sx(p.x) + (right ? -9 : 9)} y={sy(p.y) - 9} textAnchor={right ? 'end' : 'start'}>{p.label}</text>; })}
      </g>)}
    </svg></div>
    <ul className="chart-legend">{series.map(s => <li key={s.id}><span className={'chart-key tone-' + s.tone + (s.line ? ' is-line' : '') + (s.band ? ' is-band' : '')} aria-hidden="true"/>{s.label}</li>)}</ul>
    <details className="chart-data"><summary>Ver los datos de la gráfica</summary><div className="table-scroll"><table className="many">
      <caption className="sr">{title}</caption>
      <thead><tr><th scope="col">Serie</th><th scope="col">Punto</th><th scope="col">{unitText(x)}</th><th scope="col">{unitText(y)}</th></tr></thead>
      <tbody>{series.flatMap(s => (s.line && s.points.length > 6 ? [s.points[0], s.points[Math.floor(s.points.length / 2)], s.points[s.points.length - 1]] : s.points)
        .map(p => <tr key={s.id + p.label + p.x}><td>{s.label}</td><td>{p.label}{p.note && <small className="row-note">{p.note}</small>}</td><td>{fmt(p.x)}</td><td>{fmt(p.y)}</td></tr>))}</tbody>
    </table></div></details>
  </figure>;
}
