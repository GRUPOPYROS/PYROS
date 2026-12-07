/** Marca de PYROS: la llama de `brand-mark`. La misma ruta sirve a la cabecera y al logotipo grande del inicio. */
export function BrandMark({width = 32, height = 36, className}: {width?: number; height?: number; className?: string}) {
  return <svg className={className} aria-hidden="true" viewBox="0 0 34 38" width={width} height={height}>
    <path className="brand-mark" d="m18 1 2 9 5-5 1 9c1 5 7 9 5 15-1 4-4 7-8 8 3-5 1-8-3-12l-2-5c0 6-7 8-7 13 0 2 1 3 2 4C5 35 2 30 3 24 4 16 14 12 18 1Z"/>
  </svg>;
}
