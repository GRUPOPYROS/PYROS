// Evalúa el recuperador local con test/fixtures/preguntas-evaluacion.json y escribe métricas reales.
// Uso: node --experimental-strip-types scripts/evaluar-recuperacion.ts [salida.json]
import { readFile, writeFile } from 'node:fs/promises';
import { arch, cpus, platform, release } from 'node:os';
import { runsAsExperiments } from '../src/data/adapter.ts';
import { evaluateRetrieval } from '../src/data/evaluation.ts';
import { parseCatalog } from '../src/data/schema.ts';

const json = async (p: string) => JSON.parse(await readFile(new URL(p, import.meta.url), 'utf8'));
const records = runsAsExperiments(parseCatalog(await json('../src/data/catalog.v2.json')));
const {questions} = await json('../test/fixtures/preguntas-evaluacion.json');
const report = evaluateRetrieval(records, questions);
const out = JSON.stringify({date: new Date().toISOString().slice(0, 10), node: process.version, platform: `${platform()} ${release()} ${arch()}`, cpu: cpus()[0]?.model, method: 'recuperación local por intención y variable (research.ts · ask)', ...report}, null, 2) + '\n';
if (process.argv[2]) await writeFile(process.argv[2], out, 'utf8');
process.stdout.write(out);
