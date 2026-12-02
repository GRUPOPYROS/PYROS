// Auditoría de contraste WCAG 2.x para los pares texto/fondo de la paleta de PYROS.
// Uso: node scripts/auditar-contraste.mjs  (sale con código 1 si algún par de texto normal baja de AA 4,5:1)
const hex = h => h.replace('#', '').match(/../g).map(x => parseInt(x, 16) / 255);
const lum = h => { const [r, g, b] = hex(h).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (fg, bg) => { const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };

const pares = [
  ['Texto principal (--ink) sobre página', '#f5f4ee', '#101215'],
  ['Texto secundario (--sub) sobre página', '#b3b8be', '#101215'],
  ['Texto secundario (--sub) sobre panel', '#b3b8be', '#191c20'],
  ['Texto secundario (--sub) sobre cámara', '#b3b8be', '#101519'],
  ['Pie de cámara (.sim-caption) sobre página', '#a0aab4', '#101215'],
  ['Límites del modelo (.sim-limits) sobre página', '#9ea9b3', '#101215'],
  ['Acento A (--a) sobre cámara', '#ff9464', '#101519'],
  ['Acento B (--b) sobre cámara', '#80cced', '#101519'],
  ['«Sin llama» (.sim-out) sobre cámara', '#ffb4a3', '#101519'],
  ['Botón primario: texto sobre #ff9557', '#1c160f', '#ff9557'],
  ['Enlace de evidencia sobre tarjeta', '#a5e0f4', '#181e24'],
  ['Etiqueta DATO PUBLICADO sobre panel', '#9bd8b5', '#191c20'],
  ['Etiqueta RESULTADO DEL MODELO sobre panel', '#ffb48f', '#191c20'],
  ['Etiqueta RANKING sobre panel', '#80cced', '#191c20'],
  ['Etiqueta INTERPRETACIÓN DE IA sobre panel', '#d7b8ff', '#191c20'],
  ['Etiqueta SUPUESTO sobre panel', '#f0d27a', '#191c20'],
  ['Barra de ranking (marca, ≥ 3:1) sobre fondo de pista', '#ff9464', '#2a2e34'],
];
let fallos = 0;
for (const [nombre, fg, bg] of pares) {
  const r = ratio(fg, bg);
  const ok = r >= 4.5;
  if (!ok) fallos++;
  console.log(`${ok ? 'AA ' : 'NO '} ${r.toFixed(2).padStart(5)}:1  ${nombre} (${fg} / ${bg})`);
}
console.log(`${pares.length} pares · ${fallos} por debajo de 4,5:1`);
process.exitCode = fallos ? 1 : 0;
