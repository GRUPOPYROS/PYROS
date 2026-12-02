import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseCatalog } from '../../src/data/schema.ts';
import { runsAsExperiments } from '../../src/data/adapter.ts';
import { evaluateRetrieval, type LabeledQuestion } from '../../src/data/evaluation.ts';

const json = async (p: string) => JSON.parse(await readFile(new URL(p, import.meta.url), 'utf8'));
const records = runsAsExperiments(parseCatalog(await json('../../src/data/catalog.v2.json')));
const {questions} = await json('../fixtures/preguntas-evaluacion.json') as {questions: LabeledQuestion[]};

test('RF-14 · el recuperador local acierta el conjunto etiquetado: abstención, citas y valores', () => {
  const report = evaluateRetrieval(records, questions);
  const fails = report.results.filter(r => !r.ok);
  assert.deepEqual(fails, [], JSON.stringify(fails, null, 2));
  assert.equal(report.abstention.correct, report.abstention.expected);
  assert.equal(report.citations.precision, 1);
  assert.equal(report.citations.recall, 1);
  assert.ok(report.total >= 15);
});
