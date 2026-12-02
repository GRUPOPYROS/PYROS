/** Esquema versionado del catálogo científico de PYROS (v2).
 * Separa investigación (programa/estudio), corrida, medición y fuente. Cada medición conserva el valor y la
 * unidad originales; la normalización es opcional, explícita y reproducible mediante CONVERSIONS.
 * Ver docs/modelo-datos.md y docs/adr/0001-catalogo-v2.md. */
import { z } from 'zod';

export const SCHEMA_VERSION = '2.0.0';

/** Etiquetas persistentes para distinguir el origen de cada contenido visible (RF-11). */
export const EVIDENCE_KINDS = ['DATO PUBLICADO', 'RESULTADO DEL MODELO', 'RANKING', 'INTERPRETACIÓN DE IA', 'SUPUESTO'] as const;
export type EvidenceKind = typeof EVIDENCE_KINDS[number];

/** Conversiones de unidad permitidas. Cada normalización del catálogo debe nombrar una de estas. */
export const CONVERSIONS: Record<string, {from: string; to: string; formula: string; apply: (x: number) => number}> = {
  'mmHg->kPa': {from: 'mmHg', to: 'kPa', formula: 'kPa = mmHg × 101.325 / 760', apply: x => x * 101.325 / 760},
  'kPa->kPa': {from: 'kPa', to: 'kPa', formula: 'identidad', apply: x => x},
  '%mol->%': {from: '% mol', to: '%', formula: 'fracción molar en porcentaje (identidad)', apply: x => x},
  'cm/s->m/s': {from: 'cm/s', to: 'm/s', formula: 'm/s = cm/s ÷ 100', apply: x => x / 100},
};

const id = z.string().regex(/^[A-Z0-9][A-Z0-9-]*$/, 'ID en mayúsculas, dígitos y guiones');
const text = z.string().trim().min(1);

export const sourceSchema = z.object({
  id,
  title: text,
  organization: text,
  year: z.number().int().min(1960).max(2100),
  documentId: text,
  locator: text,
  url: z.url({protocol: /^https$/}),
  accessed: z.iso.date().nullable(),
  localUrl: z.string().startsWith('/evidence/').nullable(),
  excerpt: text,
});

export const measurementSchema = z.object({
  key: z.string().regex(/^[a-z][A-Za-z]*$/),
  label: text,
  role: z.enum(['condition', 'observation']),
  /** Papel en el diseño experimental según la fuente; null = no reportado. */
  design: z.enum(['controlled', 'varied']).nullable(),
  value: text.nullable(),
  unit: z.string(),
  uncertainty: text.nullable(),
  sourceId: id,
  kind: z.literal('DATO PUBLICADO'),
  normalized: z.object({value: z.number().finite(), unit: text, conversion: z.enum(Object.keys(CONVERSIONS) as [string, ...string[]])}).nullable(),
});

export const investigationSchema = z.object({
  id,
  name: text,
  program: text,
  objective: text.nullable(),
  platform: text,
  hardware: text.nullable(),
  fireSafetyAxes: z.array(z.enum(['prevencion', 'deteccion', 'supresion'])),
  sourceIds: z.array(id).min(1),
});

export const runSchema = z.object({
  id,
  investigationId: id,
  /** Campaña o vuelo dentro del programa (p. ej. «Saffire III»), tal como lo nombra la fuente. */
  campaign: text,
  title: text,
  fuel: text,
  geometry: text.nullable(),
  type: text,
  summary: text,
  limitation: text,
  sensors: z.array(text).nullable(),
  method: text.nullable(),
  measurements: z.array(measurementSchema).min(1),
});

export const catalogSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  investigations: z.array(investigationSchema).min(1),
  runs: z.array(runSchema).min(1),
  sources: z.array(sourceSchema).min(1),
}).superRefine((c, ctx) => {
  const issue = (message: string) => ctx.addIssue({code: 'custom', message});
  const duplicates = (ids: string[], what: string) => {
    const seen = new Set<string>();
    for (const x of ids) { if (seen.has(x)) issue(`${what} duplicado: ${x}`); seen.add(x); }
  };
  duplicates(c.investigations.map(i => i.id), 'ID de investigación');
  duplicates(c.runs.map(r => r.id), 'ID de corrida');
  duplicates(c.sources.map(s => s.id), 'ID de fuente');
  const sources = new Set(c.sources.map(s => s.id));
  const investigations = new Set(c.investigations.map(i => i.id));
  for (const inv of c.investigations) for (const s of inv.sourceIds) if (!sources.has(s)) issue(`Fuente inexistente ${s} en ${inv.id}`);
  for (const run of c.runs) {
    if (!investigations.has(run.investigationId)) issue(`Investigación inexistente ${run.investigationId} en ${run.id}`);
    duplicates(run.measurements.map(m => m.role + ':' + m.key), `Medición en ${run.id}`);
    for (const m of run.measurements) {
      if (!sources.has(m.sourceId)) issue(`Fuente inexistente ${m.sourceId} en ${run.id}/${m.key}`);
      if (m.normalized) {
        const conv = CONVERSIONS[m.normalized.conversion];
        if (m.value === null || !Number.isFinite(Number(m.value))) issue(`No se puede normalizar un dato ausente o no numérico: ${run.id}/${m.key}`);
        else if (conv.from !== m.unit || conv.to !== m.normalized.unit) issue(`Conversión ${m.normalized.conversion} incompatible con ${m.unit}: ${run.id}/${m.key}`);
        else if (Math.abs(conv.apply(Number(m.value)) - m.normalized.value) > 1e-9) issue(`Valor normalizado no reproducible: ${run.id}/${m.key}`);
      }
    }
  }
});
export type Catalog = z.infer<typeof catalogSchema>;
export type Run = z.infer<typeof runSchema>;
export type Measurement = z.infer<typeof measurementSchema>;
export type Source = z.infer<typeof sourceSchema>;

/** Valida y devuelve el catálogo; lanza un Error con todos los problemas legibles. */
export function parseCatalog(data: unknown): Catalog {
  const result = catalogSchema.safeParse(data);
  if (!result.success) throw new Error('Catálogo inválido:\n' + result.error.issues.map(i => `- ${i.path.join('.')}: ${i.message}`).join('\n'));
  return result.data;
}

/** Parámetro de un escenario de misión: o tiene fuente, o se declara SUPUESTO DE ESCENARIO. */
const scenarioParam = z.object({
  value: z.number().finite(),
  unit: text,
  sourceId: id.nullable(),
  assumption: z.boolean(),
}).refine(p => p.sourceId !== null || p.assumption, {message: 'Un parámetro sin fuente debe marcarse como SUPUESTO DE ESCENARIO (assumption: true)'});

export const scenarioSchema = z.object({
  id,
  name: text,
  version: z.number().int().min(1),
  description: text,
  gravity: scenarioParam,
  pressure: scenarioParam,
  oxygen: scenarioParam,
  flow: scenarioParam,
});
export type Scenario = z.infer<typeof scenarioSchema>;

/** Archivo de escenarios: fuentes propias + plantillas. Toda sourceId debe resolver dentro del archivo. */
export const scenarioSetSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  sources: z.array(sourceSchema.extend({url: z.url({protocol: /^https$/})})).min(1),
  scenarios: z.array(scenarioSchema).min(1),
}).superRefine((set, ctx) => {
  const ids = new Set(set.sources.map(s => s.id));
  const seen = new Set<string>();
  for (const s of set.scenarios) {
    if (seen.has(s.id)) ctx.addIssue({code: 'custom', message: `ID de escenario duplicado: ${s.id}`});
    seen.add(s.id);
    for (const key of ['gravity', 'pressure', 'oxygen', 'flow'] as const) {
      const id = s[key].sourceId;
      if (id !== null && !ids.has(id)) ctx.addIssue({code: 'custom', message: `Fuente inexistente ${id} en ${s.id}.${key}`});
    }
  }
});
export type ScenarioSet = z.infer<typeof scenarioSetSchema>;

export function parseScenarioSet(data: unknown): ScenarioSet {
  const result = scenarioSetSchema.safeParse(data);
  if (!result.success) throw new Error('Escenarios inválidos:\n' + result.error.issues.map(i => `- ${i.path.join('.')}: ${i.message}`).join('\n'));
  return result.data;
}

export function parseScenario(data: unknown): Scenario {
  const result = scenarioSchema.safeParse(data);
  if (!result.success) throw new Error('Escenario inválido:\n' + result.error.issues.map(i => `- ${i.path.join('.')}: ${i.message}`).join('\n'));
  return result.data;
}
