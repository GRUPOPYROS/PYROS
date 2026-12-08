export interface Citation {
  id: string;
  title: string;
  locator: string;
  url: string;
  excerpt: string;
  localUrl?: string;
}
export interface Reading {
  key: string;
  label: string;
  value: string | null;
  unit: string;
  sourceId: string;
}
export interface Experiment {
  id: string;
  title: string;
  program: string;
  type: string;
  fuel: string;
  platform: string;
  summary: string;
  limitation: string;
  conditions: Reading[];
  observations: Reading[];
  sources: Citation[];
}
export type Section = 'conditions' | 'observations';
export type Relation = 'same' | 'different' | 'incomplete' | 'incompatible';
export const RELATION_LABELS: Record<Relation, string> = {
  same: 'Igual', different: 'Cambió', incomplete: 'Sin par', incompatible: 'Unidades distintas',
};
export interface ComparisonRow {
  key: string;
  label: string;
  relation: Relation;
  a?: Reading;
  b?: Reading;
}
export interface Reference { recordId: string; sourceId: string }

export function formatReading(reading?: Reading) {
  if (reading?.value == null) return 'no reportado';
  return [reading.value, reading.unit].filter(Boolean).join(' ');
}
export function buildRows(a: Experiment, b: Experiment, section: Section): ComparisonRow[] {
  const keys = new Set([...a[section], ...b[section]].map(reading => reading.key));
  return [...keys].map(key => {
    const left = a[section].find(reading => reading.key === key);
    const right = b[section].find(reading => reading.key === key);
    let relation: Relation = 'incomplete';
    if (left?.value != null && right?.value != null) {
      if (left.unit !== right.unit) relation = 'incompatible';
      else relation = left.value === right.value ? 'same' : 'different';
    }
    return {key, label: (left ?? right)!.label, a: left, b: right, relation};
  });
}

export const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function comparisonScope(a:Experiment,b:Experiment):string {
  if (a.type!==b.type) return a.type+' ('+a.id+') y '+b.type+' ('+b.id+') miden fenómenos distintos. Solo se pueden contrastar campos que describan la misma magnitud. Cada resultado conserva el alcance de su ensayo.';
  if (a.program!==b.program || a.platform!==b.platform || a.fuel!==b.fuel) return 'Las campañas, plataformas o materiales difieren. La comparación es descriptiva y no permite atribuir los resultados a una sola variable.';
  return 'La pareja comparte material, tipo y plataforma. Dos observaciones permiten describir diferencias, sin establecer causalidad.';
}
const aliases: [RegExp, RegExp][] = [
  [/presion|pressure/, /presion|pressure/],
  [/duracion|tiempo|duro|duraron|dura /, /duracion|tiempo|duration|burn.time|burning.time/],
  [/oxigeno|\bo2\b|o₂/, /oxigeno|oxygen|\bo2\b|o₂/],
  [/diametro|tamano/, /diametro|diameter/],
  [/temperatura|grados/, /temperatura|temperature/],
  [/flujo|velocidad/, /flujo|flow|velocidad|velocity/],
  [/extincion|extingu|apago/, /extincion|extinction|desenlace|resultado|outcome/],
  [/longitud.*llama|llama.*longitud/, /longitud.*llama/],
];
export interface Answer {
  kind: 'answer' | 'missing';
  text: string;
  citations: Reference[];
}
export function ask(question: string, a: Experiment, b: Experiment): Answer {
  const q = normalize(question.trim());
  const citations: Reference[] = [];
  const fallback = (detail: string): Answer => ({
    kind:'missing', text:'no hay evidencia suficiente. ' + detail, citations
  });
  if (!q || q.length > 500) return fallback('Escribe una pregunta sobre la pareja seleccionada, de hasta 500 caracteres.');
  const records = [a, b];
  const mentionedIds=q.match(/\b(?:flex|saffire)-[a-z0-9-]+/g)??[];
  if(mentionedIds.some(id=>!records.some(r=>normalize(r.id)===id))) return fallback('Selecciona la corrida mencionada en el comparador para consultar sus fuentes.');
  const targeted = records.filter(r => q.includes(normalize(r.id)));
  const scope = targeted.length ? targeted : records;
  const addSource = (rec: Experiment, id?: string) => {
    const source = rec.sources.find(s => s.id === id) ?? rec.sources[0];
    if (source && !citations.some(c => c.recordId === rec.id && c.sourceId === source.id)) citations.push({recordId:rec.id, sourceId:source.id});
  };
  if (/por que|causa|segur|predi|peligro|riesgo|probabilidad|recomend|toxic|luna|marte|jupiter|hipotet|\bsi\b|haria|har[ií]a|hizo que|provoc|produce|influy|explica que|pued[oe]|necesit|respira|deberi|afecta|efecto de|arder[aá]/.test(q)) {
    return fallback('Estas corridas describen observaciones concretas. Para responder haría falta evidencia experimental específica de la causa, entorno o riesgo indicado.');
  }
  if (/diametro.*llama|llama.*diametro|ancho.*llama|altura.*llama/.test(q)) return fallback('Falta la medida de forma solicitada para la llama. El diámetro de una gota corresponde al líquido y la longitud de llama es una magnitud distinta.');
  if (/limit|comparable|comparabilidad/.test(q)) {
    scope.forEach(r => addSource(r));
    return { kind:'answer', text:comparisonScope(a,b)+'\n\n'+scope.map(r => r.id + ' · ' + r.limitation).join('\n\n'), citations };
  }
  if (/que (cambio|cambia|condiciones)|diferenc|condiciones cambiaron/.test(q)) {
    records.forEach(r => addSource(r));
    const differences = buildRows(a,b,'conditions').filter(row => row.relation === 'different');
    const meta: [string, keyof Pick<Experiment,'type'|'fuel'|'platform'>][]=[['Tipo de ensayo','type'],['Material','fuel'],['Plataforma','platform']];
    const findings = meta.filter(([,key])=>a[key]!==b[key]).map(([label,key])=>label+': '+a[key]+' ('+a.id+') / '+b[key]+' ('+b.id+').');
    findings.push(...differences.map(row => row.label + ': ' + formatReading(row.a) + ' (' + a.id + ') / ' + formatReading(row.b) + ' (' + b.id + ').'));
    return {kind:'answer', text:(findings.join('\n') || 'No se registraron diferencias en los campos con unidades compartidas.')+'\n\n'+comparisonScope(a,b), citations};
  }
  const intents = aliases.filter(([pattern]) => pattern.test(q));
  if(intents.length>1) return fallback('Consulta una magnitud cada vez para identificar con precisión su valor, unidad y ubicación en la fuente.');
  const intent = intents[0];
  if (intent) {
    // A word such as “presión” is insufficient grounds for answering a question
    // about an unobserved outcome. Accept descriptive field lookups only.
    const common='a al ambos ambas ante bajo con como comparame compara cuanto cuanta cuantas cuantos cual cuales cuentame d de del dime durante e el ella ellas ello ellos en entre era eran es esa ese esas esos esta este estas estos fueron fue ha habia han hay indicame la las lo los me menciona midio midieron muestra muestrame o para por que reporta reportada reportado reportados reportaron reporto registra registrada registrado registraron registro registros resultado resultados se seleccionada seleccionadas seleccionados son su sus tabulada tabla tablas te tenia tenian tienen tiene tiene tuvo tuvieron un una uno unos unas valor valores y experimento experimentos ensayos ensayo ambiente camara corridas corrida de ensayo duracion duro duraron dura tiempo combustion gota gotas extinguio extincion de al ultimo ultima maxima maximo minima minimo inicial final diametro tamano temperatura grados presion oxygen oxigeno porcentaje molar aire flujo velocidad longitud estable mmhg kpa mol cantidad indica segun nasa lectura lecturas uso usaron utilizo utilizaron empleo emplearon aplico aplicaron';
    const allowed=new Set((common+' '+scope.map(r=>[r.id,r.title,r.program,r.fuel,r.platform,r.type,...r.conditions.map(m=>m.label),...r.observations.map(m=>m.label)].join(' ')).join(' ')).split(/[^\p{L}\p{N}]+/u).map(normalize));
    const words=q.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if(words.some(word=>!allowed.has(word))) return fallback('La pregunta incluye una condición o un resultado que no está identificado en esas mediciones. Puedes consultar la presión, el oxígeno o el tiempo reportados.');
    let found = false;
    const lines = scope.map(rec => {
      const readings = [...rec.conditions, ...rec.observations].filter(m => intent[1].test(normalize(m.label+' '+m.key)));
      const available = readings.filter(m => m.value != null);
      if (!available.length) return rec.id + ' · no reportado.';
      found = true;
      available.forEach(m => addSource(rec,m.sourceId));
      return rec.id + ' · ' + available.map(m => m.label + ': ' + formatReading(m)).join('; ') + '.';
    });
    return found ? {kind:'answer', text:lines.join('\n\n'), citations} : fallback('Falta una medición de esa variable en las fichas seleccionadas.');
  }
  if (/observ|resultad|hallazg|resum|combustible/.test(q)) {
    scope.forEach(r => addSource(r));
    return {kind:'answer', text:scope.map(r => r.id + ' · ' + (/combustible/.test(q) ? r.fuel : r.summary)).join('\n\n'), citations};
  }
  return fallback('No encontré una medición o un fragmento que responda a esa pregunta en los registros seleccionados.');
}
