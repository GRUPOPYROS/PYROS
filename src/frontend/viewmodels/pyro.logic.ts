/** RF-29 · Pyro, la llama astronauta. Burbujas contextuales que no se repiten, voz desactivada por defecto y
 * preferencias validadas al leerlas del navegador. Pyro ayuda; nunca bloquea una tarea ni afirma datos nuevos:
 * cada texto describe una función de la interfaz que ya existe. */
export type PyroContext = 'inicio' | 'research' | 'centro' | 'explorer' | 'ranking' | 'simulation' | 'simulation-3d' | 'jury' | 'scientist' | 'datos' | 'cuenta';
/** `auto: false`: la burbuja solo se abre al pulsar a Pyro (en el inicio no tapa el carrusel ni sus controles, RNF-12). */
export interface Tip { id: string; context: PyroContext; text: string; auto?: false }
export interface PyroPrefs { hidden: boolean; voice: boolean; still: boolean; seen: string[] }
export const PYRO_KEY = 'pyros-pyro';

export const TIPS: readonly Tip[] = [
  {id: 'tip-inicio', context: 'inicio', auto: false, text: 'El carrusel recorre los 12 programas de la NASA. Pasa el puntero o el foco por una tarjeta para previsualizarla y púlsala para ver sus acciones. Pausar lo detiene.'},
  {id: 'tip-comparador', context: 'research', text: 'Elige una corrida en A y otra en B. La tabla marca qué condición cambió y cada valor abre su fuente.'},
  {id: 'tip-centro', context: 'centro', text: 'Filtra o marca corridas: la tabla, las gráficas, las clasificaciones y el resumen cambian juntos. Similitud, cobertura y riesgo son cosas distintas.'},
  {id: 'tip-explorador', context: 'explorer', text: 'Filtra por oxígeno o presión y compara varias corridas. Lo que la fuente no reporta aparece como «no reportado».'},
  {id: 'tip-escenarios', context: 'ranking', text: 'El ranking mide parecido de condiciones, no riesgo. Mueve los pesos para ver qué variable pesa más.'},
  {id: 'tip-camaras', context: 'simulation', text: 'Las dos cámaras comparten reloj y escala. Pulsa Espacio para pausarlas a la vez.'},
  {id: 'tip-3d', context: 'simulation-3d', text: 'Si cambias el entorno o un parámetro, la escena pasa a escenario exploratorio y el valor editado se marca SUPUESTO.'},
  {id: 'tip-jurado', context: 'jury', text: 'Elige tu predicción antes de revelar la comparación. Después verás las dos cámaras sincronizadas.'},
  {id: 'tip-ia', context: 'scientist', text: 'Pregunta por una corrida concreta, como «¿Cuánto duró FLEX-005?». Si ninguna fuente lo respalda, la respuesta lo dice.'},
  {id: 'tip-datos', context: 'datos', text: 'Aquí se ve qué tablas PSI están integradas y cuáles faltan. Ningún hueco se rellena con datos inventados.'},
  {id: 'tip-cuenta', context: 'cuenta', text: 'PYROS se usa sin cuenta. Iniciar sesión solo sirve para guardar tu trabajo en el servidor.'},
];
const KNOWN = new Set(TIPS.map(t => t.id));

export const DEFAULT_PREFS: PyroPrefs = Object.freeze({hidden: false, voice: false, still: false, seen: []}) as unknown as PyroPrefs;

export const tipFor = (ctx: PyroContext) => TIPS.find(t => t.context === ctx) ?? null;

/** Burbuja que Pyro ofrece por iniciativa propia: la del contexto, si no se ha visto y Pyro no está oculto. */
export function nextTip(ctx: PyroContext, prefs: PyroPrefs): Tip | null {
  if (prefs.hidden) return null;
  const tip = tipFor(ctx);
  return tip && tip.auto !== false && !prefs.seen.includes(tip.id) ? tip : null;
}
export function markSeen(prefs: PyroPrefs, id: string): PyroPrefs {
  return prefs.seen.includes(id) || !KNOWN.has(id) ? prefs : {...prefs, seen: [...prefs.seen, id]};
}

/** Lee preferencias guardadas: JSON corrupto, tipos erróneos o ID desconocidos vuelven al valor por defecto. */
export function parsePrefs(raw: string | null): PyroPrefs {
  let v: unknown;
  try { v = raw ? JSON.parse(raw) : null; } catch { v = null; }
  if (!v || typeof v !== 'object') return {...DEFAULT_PREFS, seen: []};
  const o = v as Record<string, unknown>;
  const bool = (x: unknown) => x === true;
  const seen = Array.isArray(o.seen) ? [...new Set(o.seen.filter((x): x is string => typeof x === 'string' && KNOWN.has(x)))] : [];
  return {hidden: bool(o.hidden), voice: bool(o.voice), still: bool(o.still), seen};
}
export const serializePrefs = (p: PyroPrefs) => JSON.stringify({hidden: p.hidden, voice: p.voice, still: p.still, seen: p.seen});

interface Synth { speak(u: {text: string; lang: string}): void; cancel(): void }
type UtterCtor = new (text: string) => {text: string; lang: string};
/** Lee la burbuja en voz alta solo si el usuario activó la voz, el navegador ofrece speechSynthesis y la persona ya
 * interactuó con la página (`userActive`; una burbuja automática no habla sola al cargar). */
export function speakTip(tip: Tip, prefs: PyroPrefs, synth: Synth | undefined, Utter: UtterCtor | undefined, userActive = true): boolean {
  if (!prefs.voice || !userActive || !synth || !Utter) return false;
  synth.cancel();
  const u = new Utter(tip.text);
  u.lang = 'es';
  synth.speak(u);
  return true;
}
