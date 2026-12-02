import { useEffect, useRef, useState } from 'react';
import { rankEvidence } from '../../data/ollama';
import { ask, type Answer, type Experiment } from '../research';
import { citationKey, orderCitations } from './scientist.logic';

/** ViewModel del AI Scientist: pregunta, respuesta recuperada localmente y orden opcional con Ollama. */
export function useScientist(a: Experiment, b: Experiment) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<Answer>();
  const [asked, setAsked] = useState('');
  const [rankStatus, setRankStatus] = useState('');
  const [ranking, setRanking] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  function submit(q: string) {
    if (!q.trim()) return;
    controller.current?.abort();
    setRanking(false); setRankStatus(''); setQuestion(q); setAsked(q); setAnswer(ask(q, a, b));
  }
  async function reorder() {
    if (!answer) return;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current; setRanking(true); setRankStatus('Consultando el modelo local…');
    try {
      const candidates = answer.citations.map(c => ({
        id: citationKey(c),
        excerpt: [a, b].find(r => r.id === c.recordId)?.sources.find(s => s.id === c.sourceId)?.excerpt ?? '',
      }));
      const order = await rankEvidence(asked, candidates, current.signal);
      if (current.signal.aborted) return;
      setAnswer({...answer, citations: orderCitations(answer.citations, order)});
      setRankStatus('Fuentes ordenadas por pertinencia con Ollama.');
    } catch {
      if (!current.signal.aborted) setRankStatus('Ollama no está disponible. Conservas todas las fuentes locales.');
    } finally { if (!current.signal.aborted) setRanking(false); }
  }
  return {question, setQuestion, answer, asked, rankStatus, ranking, submit, reorder};
}
