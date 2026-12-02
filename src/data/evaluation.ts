/** Evaluación del recuperador local con preguntas etiquetadas (RF-14). Funciones puras. */
import { ask, type Experiment } from '../frontend/research.ts';

export interface LabeledQuestion {
  id: string; pair: [string, string]; question: string;
  expect: 'answer' | 'missing'; citations?: string[]; mustContain?: string[];
}
export interface QuestionResult {
  id: string; ok: boolean; expected: 'answer' | 'missing'; got: 'answer' | 'missing';
  citationsExpected: string[]; citationsGot: string[]; missingText: string[]; ms: number;
}
export interface EvaluationReport {
  total: number; correct: number;
  abstention: {expected: number; correct: number};
  citations: {precision: number; recall: number};
  medianMs: number; results: QuestionResult[];
}

export function evaluateRetrieval(records: Experiment[], questions: LabeledQuestion[], clock: () => number = () => performance.now()): EvaluationReport {
  const byId = new Map(records.map(r => [r.id, r]));
  let tp = 0, fp = 0, fn = 0;
  const results = questions.map(q => {
    const [a, b] = q.pair.map(id => { const r = byId.get(id); if (!r) throw new Error(`Corrida desconocida en ${q.id}: ${id}`); return r; });
    const t0 = clock();
    const answer = ask(q.question, a, b);
    const ms = clock() - t0;
    const got = answer.citations.map(c => c.recordId + '/' + c.sourceId).sort();
    const expected = [...(q.citations ?? [])].sort();
    if (q.expect === 'answer') {
      tp += got.filter(c => expected.includes(c)).length;
      fp += got.filter(c => !expected.includes(c)).length;
      fn += expected.filter(c => !got.includes(c)).length;
    }
    const missingText = (q.mustContain ?? []).filter(s => !answer.text.includes(s));
    const kindOk = answer.kind === q.expect && (q.expect === 'answer' || /^no hay evidencia suficiente/.test(answer.text));
    const ok = kindOk && (q.expect === 'missing' || (missingText.length === 0 && JSON.stringify(got) === JSON.stringify(expected)));
    return {id: q.id, ok, expected: q.expect, got: answer.kind, citationsExpected: expected, citationsGot: got, missingText, ms};
  });
  const abst = questions.filter(q => q.expect === 'missing');
  const sorted = results.map(r => r.ms).sort((x, y) => x - y);
  return {
    total: results.length, correct: results.filter(r => r.ok).length,
    abstention: {expected: abst.length, correct: results.filter(r => r.expected === 'missing' && r.got === 'missing').length},
    citations: {precision: tp + fp ? tp / (tp + fp) : 1, recall: tp + fn ? tp / (tp + fn) : 1},
    medianMs: sorted[Math.floor(sorted.length / 2)] ?? 0, results,
  };
}
