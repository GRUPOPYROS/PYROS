import type { EvidenceKind } from '../data/schema';

const slug: Record<EvidenceKind, string> = {
  'DATO PUBLICADO': 'publicado', 'RESULTADO DEL MODELO': 'modelo', 'RANKING': 'ranking', 'INTERPRETACIÓN DE IA': 'ia', 'SUPUESTO': 'supuesto',
};

/** Etiqueta persistente de origen (ADR 0003). El texto siempre está presente: el color no es el único indicador. */
export function EvidenceTag({kind}: {kind: EvidenceKind}) {
  return <span className={'evidence-tag tag-' + slug[kind]} data-evidence={kind}>{kind}</span>;
}
